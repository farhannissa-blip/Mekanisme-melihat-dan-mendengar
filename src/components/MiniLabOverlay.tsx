import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Brain,
  Ear,
  Eye,
  FlaskConical,
  Lightbulb,
  Moon,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import {
  HEARING_STEPS,
  type AppMode,
} from '../data/anatomyContent';
import { triggerHaptic } from '../utils/haptics';

interface MiniLabOverlayProps {
  open: boolean;
  onClose: () => void;
  lightIntensity: number;
  onChangeLightIntensity: (val: number) => void;
  soundAmplitude: number;
  onChangeSoundAmplitude: (val: number) => void;
  soundFrequency: number;
  onChangeSoundFrequency: (val: number) => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onJumpTo3D: (mode: AppMode, stepIndex?: number, organId?: string) => void;
}

type LabExperimentId = 'cahaya' | 'pupil' | 'getaran' | 'bunyi' | 'otak';

const LAB_TABS: Array<{
  id: LabExperimentId;
  num: number;
  shortTitle: string;
  title: string;
  accent: 'sky' | 'amber' | 'violet';
}> = [
  {
    id: 'cahaya',
    num: 1,
    shortTitle: 'Butuh Cahaya',
    title: 'Mengapa Kita Membutuhkan Cahaya?',
    accent: 'sky',
  },
  {
    id: 'pupil',
    num: 2,
    shortTitle: 'Pupil Berubah',
    title: 'Bagaimana Pupil Berubah?',
    accent: 'sky',
  },
  {
    id: 'getaran',
    num: 3,
    shortTitle: 'Bunyi & Getaran',
    title: 'Bunyi Berasal dari Getaran',
    accent: 'amber',
  },
  {
    id: 'bunyi',
    num: 4,
    shortTitle: 'Jalur Bunyi',
    title: 'Perjalanan Bunyi di Telinga',
    accent: 'amber',
  },
  {
    id: 'otak',
    num: 5,
    shortTitle: 'Peran Otak',
    title: 'Apa yang Terjadi di Otak?',
    accent: 'violet',
  },
];

function buildWaveSvgPath(
  width: number,
  height: number,
  frequencyHz: number,
  amplitude: number,
  phase: number
): string {
  const cycles = 1.6 + ((frequencyHz - 200) / 1400) * 6.5;
  const ampPx = (height * 0.38) * Math.max(0.18, Math.min(1, amplitude));
  const midY = height / 2;
  const points: string[] = [];
  const samples = 72;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = t * width;
    const y = midY + Math.sin(t * cycles * Math.PI * 2 - phase) * ampPx;
    points.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return points.join(' ');
}

