import { NARRATION_BY_ID } from '../data/narrationScripts';

const DB_NAME = 'ipa3d_voiceover_db';
const STORE_NAME = 'audio_clips';
const DB_VERSION = 1;

export interface StoredVoiceOverRecord {
  id: string;
  fileName: string;
  mimeType: string;
  blob: Blob;
  updatedAt: number;
}

export interface VoiceOverMeta {
  fileName: string;
  updatedAt: number;
}

function openVoiceDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Gagal membuka penyimpanan lokal.'));
  });
}

export async function saveCustomVoiceOver(segmentId: string, file: File): Promise<VoiceOverMeta> {
  const db = await openVoiceDb();
  const record: StoredVoiceOverRecord = {
    id: segmentId,
    fileName: file.name,
    mimeType: file.type || 'audio/mpeg',
    blob: file,
    updatedAt: Date.now(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan file audio.'));
  });
  db.close();
  return { fileName: record.fileName, updatedAt: record.updatedAt };
}

export async function deleteCustomVoiceOver(segmentId: string): Promise<void> {
  const db = await openVoiceDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(segmentId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menghapus file audio.'));
  });
  db.close();
}

export async function getCustomVoiceOverBlob(
  segmentId: string
): Promise<StoredVoiceOverRecord | null> {
  try {
    const db = await openVoiceDb();
    const result = await new Promise<StoredVoiceOverRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(segmentId);
      req.onsuccess = () => resolve((req.result as StoredVoiceOverRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function listCustomVoiceOverMeta(): Promise<Record<string, VoiceOverMeta>> {
  try {
    const db = await openVoiceDb();
    const records = await new Promise<StoredVoiceOverRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredVoiceOverRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();

    const map: Record<string, VoiceOverMeta> = {};
    for (const rec of records) {
      map[rec.id] = { fileName: rec.fileName, updatedAt: rec.updatedAt };
    }
    return map;
  } catch {
    return {};
  }
}

export interface NarrationPlaybackCallbacks {
  onStateChange: (isSpeaking: boolean, activeSegmentId: string | null) => void;
  onPlaybackEnded?: (segmentId: string) => void;
}

/**
 * Dual-source Narration Engine:
 * 1) Plays user's uploaded Voice Over (MP3/WAV/M4A/OGG stored in IndexedDB) if available.
 * 2) Falls back seamlessly to built-in Indonesian Speech Synthesis (id-ID TTS).
 */
export class NarrationPlayer {
  private audioEl: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;
  private activeSegmentId: string | null = null;
  private callbacks: NarrationPlaybackCallbacks;
  private playRequestSeq = 0;

  constructor(callbacks: NarrationPlaybackCallbacks) {
    this.callbacks = callbacks;
  }

  public stop() {
    this.playRequestSeq++;
    if (this.audioEl) {
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      this.audioEl.pause();
      this.audioEl.src = '';
      this.audioEl = null;
    }
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speechSynthesis quirk
      }
    }
    this.activeSegmentId = null;
    this.callbacks.onStateChange(false, null);
  }

  private async playAudioUrl(
    url: string,
    isObjectUrl: boolean,
    segmentId: string,
    fallbackScript: string,
    reqId: number
  ): Promise<boolean> {
    if (isObjectUrl) {
      this.activeObjectUrl = url;
    }
    const audio = new Audio(url);
    audio.preload = 'auto';
    this.audioEl = audio;

    audio.onended = () => {
      if (reqId !== this.playRequestSeq) return;
      this.cleanupAudioOnly();
      this.activeSegmentId = null;
      this.callbacks.onStateChange(false, null);
      this.callbacks.onPlaybackEnded?.(segmentId);
    };
    audio.onerror = () => {
      if (reqId !== this.playRequestSeq) return;
      this.cleanupAudioOnly();
      this.speakTts(segmentId, fallbackScript, reqId);
    };

    try {
      await audio.play();
      return true;
    } catch {
      this.cleanupAudioOnly();
      return false;
    }
  }

  public async play(segmentId: string) {
    const seg = NARRATION_BY_ID[segmentId];
    if (!seg) return;

    this.stop();
    const reqId = ++this.playRequestSeq;
    this.activeSegmentId = segmentId;
    this.callbacks.onStateChange(true, segmentId);

    // 1. Check if user uploaded a custom voice-over override for this segment
    const customRecord = await getCustomVoiceOverBlob(segmentId);
    if (reqId !== this.playRequestSeq) return;

    if (customRecord && customRecord.blob) {
      const url = URL.createObjectURL(customRecord.blob);
      const started = await this.playAudioUrl(url, true, segmentId, seg.script, reqId);
      if (started || reqId !== this.playRequestSeq) return;
    }

    // 2. Play bundled studio voice-over WAV attached to this segment
    if (seg.bundledAudioUrl) {
      const started = await this.playAudioUrl(
        seg.bundledAudioUrl,
        false,
        segmentId,
        seg.script,
        reqId
      );
      if (started || reqId !== this.playRequestSeq) return;
    }

    // 3. Built-in Indonesian Web Speech Synthesis fallback
    this.speakTts(segmentId, seg.script, reqId);
  }

  private cleanupAudioOnly() {
    if (this.audioEl) {
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      this.audioEl.pause();
      this.audioEl = null;
    }
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
  }

  private pickIndonesianVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;
    return (
      voices.find((v) => v.lang.toLowerCase() === 'id-id') ??
      voices.find((v) => v.lang.toLowerCase().startsWith('id')) ??
      voices.find((v) => /indones/i.test(v.name)) ??
      null
    );
  }

  private speakTts(segmentId: string, text: string, reqId: number) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.activeSegmentId = null;
      this.callbacks.onStateChange(false, null);
      return;
    }

    try {
      const synth = window.speechSynthesis;
      synth.cancel();

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'id-ID';
      utter.rate = 0.98;
      utter.pitch = 1.03;

      const idVoice = this.pickIndonesianVoice();
      if (idVoice) {
        utter.voice = idVoice;
      }

      utter.onend = () => {
        if (reqId !== this.playRequestSeq) return;
        this.activeSegmentId = null;
        this.callbacks.onStateChange(false, null);
        this.callbacks.onPlaybackEnded?.(segmentId);
      };

      utter.onerror = () => {
        if (reqId !== this.playRequestSeq) return;
        this.activeSegmentId = null;
        this.callbacks.onStateChange(false, null);
      };

      synth.speak(utter);
    } catch {
      this.activeSegmentId = null;
      this.callbacks.onStateChange(false, null);
    }
  }

  public getActiveSegmentId(): string | null {
    return this.activeSegmentId;
  }

  public dispose() {
    this.stop();
  }
}
