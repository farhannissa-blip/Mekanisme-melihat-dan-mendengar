import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Ear,
  Eye,
  FileAudio,
  Mic,
  Play,
  Square,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  buildFullScriptDocument,
  NARRATION_SEGMENTS,
  type NarrationCategory,
  type NarrationSegment,
} from '../data/narrationScripts';
import type { VoiceOverMeta } from '../utils/narrationEngine';

interface NarrationOverlayProps {
  open: boolean;
  onClose: () => void;
  isSpeaking: boolean;
  activeSegmentId: string | null;
  autoNarrate: boolean;
  onToggleAutoNarrate: (val: boolean) => void;
  customVoiceOvers: Record<string, VoiceOverMeta>;
  onPlaySegment: (segmentId: string) => void;
  onStopNarration: () => void;
  onUploadVoiceOver: (segmentId: string, file: File) => Promise<void>;
  onDeleteVoiceOver: (segmentId: string) => Promise<void>;
  onJumpToSegment: (segment: NarrationSegment) => void;
}

export const NarrationOverlay: React.FC<NarrationOverlayProps> = ({
  open,
  onClose,
  isSpeaking,
  activeSegmentId,
  autoNarrate,
  onToggleAutoNarrate,
  customVoiceOvers,
  onPlaySegment,
  onStopNarration,
  onUploadVoiceOver,
  onDeleteVoiceOver,
  onJumpToSegment,
}) => {
  const [filter, setFilter] = useState<'semua' | NarrationCategory>('semua');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadSegRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filteredSegments = useMemo(() => {
    if (filter === 'semua') return NARRATION_SEGMENTS;
    return NARRATION_SEGMENTS.filter((s) => s.category === filter);
  }, [filter]);

  const uploadedCount = NARRATION_SEGMENTS.filter(
    (s) => Boolean(customVoiceOvers[s.id] || s.bundledAudioUrl)
  ).length;

  if (!open) return null;

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId((curr) => (curr === key ? null : curr)), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const handleDownloadFullScript = () => {
    const content = buildFullScriptDocument();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Naskah_Narasi_Mata_dan_Telinga_3D.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const triggerUploadFor = (segmentId: string) => {
    setUploadError(null);
    pendingUploadSegRef.current = segmentId;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const segId = pendingUploadSegRef.current;
    if (!file || !segId) return;

    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|ogg|aac|webm)$/i.test(file.name)) {
      setUploadError('Mohon pilih file audio (MP3, WAV, M4A, OGG, atau WEBM).');
      return;
    }

    setUploadingId(segId);
    setUploadError(null);
    try {
      await onUploadVoiceOver(segId, file);
    } catch {
      setUploadError('Gagal menyimpan file voice over. Coba gunakan file audio yang lebih kecil.');
    } finally {
      setUploadingId(null);
      pendingUploadSegRef.current = null;
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a12]/80 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="narration-dialog-title"
      onClick={onClose}
    >
      {/* Hidden shared audio file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Solid dark studio panel (NO backdrop-filter over WebGL for mobile speed) */}
      <div
        className="w-full max-w-3xl max-h-[86vh] flex flex-col rounded-xl border border-slate-700/80 bg-[#0f172a] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3.5 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <Mic className="h-4 w-4 text-sky-400 shrink-0" />
              <h2
                id="narration-dialog-title"
                className="text-base sm:text-lg font-bold tracking-tight text-slate-100"
              >
                Suara Narasi, Naskah &amp; Upload Voice Over
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Putar narasi bawaan Bahasa Indonesia, baca atau unduh naskah lengkapnya, lalu unggah
              rekaman voice over Anda sendiri per tahap (tersimpan otomatis di perangkat ini).
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel narasi dan voice over"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Action Strip: Auto-Narrate + Copy All + Download Script */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-3 border-b border-slate-800/90 bg-slate-900/60">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoNarrate}
              onChange={(e) => onToggleAutoNarrate(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 accent-sky-500 cursor-pointer"
            />
            <span>Narasi otomatis saat berpindah tahap simulasi</span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopyText('ALL', buildFullScriptDocument())}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              {copiedId === 'ALL' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Naskah Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Salin Semua Naskah</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadFullScript}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Unduh Naskah (.txt)</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs + Upload Counter */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b border-slate-800/80">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-950/80 p-1 border border-slate-800 overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setFilter('semua')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'semua'
                  ? 'bg-slate-100 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              Semua ({NARRATION_SEGMENTS.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('umum')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'umum'
                  ? 'bg-violet-400 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              Pembuka &amp; Bandingkan (
              {NARRATION_SEGMENTS.filter((s) => s.category === 'umum').length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('cahaya')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'cahaya'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>
                Cahaya ({NARRATION_SEGMENTS.filter((s) => s.category === 'cahaya').length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setFilter('bunyi')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'bunyi'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Ear className="h-3.5 w-3.5" />
              <span>
                Bunyi ({NARRATION_SEGMENTS.filter((s) => s.category === 'bunyi').length})
              </span>
            </button>
          </div>

          <div className="text-[11px] text-slate-400 font-mono-tabular">
            Voice Over Terunggah: <strong className="text-slate-200">{uploadedCount}</strong> /{' '}
            {NARRATION_SEGMENTS.length}
          </div>
        </div>

        {uploadError && (
          <div className="mx-5 mt-3 rounded-lg border border-rose-500/50 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
            {uploadError}
          </div>
        )}

        {/* Scrollable Narration Script & Voice-Over Upload List */}
        <div className="flex-1 overflow-y-auto px-5 py-3 divide-y divide-slate-800/90">
          {filteredSegments.map((seg) => {
            const customMeta = customVoiceOvers[seg.id];
            const isThisPlaying = isSpeaking && activeSegmentId === seg.id;
            const isUploading = uploadingId === seg.id;
            const accentText =
              seg.category === 'cahaya'
                ? 'text-sky-300'
                : seg.category === 'bunyi'
                ? 'text-amber-300'
                : 'text-violet-300';

            return (
              <section
                key={seg.id}
                className={`py-3.5 first:pt-1 last:pb-2 ${
                  isThisPlaying ? 'bg-slate-800/35 -mx-3 px-3 rounded-lg' : ''
                }`}
              >
                {/* Row 1: Metadata + Controls */}
                <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`font-mono-tabular font-semibold ${accentText}`}>
                        {seg.orderLabel}
                      </span>
                      <span className="font-semibold text-slate-100">{seg.title}</span>
                      <span className="text-[11px] text-slate-500 font-mono-tabular">
                        ({seg.durationHint})
                      </span>
                    </div>

                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                      {customMeta ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                          <FileAudio className="h-3 w-3 shrink-0" />
                          <span>Voice Over Anda: {customMeta.fileName}</span>
                        </span>
                      ) : seg.bundledAudioUrl ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                          <FileAudio className="h-3 w-3 shrink-0" />
                          <span>Voice Over Terpasang (Studio) · Kode: {seg.id}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <Volume2 className="h-3 w-3 shrink-0" />
                          <span>Suara Narasi Bawaan (Bahasa Indonesia) · Kode: {seg.id}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Per-Segment Action Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        isThisPlaying ? onStopNarration() : onPlaySegment(seg.id)
                      }
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        isThisPlaying
                          ? 'bg-rose-500 text-white hover:bg-rose-400'
                          : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                      }`}
                    >
                      {isThisPlaying ? (
                        <>
                          <Square className="h-3 w-3 fill-current" />
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 fill-current" />
                          <span>Putar</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => triggerUploadFor(seg.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="h-3.5 w-3.5 text-sky-400" />
                      <span>
                        {isUploading
                          ? 'Menyimpan...'
                          : customMeta
                          ? 'Ganti VO'
                          : 'Upload VO'}
                      </span>
                    </button>

                    {customMeta && (
                      <button
                        type="button"
                        onClick={() => onDeleteVoiceOver(seg.id)}
                        title="Hapus voice over kustom dan kembali ke suara bawaan"
                        aria-label={`Hapus voice over ${seg.title}`}
                        className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-rose-300 hover:bg-rose-950 hover:border-rose-500/50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopyText(seg.id, seg.script)}
                      title="Salin naskah bagian ini"
                      aria-label={`Salin naskah ${seg.title}`}
                      className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                    >
                      {copiedId === seg.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onJumpToSegment(seg);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                    >
                      <span>3D</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Row 2: Full Voice-Over Script Text */}
                <p className="text-xs sm:text-[13px] leading-relaxed text-slate-200 bg-slate-950/60 border border-slate-800/80 rounded-lg px-3 py-2.5">
                  &ldquo;{seg.script}&rdquo;
                </p>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