export const MiniLabOverlay: React.FC<MiniLabOverlayProps> = ({
  open,
  onClose,
  lightIntensity,
  onChangeLightIntensity,
  soundAmplitude,
  onChangeSoundAmplitude,
  soundFrequency,
  onChangeSoundFrequency,
  audioEnabled,
  onToggleAudio,
  onJumpTo3D,
}) => {
  const [activeTab, setActiveTab] = useState<LabExperimentId>('cahaya');
  const [roomLight, setRoomLight] = useState<'hidup' | 'redup' | 'mati'>('hidup');
  const [selectedEarStep, setSelectedEarStep] = useState<number>(0);
  const [brainMode, setBrainMode] = useState<'mata' | 'telinga' | 'keduanya'>('keduanya');
  const [wavePhase, setWavePhase] = useState<number>(0);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Lightweight animation tick only while Experiment 3 (vibration wave) is visible
  useEffect(() => {
    if (!open || activeTab !== 'getaran') return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const speed = 4 + ((soundFrequency - 200) / 1400) * 10;
      setWavePhase((p) => (p + dt * speed) % (Math.PI * 2));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [open, activeTab, soundFrequency]);

  if (!open) return null;

  const activeMeta = LAB_TABS.find((t) => t.id === activeTab) ?? LAB_TABS[0];

  // Derived pupil radius in SVG (bright -> smaller, dim -> larger)
  const clampedLight = Math.max(0.1, Math.min(1, lightIntensity));
  const pupilRadius = 31 - clampedLight * 18; // 13px (terang) to 29px (redup)
  const pupilStateText =
    clampedLight >= 0.65
      ? 'Lingkungan Terang → Pupil Mengecil'
      : clampedLight <= 0.35
      ? 'Lingkungan Redup → Pupil Membesar'
      : 'Cahaya Sedang → Pupil Normal';

  const wavePath = buildWaveSvgPath(340, 88, soundFrequency, soundAmplitude, wavePhase);
  const rulerTipOffset = Math.sin(wavePhase * 1.4) * (4 + soundAmplitude * 16);

  const selectedEarStepObj = HEARING_STEPS[selectedEarStep] ?? HEARING_STEPS[0];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a12]/85 p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="minilab-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-700/80 bg-[#0b1324] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 pt-4 pb-3 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-sky-400 shrink-0" />
              <h2
                id="minilab-title"
                className="text-base sm:text-lg font-bold tracking-tight text-white"
              >
                Laboratorium Mini IPAS
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Lakukan 5 percobaan interaktif untuk membuktikan cara kerja cahaya, bunyi, mata, telinga, dan otak!
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              onClose();
            }}
            aria-label="Tutup Laboratorium Mini"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 5 Experiment Tabs */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-slate-800/90 bg-slate-950/60 overflow-x-auto">
          <div className="inline-flex items-center gap-1.5 min-w-max" role="tablist">
            {LAB_TABS.map((tab) => {
              const isActive = tab.id === activeTab;
              let activeStyle = 'bg-sky-500 text-slate-950 border-sky-400';
              if (tab.accent === 'amber') activeStyle = 'bg-amber-400 text-slate-950 border-amber-300';
              if (tab.accent === 'violet') activeStyle = 'bg-violet-400 text-slate-950 border-violet-300';

              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    triggerHaptic('tap');
                    setActiveTab(tab.id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? activeStyle
                      : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="font-mono-tabular opacity-80">{tab.num}.</span>
                  <span>{tab.shortTitle}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Experiment Workspace */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                Percobaan {activeMeta.num} dari 5
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white">{activeMeta.title}</h3>
            </div>
          </div>

          {/* =============================================================== */}
          {/* PERCOBAAN 1: MENGAPA KITA MEMBUTUHKAN CAHAYA?                    */}
          {/* =============================================================== */}
          {activeTab === 'cahaya' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-slate-950 overflow-hidden p-3">
                <svg
                  viewBox="0 0 420 230"
                  className="w-full h-auto rounded-lg"
                  role="img"
                  aria-label="Simulasi ruangan dengan lampu hidup, redup, dan mati"
                >
                  {/* Room background */}
                  <rect
                    x="0"
                    y="0"
                    width="420"
                    height="230"
                    fill={
                      roomLight === 'hidup'
                        ? '#17253f'
                        : roomLight === 'redup'
                        ? '#0d1526'
                        : '#04060c'
                    }
                  />
                  {/* Table */}
                  <rect
                    x="30"
                    y="165"
                    width="360"
                    height="14"
                    rx="4"
                    fill={
                      roomLight === 'hidup'
                        ? '#5b4031'
                        : roomLight === 'redup'
                        ? '#2b2019'
                        : '#090b10'
                    }
                  />
                  {/* Hanging Lamp */}
                  <line x1="210" y1="0" x2="210" y2="34" stroke="#64748b" strokeWidth="3" />
                  <path d="M188,46 L232,46 L222,32 L198,32 Z" fill="#475569" />
                  <circle
                    cx="210"
                    cy="50"
                    r="11"
                    fill={
                      roomLight === 'hidup'
                        ? '#fde047'
                        : roomLight === 'redup'
                        ? '#ca8a04'
                        : '#1e293b'
                    }
                  />

                  {/* Light cone & reflection rays when lamp is on or dim */}
                  {roomLight !== 'mati' && (
                    <g opacity={roomLight === 'hidup' ? 0.9 : 0.32}>
                      <polygon points="194,54 226,54 340,165 80,165" fill="#fde047" opacity="0.12" />
                      {/* Incident rays from lamp to objects */}
                      <line
                        x1="210"
                        y1="61"
                        x2="135"
                        y2="142"
                        stroke="#fde047"
                        strokeWidth="2"
                        strokeDasharray="6 4"
                      />
                      <line
                        x1="210"
                        y1="61"
                        x2="230"
                        y2="132"
                        stroke="#fde047"
                        strokeWidth="2"
                        strokeDasharray="6 4"
                      />
                      {/* Reflected rays from objects to student's eye */}
                      <line
                        x1="135"
                        y1="142"
                        x2="348"
                        y2="92"
                        stroke="#38bdf8"
                        strokeWidth="2.2"
                        strokeDasharray="5 4"
                      />
                      <line
                        x1="230"
                        y1="132"
                        x2="348"
                        y2="92"
                        stroke="#38bdf8"
                        strokeWidth="2.2"
                        strokeDasharray="5 4"
                      />
                    </g>
                  )}

                  {/* Book on table */}
                  <g opacity={roomLight === 'hidup' ? 1 : roomLight === 'redup' ? 0.42 : 0.08}>
                    <rect x="92" y="146" width="84" height="19" rx="3" fill="#38bdf8" />
                    <rect x="98" y="142" width="72" height="6" rx="2" fill="#e0f2fe" />
                    <text x="134" y="159" textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="700">
                      BUKU IPAS
                    </text>
                  </g>

                  {/* Apple & Flower Vase */}
                  <g opacity={roomLight === 'hidup' ? 1 : roomLight === 'redup' ? 0.4 : 0.07}>
                    <circle cx="228" cy="149" r="16" fill="#ef4444" />
                    <path d="M228,133 Q236,125 241,131" stroke="#4ade80" strokeWidth="3" fill="none" />
                    <rect x="268" y="128" width="22" height="37" rx="5" fill="#a78bfa" />
                    <circle cx="279" cy="116" r="10" fill="#f472b6" />
                    <circle cx="279" cy="116" r="4" fill="#fde047" />
                  </g>

                  {/* Eye icon on right */}
                  <g transform="translate(355, 92)">
                    <path
                      d="M-24,0 Q0,-18 24,0 Q0,18 -24,0 Z"
                      fill="#e2e8f0"
                      stroke="#38bdf8"
                      strokeWidth="2"
                    />
                    <circle cx="0" cy="0" r="8" fill="#0284c7" />
                    <circle cx="0" cy="0" r="4" fill="#020617" />
                    <text x="0" y="28" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="600">
                      Mata Kita
                    </text>
                  </g>

                  {/* Legend inside scene */}
                  <text x="16" y="212" fill="#94a3b8" fontSize="10">
                    {roomLight === 'hidup'
                      ? 'Sinar kuning: cahaya dari lampu • Sinar biru: cahaya memantul ke mata'
                      : roomLight === 'redup'
                      ? 'Cahaya sedikit → pantulan lemah → benda tampak samar'
                      : 'Tidak ada cahaya → tidak ada cahaya yang memantul ke mata → benda tidak terlihat'}
                  </text>
                </svg>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3">
                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-300">
                    Ubah Kondisi Lampu Ruangan:
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('toggle');
                        setRoomLight('hidup');
                        onChangeLightIntensity(0.95);
                      }}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                        roomLight === 'hidup'
                          ? 'border-amber-300 bg-amber-400 text-slate-950'
                          : 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <Sun className="h-4 w-4" />
                      <span>Lampu Hidup</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('toggle');
                        setRoomLight('redup');
                        onChangeLightIntensity(0.35);
                      }}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                        roomLight === 'redup'
                          ? 'border-sky-400 bg-sky-500 text-slate-950'
                          : 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <Lightbulb className="h-4 w-4" />
                      <span>Redup</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('toggle');
                        setRoomLight('mati');
                        onChangeLightIntensity(0.15);
                      }}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                        roomLight === 'mati'
                          ? 'border-violet-400 bg-violet-400 text-slate-950'
                          : 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <Moon className="h-4 w-4" />
                      <span>Lampu Mati</span>
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-sky-500/35 bg-sky-950/30 p-3.5 space-y-1.5">
                  <div className="text-xs font-bold text-sky-300">Kesimpulan Percobaan</div>
                  <p className="text-xs leading-relaxed text-slate-200">
                    {roomLight === 'hidup' &&
                      'Saat lampu menyala terang, cahaya mengenai buku, apel, dan bunga lalu memantul masuk ke mata kita. Warna dan bentuk benda terlihat sangat jelas!'}
                    {roomLight === 'redup' &&
                      'Saat cahaya redup, hanya sedikit cahaya yang memantul dari benda ke mata. Benda masih terlihat, tetapi warnanya tampak samar.'}
                    {roomLight === 'mati' &&
                      'Saat lampu mati total dan tidak ada sumber cahaya, tidak ada cahaya yang memantul dari benda ke mata kita. Itulah mengapa kita tidak bisa melihat benda di ruangan gelap gulita!'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('nav');
                    onJumpTo3D('cahaya', 0);
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
                >
                  <Eye className="h-4 w-4" />
                  <span>Lihat Sumber Cahaya di Model 3D</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* PERCOBAAN 2: BAGAIMANA PUPIL BERUBAH?                            */}
          {/* =============================================================== */}
          {activeTab === 'pupil' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-6 flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-950 p-4">
                <svg
                  viewBox="0 0 280 180"
                  className="w-full max-w-[300px] h-auto"
                  role="img"
                  aria-label="Visualisasi perubahan ukuran pupil terhadap cahaya"
                >
                  {/* Eye shape / Sclera */}
                  <path
                    d="M20,90 Q140,12 260,90 Q140,168 20,90 Z"
                    fill="#f1f5f9"
                    stroke="#475569"
                    strokeWidth="3"
                  />
                  {/* Iris */}
                  <circle cx="140" cy="90" r="48" fill="#5c3a21" stroke="#3b2212" strokeWidth="3" />
                  <circle cx="140" cy="90" r="41" fill="#7c4d2b" />
                  {/* Radial iris lines */}
                  {Array.from({ length: 16 }).map((_, i) => {
                    const angle = (i / 16) * Math.PI * 2;
                    const x1 = 140 + Math.cos(angle) * (pupilRadius + 2);
                    const y1 = 90 + Math.sin(angle) * (pupilRadius + 2);
                    const x2 = 140 + Math.cos(angle) * 44;
                    const y2 = 90 + Math.sin(angle) * 44;
                    return (
                      <line
                        key={i}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#a1623b"
                        strokeWidth="1.5"
                        opacity="0.7"
                      />
                    );
                  })}
                  {/* Dynamic Pupil */}
                  <circle cx="140" cy="90" r={pupilRadius} fill="#05070d" />
                  {/* Corneal Highlight */}
                  <circle cx="127" cy="76" r="6" fill="#ffffff" opacity="0.75" />
                  <circle cx="152" cy="100" r="2.5" fill="#ffffff" opacity="0.45" />
                </svg>

                <div className="mt-2 text-xs font-bold text-sky-300 text-center">
                  {pupilStateText}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 font-mono-tabular">
                  Kecerahan Cahaya: {Math.round(clampedLight * 100)}%
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col gap-3">
                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200">Geser Kecerahan Cahaya</span>
                    <span className="font-mono-tabular text-sky-300 font-bold">
                      {Math.round(clampedLight * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    value={Math.round(clampedLight * 100)}
                    onChange={(e) => onChangeLightIntensity(Number(e.target.value) / 100)}
                    className="hud-slider w-full"
                    aria-label="Pengatur kecerahan cahaya untuk percobaan pupil"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('tap');
                        onChangeLightIntensity(0.95);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold cursor-pointer ${
                        clampedLight >= 0.65
                          ? 'border-amber-300 bg-amber-400 text-slate-950'
                          : 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <Sun className="h-3.5 w-3.5" />
                      <span>LINGKUNGAN TERANG</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('tap');
                        onChangeLightIntensity(0.2);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold cursor-pointer ${
                        clampedLight <= 0.35
                          ? 'border-sky-400 bg-sky-500 text-slate-950'
                          : 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <Moon className="h-3.5 w-3.5" />
                      <span>LINGKUNGAN REDUP</span>
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-sky-500/35 bg-sky-950/30 p-3.5 text-xs leading-relaxed text-slate-200">
                  <strong className="text-sky-300 block mb-1">Mengapa Pupil Berubah?</strong>
                  Iris mengatur ukuran lubang pupil seperti tirai otomatis. Saat cahaya terang,
                  pupil <strong>mengecil</strong> agar mata tidak silau. Saat cahaya redup, pupil{' '}
                  <strong>membesar</strong> agar cahaya masuk lebih banyak. Perubahan ini juga
                  langsung terlihat pada mata 3D!
                </div>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('nav');
                    onJumpTo3D('cahaya', 2);
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
                >
                  <Eye className="h-4 w-4" />
                  <span>Amati Pupil di Model Mata 3D</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* PERCOBAAN 3: BUNYI DARI GETARAN (AMPLITUDO & FREKUENSI)          */}
          {/* =============================================================== */}
          {activeTab === 'getaran' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-6 rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
                {/* Vibrating ruler SVG */}
                <svg
                  viewBox="0 0 340 105"
                  className="w-full h-auto rounded-lg bg-slate-900/70 border border-slate-800"
                  role="img"
                  aria-label="Penggaris bergetar menghasilkan gelombang bunyi"
                >
                  {/* Table edge */}
                  <rect x="0" y="62" width="115" height="43" fill="#475569" />
                  <text x="14" y="86" fill="#cbd5e1" fontSize="10" fontWeight="600">
                    Tepi Meja
                  </text>
                  {/* Ghost blur positions of vibrating ruler */}
                  <path
                    d={`M70,60 Q180,60 295,${60 - Math.abs(rulerTipOffset) * 0.9}`}
                    stroke="#fbbf24"
                    strokeWidth="5"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.22"
                  />
                  <path
                    d={`M70,60 Q180,60 295,${60 + Math.abs(rulerTipOffset) * 0.9}`}
                    stroke="#fbbf24"
                    strokeWidth="5"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.22"
                  />
                  {/* Active vibrating ruler */}
                  <path
                    d={`M70,60 Q180,60 295,${60 + rulerTipOffset}`}
                    stroke="#38bdf8"
                    strokeWidth="6"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <circle cx="95" cy="56" r="6" fill="#f59e0b" />
                  <text x="150" y="20" fill="#fbbf24" fontSize="11" fontWeight="700">
                    Penggaris bergetar → mendorong udara!
                  </text>
                </svg>

                {/* Live Waveform Visualizer */}
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-amber-300 font-semibold flex items-center gap-1">
                      <Waves className="h-3.5 w-3.5" />
                      Visualisasi Gelombang Bunyi
                    </span>
                    <span className="font-mono-tabular text-slate-300">
                      {soundFrequency} Hz · {Math.round(soundAmplitude * 100)}%
                    </span>
                  </div>
                  <svg viewBox="0 0 340 88" className="w-full h-[88px]">
                    <line
                      x1="0"
                      y1="44"
                      x2="340"
                      y2="44"
                      stroke="#334155"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                    />
                    <path
                      d={wavePath}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col gap-3">
                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-3.5">
                  {/* Amplitudo slider */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-amber-300">
                        1. Amplitudo (Kuat / Lemah Bunyi)
                      </span>
                      <span className="font-mono-tabular text-slate-200">
                        {soundAmplitude <= 0.38
                          ? 'Lemah'
                          : soundAmplitude >= 0.78
                          ? 'Kuat'
                          : 'Sedang'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={100}
                      value={Math.round(soundAmplitude * 100)}
                      onChange={(e) => onChangeSoundAmplitude(Number(e.target.value) / 100)}
                      className="hud-slider hud-slider-amber w-full"
                    />
                    <p className="text-[11px] text-slate-400">
                      Amplitudo besar = getaran lebih lebar dan bunyi terdengar lebih kuat.
                    </p>
                  </div>

                  {/* Frekuensi slider */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-sky-300">
                        2. Frekuensi (Tinggi / Rendah Nada)
                      </span>
                      <span className="font-mono-tabular text-slate-200">
                        {soundFrequency} Hz (
                        {soundFrequency < 420
                          ? 'Nada Rendah'
                          : soundFrequency > 960
                          ? 'Nada Tinggi'
                          : 'Nada Sedang'}
                        )
                      </span>
                    </div>
                    <input
                      type="range"
                      min={200}
                      max={1600}
                      step={20}
                      value={soundFrequency}
                      onChange={(e) => onChangeSoundFrequency(Number(e.target.value))}
                      className="hud-slider w-full"
                    />
                    <p className="text-[11px] text-slate-400">
                      Frekuensi adalah banyaknya getaran dalam 1 detik. Makin cepat getaran, makin tinggi nadanya!
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('toggle');
                        onToggleAudio();
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold cursor-pointer ${
                        audioEnabled
                          ? 'border-amber-300 bg-amber-400 text-slate-950'
                          : 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      {audioEnabled ? (
                        <>
                          <Volume2 className="h-4 w-4" />
                          <span>Suara Nada Aktif</span>
                        </>
                      ) : (
                        <>
                          <VolumeX className="h-4 w-4" />
                          <span>Coba Dengarkan Nada</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('nav');
                        onJumpTo3D('bunyi', 0);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                    >
                      <Ear className="h-4 w-4" />
                      <span>Lihat di Telinga 3D</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* PERCOBAAN 4: PERJALANAN BUNYI (7 TAHAP KLIKABEL)                 */}
          {/* =============================================================== */}
          {activeTab === 'bunyi' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-300">
                Ketuk setiap tahapan di bawah ini untuk melihat bagaimana getaran berpindah dari luar telinga hingga dipahami oleh otak!
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {HEARING_STEPS.map((step, idx) => {
                  const isActive = idx === selectedEarStep;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('step');
                        setSelectedEarStep(idx);
                      }}
                      className={`flex flex-col items-start text-left rounded-xl border p-2.5 transition-colors cursor-pointer ${
                        isActive
                          ? 'border-amber-300 bg-amber-400/20 text-amber-100'
                          : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold mb-1.5 ${
                          isActive
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-amber-300'
                        }`}
                      >
                        {step.index}
                      </span>
                      <span className="text-xs font-bold leading-snug">{step.title}</span>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-amber-400/40 bg-amber-950/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-amber-300">
                    Tahap {selectedEarStepObj.index}: {selectedEarStepObj.title} ({selectedEarStepObj.scientificTerm})
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-100">
                    {selectedEarStepObj.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('nav');
                    onJumpTo3D('bunyi', selectedEarStep);
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Ear className="h-4 w-4" />
                  <span>Amati Tahap Ini di 3D</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* PERCOBAAN 5: APA YANG TERJADI DI OTAK?                           */}
          {/* =============================================================== */}
          {activeTab === 'otak' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-slate-950 p-3">
                <svg
                  viewBox="0 0 420 215"
                  className="w-full h-auto"
                  role="img"
                  aria-label="Sinyal dari mata dan telinga masuk ke otak"
                >
                  {/* Eye box */}
                  <g opacity={brainMode === 'telinga' ? 0.35 : 1}>
                    <rect
                      x="18"
                      y="32"
                      width="102"
                      height="52"
                      rx="10"
                      fill="#0c2640"
                      stroke="#38bdf8"
                      strokeWidth="2"
                    />
                    <text x="69" y="54" textAnchor="middle" fill="#e0f2fe" fontSize="12" fontWeight="700">
                      MATA
                    </text>
                    <text x="69" y="70" textAnchor="middle" fill="#7dd3fc" fontSize="9.5">
                      Cahaya → Sinyal
                    </text>
                    {/* Optic nerve pathway */}
                    <path
                      d="M120,58 C175,58 195,78 242,84"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="4"
                      strokeDasharray="8 5"
                    />
                    <text x="172" y="52" textAnchor="middle" fill="#38bdf8" fontSize="9.5" fontWeight="600">
                      Saraf Optik
                    </text>
                  </g>

                  {/* Ear box */}
                  <g opacity={brainMode === 'mata' ? 0.35 : 1}>
                    <rect
                      x="18"
                      y="130"
                      width="102"
                      height="52"
                      rx="10"
                      fill="#3b260b"
                      stroke="#fbbf24"
                      strokeWidth="2"
                    />
                    <text x="69" y="152" textAnchor="middle" fill="#fef3c7" fontSize="12" fontWeight="700">
                      TELINGA
                    </text>
                    <text x="69" y="168" textAnchor="middle" fill="#fcd34d" fontSize="9.5">
                      Getaran → Sinyal
                    </text>
                    {/* Auditory nerve pathway */}
                    <path
                      d="M120,156 C175,156 198,136 244,126"
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth="4"
                      strokeDasharray="8 5"
                    />
                    <text x="176" y="171" textAnchor="middle" fill="#fbbf24" fontSize="9.5" fontWeight="600">
                      Saraf Pendengaran
                    </text>
                  </g>

                  {/* Friendly Brain Illustration */}
                  <g transform="translate(238, 32)">
                    <path
                      d="M36,120 C12,118 4,94 8,66 C12,32 42,10 86,12 C128,14 156,42 152,78 C148,108 122,126 94,122 C82,134 52,134 36,120 Z"
                      fill="#2e1f4d"
                      stroke="#a78bfa"
                      strokeWidth="3"
                    />
                    {/* Visual Processing Center (Back of brain) */}
                    <circle
                      cx="124"
                      cy="66"
                      r="20"
                      fill={brainMode !== 'telinga' ? '#38bdf8' : '#334155'}
                      opacity={brainMode !== 'telinga' ? 0.85 : 0.35}
                    />
                    <text x="124" y="64" textAnchor="middle" fill="#0f172a" fontSize="8.5" fontWeight="700">
                      Pusat
                    </text>
                    <text x="124" y="74" textAnchor="middle" fill="#0f172a" fontSize="8.5" fontWeight="700">
                      Melihat
                    </text>

                    {/* Auditory Processing Center (Side of brain) */}
                    <circle
                      cx="66"
                      cy="90"
                      r="20"
                      fill={brainMode !== 'mata' ? '#fbbf24' : '#334155'}
                      opacity={brainMode !== 'mata' ? 0.85 : 0.35}
                    />
                    <text x="66" y="88" textAnchor="middle" fill="#0f172a" fontSize="8.5" fontWeight="700">
                      Pusat
                    </text>
                    <text x="66" y="98" textAnchor="middle" fill="#0f172a" fontSize="8.5" fontWeight="700">
                      Dengar
                    </text>

                    <text x="78" y="34" textAnchor="middle" fill="#e9d5ff" fontSize="12" fontWeight="800">
                      OTAK
                    </text>
                  </g>
                </svg>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3">
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('toggle');
                      setBrainMode('mata');
                    }}
                    className={`rounded-lg border px-2 py-2 text-xs font-bold cursor-pointer ${
                      brainMode === 'mata'
                        ? 'border-sky-400 bg-sky-500 text-slate-950'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    Uji Melihat
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('toggle');
                      setBrainMode('telinga');
                    }}
                    className={`rounded-lg border px-2 py-2 text-xs font-bold cursor-pointer ${
                      brainMode === 'telinga'
                        ? 'border-amber-300 bg-amber-400 text-slate-950'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    Uji Mendengar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('toggle');
                      setBrainMode('keduanya');
                    }}
                    className={`rounded-lg border px-2 py-2 text-xs font-bold cursor-pointer ${
                      brainMode === 'keduanya'
                        ? 'border-violet-400 bg-violet-400 text-slate-950'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    Bersamaan
                  </button>
                </div>

                <div className="rounded-xl border border-violet-400/35 bg-violet-950/30 p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-violet-300">
                    <Brain className="h-4 w-4" />
                    <span>Bagaimana Otak Mengolah Informasi?</span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-200">
                    {brainMode === 'mata' &&
                      'Saat kamu melihat wajah temanmu, retina mengubah cahaya menjadi sinyal listrik, lalu saraf optik membawanya ke pusat penglihatan di otak bagian belakang sehingga kamu langsung mengenalinya!'}
                    {brainMode === 'telinga' &&
                      'Saat temanmu memanggil namamu, koklea mengubah getaran suara menjadi sinyal listrik, lalu saraf pendengaran membawanya ke pusat pendengaran di otak bagian samping.'}
                    {brainMode === 'keduanya' &&
                      'Saat temanmu menyapamu sambil melambaikan tangan, otak mengolah sinyal dari mata dan telinga secara bersamaan! Kamu bisa langsung melihat senyumnya sekaligus mendengar suaranya.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('nav');
                    onJumpTo3D('perbandingan');
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-violet-300 transition-colors cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Bandingkan Mata &amp; Telinga di 3D</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
