import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Ear,
  Eye,
  GitCompareArrows,
  Layers,
  Moon,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  User,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import {
  EAR_ORGAN_LIST,
  EYE_ORGAN_LIST,
  HEARING_FLOW_CHAIN,
  LIGHT_SOURCE_OPTIONS,
  SOUND_SOURCE_OPTIONS,
  VISION_FLOW_CHAIN,
  type AppMode,
  type LightSourceType,
  type MechanismStep,
  type SoundSourceType,
} from '../data/anatomyContent';
import { triggerHaptic } from '../utils/haptics';

interface ControlDockProps {
  mode: AppMode;
  onSelectMode: (mode: AppMode) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  autoPlayScope: 'none' | 'mata' | 'telinga' | 'semua';
  onStartAllSimulations: () => void;
  onStartLightSimulation: () => void;
  onStartSoundSimulation: () => void;
  onStopAutoPlay: () => void;
  onReplaySimulation: () => void;
  cutawayAmount: number;
  onChangeCutaway: (val: number) => void;
  eyeCutaway: boolean;
  onToggleEyeCutaway: (val: boolean) => void;
  earCutaway: boolean;
  onToggleEarCutaway: (val: boolean) => void;
  cochleaCutaway: boolean;
  onToggleCochleaCutaway: (val: boolean) => void;
  selectedOrganId: string | null;
  onSelectOrgan: (organId: string) => void;
  steps: MechanismStep[];
  activeStepIndex: number;
  onSelectStep: (idx: number) => void;
  // Vision controls
  lightSource: LightSourceType;
  onChangeLightSource: (src: LightSourceType) => void;
  lightIntensity: number;
  onChangeLightIntensity: (val: number) => void;
  objectDistance: number;
  onChangeObjectDistance: (val: number) => void;
  // Hearing controls
  soundSource: SoundSourceType;
  onChangeSoundSource: (src: SoundSourceType) => void;
  soundAmplitude: number;
  onChangeSoundAmplitude: (val: number) => void;
  soundFrequency: number;
  onChangeSoundFrequency: (val: number) => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
}

function buildCompactWavePath(frequencyHz: number, amplitude: number): string {
  const width = 180;
  const height = 38;
  const midY = height / 2;
  const cycles = 1.8 + ((frequencyHz - 200) / 1400) * 6.2;
  const ampPx = (height * 0.4) * Math.max(0.2, Math.min(1, amplitude));
  const pts: string[] = [];
  for (let i = 0; i <= 54; i++) {
    const t = i / 54;
    const x = t * width;
    const y = midY + Math.sin(t * cycles * Math.PI * 2) * ampPx;
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

export const ControlDock: React.FC<ControlDockProps> = ({
  mode,
  onSelectMode,
  collapsed,
  onToggleCollapse,
  isPlaying,
  onTogglePlay,
  autoPlayScope,
  onStartAllSimulations,
  onStartLightSimulation,
  onStartSoundSimulation,
  onStopAutoPlay,
  onReplaySimulation,
  cutawayAmount,
  onChangeCutaway,
  eyeCutaway,
  onToggleEyeCutaway,
  earCutaway,
  onToggleEarCutaway,
  cochleaCutaway,
  onToggleCochleaCutaway,
  selectedOrganId,
  onSelectOrgan,
  steps,
  activeStepIndex,
  onSelectStep,
  lightSource,
  onChangeLightSource,
  lightIntensity,
  onChangeLightIntensity,
  objectDistance,
  onChangeObjectDistance,
  soundSource,
  onChangeSoundSource,
  soundAmplitude,
  onChangeSoundAmplitude,
  soundFrequency,
  onChangeSoundFrequency,
  audioEnabled,
  onToggleAudio,
}) => {
  const [showExtraOrgans, setShowExtraOrgans] = useState(false);

  const activeStep = steps[activeStepIndex] ?? null;

  const handlePrevStep = () => {
    if (steps.length === 0) return;
    onSelectStep((activeStepIndex - 1 + steps.length) % steps.length);
  };

  const handleNextStep = () => {
    if (steps.length === 0) return;
    onSelectStep((activeStepIndex + 1) % steps.length);
  };

  const isBright = lightIntensity >= 0.65;
  const isDim = lightIntensity <= 0.38;
  const isNear = objectDistance <= 0.35;
  const isFar = objectDistance >= 0.68;

  const ampLabel =
    soundAmplitude <= 0.38
      ? 'Lemah'
      : soundAmplitude >= 0.78
      ? 'Kuat'
      : 'Sedang';

  const pitchLabel =
    soundFrequency < 420
      ? 'Nada Rendah'
      : soundFrequency > 960
      ? 'Nada Tinggi'
      : 'Nada Sedang';

  const selectedLightOption =
    LIGHT_SOURCE_OPTIONS.find((o) => o.id === lightSource) ?? LIGHT_SOURCE_OPTIONS[0];
  const selectedSoundOption =
    SOUND_SOURCE_OPTIONS.find((o) => o.id === soundSource) ?? SOUND_SOURCE_OPTIONS[0];

  const visibleEyeOrgans = useMemo(
    () => (showExtraOrgans ? EYE_ORGAN_LIST : EYE_ORGAN_LIST.filter((o) => o.isCoreGrade5)),
    [showExtraOrgans]
  );

  const compactWavePath = useMemo(
    () => buildCompactWavePath(soundFrequency, soundAmplitude),
    [soundFrequency, soundAmplitude]
  );

  const isHeadView = mode === 'wajah' || mode === 'transparan' || mode === 'jelajah';
  const isSimulationMode = (mode === 'cahaya' || mode === 'bunyi') && activeStep !== null;
  const isAutoPlaying = autoPlayScope !== 'none';

  const isEarTheme = mode === 'bunyi' || mode === 'telinga';

  return (
    <div
      className="fixed bottom-5 sm:bottom-4 left-1/2 z-20 w-[min(960px,95vw)] -translate-x-1/2 pointer-events-none flex flex-col items-center"
      role="region"
      aria-label="Panel Kontrol Pembelajaran IPAS 3D"
    >
      {/* Collapsed State: Centered Blinking Round Control Panel Button (raised above bottom) + Compact Mini-Bar */}
      {collapsed ? (
        <>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              onToggleCollapse();
            }}
            aria-expanded={false}
            aria-label="Buka panel kontrol belajar"
            title="Buka Panel Kontrol"
            className="pointer-events-auto relative mb-3 h-12 w-12 rounded-full inline-flex items-center justify-center focus-visible:outline-2 focus-visible:outline-sky-400 cursor-pointer group"
          >
            {/* Outer blinking ring */}
            <span
              aria-hidden="true"
              className={`absolute inset-0 rounded-full animate-ping opacity-65 ${
                isEarTheme ? 'bg-amber-400' : 'bg-sky-400'
              }`}
            />
            {/* Solid glowing circular icon button with gentle blink */}
            <span
              className={`relative h-12 w-12 rounded-full inline-flex items-center justify-center border-2 transition-transform group-hover:scale-105 group-active:scale-95 animate-pulse ${
                isEarTheme
                  ? 'bg-amber-400 border-amber-100 text-slate-950 shadow-[0_0_22px_rgba(251,191,36,0.75)]'
                  : 'bg-sky-500 border-sky-100 text-slate-950 shadow-[0_0_22px_rgba(56,189,248,0.75)]'
              }`}
            >
              <SlidersHorizontal className="h-5 w-5 stroke-[2.4]" />
            </span>
          </button>

          <div
            className={`pointer-events-auto inline-flex items-center gap-1 sm:gap-1.5 rounded-xl border bg-[#0b1324]/95 px-1.5 py-1 sm:px-2 sm:py-1.5 shadow-xl max-w-full overflow-x-auto ${
              mode === 'cahaya'
                ? 'border-sky-400/50'
                : mode === 'bunyi'
                  ? 'border-amber-400/50'
                  : 'border-slate-700/80'
            }`}
          >
          {isSimulationMode && activeStep ? (
            <>
              <button
                type="button"
                onClick={handlePrevStep}
                aria-label="Tahap sebelumnya"
                className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 shrink-0 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>

              <div
                className={`px-1 text-[11px] sm:text-xs font-bold truncate max-w-[115px] sm:max-w-[240px] ${
                  mode === 'cahaya' ? 'text-sky-200' : 'text-amber-200'
                }`}
                title={`Tahap ${activeStep.index}/${steps.length}: ${activeStep.title}`}
              >
                {activeStep.index}/{steps.length} · {activeStep.title}
              </div>

              <button
                type="button"
                onClick={handleNextStep}
                aria-label="Tahap berikutnya"
                className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 shrink-0 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>

              {isAutoPlaying ? (
                <button
                  type="button"
                  onClick={onStopAutoPlay}
                  aria-label="Hentikan putar otomatis"
                  className="h-7 inline-flex items-center gap-1 rounded-lg bg-emerald-400 px-2 text-[11px] font-bold text-slate-950 hover:bg-emerald-300 shrink-0 whitespace-nowrap cursor-pointer"
                >
                  <Square className="h-2.5 w-2.5 fill-current shrink-0" />
                  <span className="sm:hidden">Stop</span>
                  <span className="hidden sm:inline">
                    {autoPlayScope === 'semua'
                      ? 'Stop Otomatis Semua'
                      : autoPlayScope === 'mata'
                        ? 'Stop Otomatis Mata'
                        : 'Stop Otomatis Telinga'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={mode === 'cahaya' ? onStartLightSimulation : onStartSoundSimulation}
                  aria-label={
                    mode === 'cahaya'
                      ? 'Putar otomatis penjelasan mata'
                      : 'Putar otomatis penjelasan telinga'
                  }
                  className={`h-7 inline-flex items-center gap-1 rounded-lg px-2 text-[11px] font-bold text-slate-950 shrink-0 whitespace-nowrap cursor-pointer ${
                    mode === 'cahaya'
                      ? 'bg-sky-500 hover:bg-sky-400'
                      : 'bg-amber-400 hover:bg-amber-300'
                  }`}
                >
                  <Play className="h-3 w-3 fill-current shrink-0" />
                  <span>Otomatis</span>
                </button>
              )}
            </>
          ) : (
            <div className="inline-flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onStartAllSimulations}
                title="Putar otomatis penjelasan mata lalu dilanjutkan penjelasan telinga"
                className={`h-7 inline-flex items-center gap-1 rounded-lg px-2 sm:px-2.5 text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                  autoPlayScope === 'semua'
                    ? 'bg-emerald-300 text-slate-950'
                    : 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                }`}
              >
                <Play className="h-3 w-3 fill-current shrink-0" />
                <span className="sm:hidden">Semua</span>
                <span className="hidden sm:inline">Putar Otomatis Semua</span>
              </button>
              <button
                type="button"
                onClick={onStartLightSimulation}
                title="Putar otomatis seluruh 6 tahap penjelasan mata"
                className="h-7 inline-flex items-center gap-1 rounded-lg bg-sky-500 px-2 sm:px-2.5 text-[11px] font-bold text-slate-950 hover:bg-sky-400 whitespace-nowrap cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">Mata</span>
                <span className="hidden sm:inline">Otomatis Mata</span>
              </button>
              <button
                type="button"
                onClick={onStartSoundSimulation}
                title="Putar otomatis seluruh 7 tahap penjelasan telinga"
                className="h-7 inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2 sm:px-2.5 text-[11px] font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap cursor-pointer"
              >
                <Ear className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">Telinga</span>
                <span className="hidden sm:inline">Otomatis Telinga</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              onToggleCollapse();
            }}
            aria-expanded={false}
            className="h-7 inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2 sm:px-2.5 text-[11px] sm:text-xs font-semibold text-slate-100 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChevronUp className="h-3.5 w-3.5 text-sky-400 shrink-0" />
            <span className="sm:hidden">Panel</span>
            <span className="hidden sm:inline">Panel Belajar</span>
          </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={() => {
            triggerHaptic('tap');
            onToggleCollapse();
          }}
          aria-expanded={true}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg rounded-b-md border border-slate-700/80 bg-[#0b1324] px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          <span>Sembunyikan Panel</span>
        </button>
      )}

      {/* Solid/RGBA Museum Dock (Zero backdrop-filter over WebGL for mobile speed) */}
      <div
        className={`pointer-events-auto w-full rounded-2xl border border-slate-700/80 bg-[#0b1324]/95 shadow-2xl transition-all duration-200 ease-out overflow-hidden ${
          collapsed
            ? 'max-h-0 opacity-0 border-transparent pointer-events-none translate-y-3'
            : 'max-h-[42vh] sm:max-h-[470px] opacity-100 translate-y-0'
        }`}
      >
        <div className="p-2.5 sm:p-4 flex flex-col gap-2 sm:gap-2.5 max-h-[40vh] sm:max-h-[460px] overflow-y-auto">
          {/* =============================================================== */}
          {/* KEPALA 3D: NORMAL, SEMI-TRANSPARAN, ANATOMI, BANDINGKAN          */}
          {/* =============================================================== */}
          {isHeadView && (
            <div className="flex flex-col gap-3">
              {/* Row 1: Visual State Switcher + Big Learning CTAs */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 rounded-xl bg-slate-950 p-1 border border-slate-800 overflow-x-auto max-w-full">
                  <button
                    type="button"
                    onClick={() => onSelectMode('wajah')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'wajah'
                        ? 'bg-slate-100 text-slate-950'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>Kepala Normal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectMode('transparan')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'transparan'
                        ? 'bg-violet-400 text-slate-950'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Semi-Transparan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectMode('jelajah')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'jelajah'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Mode Anatomi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectMode('perbandingan')}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <GitCompareArrows className="h-3.5 w-3.5" />
                    <span>Bandingkan</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={onStartAllSimulations}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      autoPlayScope === 'semua'
                        ? 'bg-emerald-300 text-slate-950'
                        : 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                    }`}
                  >
                    {autoPlayScope === 'semua' ? (
                      <Square className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Play className="h-3.5 w-3.5 fill-current" />
                    )}
                    <span>
                      {autoPlayScope === 'semua'
                        ? 'Hentikan Otomatis Semua'
                        : 'Putar Otomatis Semua'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onStartLightSimulation}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="h-4 w-4" />
                    <span>Putar Otomatis Mata</span>
                  </button>
                  <button
                    type="button"
                    onClick={onStartSoundSimulation}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Ear className="h-4 w-4" />
                    <span>Putar Otomatis Telinga</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Friendly Instruction + Transparency Slider */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/90">
                <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
                  {mode === 'wajah'
                    ? 'Putar kepala 3D dengan jari atau mouse, cubit/gulir untuk zoom. Ketuk tombol Mata atau Telinga pada kepala untuk mulai belajar!'
                    : 'Kulit kepala dibuat semi-transparan agar kamu bisa melihat letak mata, telinga dalam, saraf, dan otak secara langsung. Ketuk organ mana saja!'}
                </p>

                <label className="flex items-center gap-2.5 text-xs text-slate-300">
                  <span className="whitespace-nowrap font-medium">Transparansi Kulit</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(cutawayAmount * 100)}
                    onChange={(e) => onChangeCutaway(Number(e.target.value) / 100)}
                    className="hud-slider w-28 sm:w-32"
                    aria-label="Transparansi kulit kepala"
                  />
                  <span className="font-mono-tabular w-9 text-right text-slate-100 font-semibold">
                    {Math.round(cutawayAmount * 100)}%
                  </span>
                </label>
              </div>

              {/* Quick clickable organ strip in Mode Anatomi */}
              {mode === 'jelajah' && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {EYE_ORGAN_LIST.filter((o) => o.isCoreGrade5).map((organ) => (
                    <button
                      key={organ.id}
                      type="button"
                      onClick={() => onSelectOrgan(organ.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedOrganId === organ.id
                          ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                          : 'border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
                      }`}
                    >
                      {organ.name}
                    </button>
                  ))}
                  {EAR_ORGAN_LIST.filter((o) => o.isCoreGrade5).slice(0, 6).map((organ) => (
                    <button
                      key={organ.id}
                      type="button"
                      onClick={() => onSelectOrgan(organ.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedOrganId === organ.id
                          ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                          : 'border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
                      }`}
                    >
                      {organ.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* ANATOMI MATA (BAGIAN UTAMA KELAS 5 + POTONGAN)                   */}
          {/* =============================================================== */}
          {mode === 'mata' && (
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Mode Toggle: Belajar 6 Tahap vs Jelajah Bagian Mata */}
                  <div className="inline-flex rounded-xl bg-slate-950 p-0.5 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => onSelectMode('cahaya')}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                    >
                      6 Tahap Melihat
                    </button>
                    <button
                      type="button"
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-500 text-slate-950 cursor-pointer"
                    >
                      Bagian Mata
                    </button>
                  </div>

                  <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('toggle');
                        onToggleEyeCutaway(false);
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        !eyeCutaway
                          ? 'bg-sky-500/25 text-sky-200 font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Mata Utuh
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('toggle');
                        onToggleEyeCutaway(true);
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        eyeCutaway
                          ? 'bg-sky-500/25 text-sky-200 font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Potongan Anatomi
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onStartLightSimulation}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Putar Otomatis Mata</span>
                  </button>
                  <button
                    type="button"
                    onClick={onStartAllSimulations}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-300 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Putar Otomatis Semua</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] text-slate-400">
                    Ketuk bagian utama mata di bawah ini atau langsung pada bola mata 3D:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap');
                      setShowExtraOrgans((prev) => !prev);
                    }}
                    className="text-[11px] font-semibold text-sky-300 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    {showExtraOrgans ? 'Fokus 7 Bagian Utama' : '+ Bagian Pendukung'}
                  </button>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {visibleEyeOrgans.map((organ) => {
                    const active = selectedOrganId === organ.id;
                    return (
                      <button
                        key={organ.id}
                        type="button"
                        onClick={() => onSelectOrgan(organ.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-sky-400 bg-sky-500/25 text-sky-100'
                            : 'border-slate-700/80 bg-slate-900/90 text-slate-300 hover:border-slate-500 hover:text-white'
                        }`}
                      >
                        {organ.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* ANATOMI TELINGA (POTONGAN ANATOMI + POTONGAN KOKLEA)             */}
          {/* =============================================================== */}
          {mode === 'telinga' && (
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl bg-slate-950 p-0.5 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => onSelectMode('bunyi')}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                    >
                      7 Tahap Mendengar
                    </button>
                    <button
                      type="button"
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400 text-slate-950 cursor-pointer"
                    >
                      Bagian Telinga
                    </button>
                  </div>

                  <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('toggle');
                        onToggleEarCutaway(false);
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        !earCutaway
                          ? 'bg-amber-400/25 text-amber-200 font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Telinga Utuh
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('toggle');
                        onToggleEarCutaway(true);
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        earCutaway
                          ? 'bg-amber-400/25 text-amber-200 font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Potongan Anatomi
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('toggle');
                      onToggleCochleaCutaway(!cochleaCutaway);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      cochleaCutaway
                        ? 'border-violet-400 bg-violet-500/20 text-violet-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    {cochleaCutaway ? 'Isi Koklea: Terlihat' : 'Buka Isi Koklea'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onStartSoundSimulation}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Putar Otomatis Telinga</span>
                  </button>
                  <button
                    type="button"
                    onClick={onStartAllSimulations}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-300 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Putar Otomatis Semua</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400 mb-1.5">
                  Ketuk bagian telinga luar, tengah, atau dalam (atau sentuh langsung pada model 3D):
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {EAR_ORGAN_LIST.map((organ) => {
                    const active = selectedOrganId === organ.id;
                    return (
                      <button
                        key={organ.id}
                        type="button"
                        onClick={() => onSelectOrgan(organ.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-amber-400 bg-amber-400/25 text-amber-100'
                            : 'border-slate-700/80 bg-slate-900/90 text-slate-300 hover:border-slate-500 hover:text-white'
                        }`}
                      >
                        {organ.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* PETUALANGAN MATA: 6 TAHAP BELAJAR CARA KITA MELIHAT              */}
          {/* =============================================================== */}
          {mode === 'cahaya' && (
            <div className="flex flex-col gap-2.5">
              {/* Row 1: Sub-mode switch + Primary Simulation Action + Playback */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <div className="inline-flex rounded-xl bg-slate-950 p-0.5 border border-slate-800">
                    <button
                      type="button"
                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-sky-500 text-slate-950 cursor-pointer"
                    >
                      6 Tahap Melihat
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectMode('mata')}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                    >
                      Bagian Mata
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onStartLightSimulation}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      autoPlayScope === 'mata'
                        ? 'bg-sky-300 text-slate-950'
                        : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                    }`}
                  >
                    {autoPlayScope === 'mata' ? (
                      <Square className="h-3 w-3 fill-current" />
                    ) : (
                      <Play className="h-3.5 w-3.5 fill-current" />
                    )}
                    <span>
                      {autoPlayScope === 'mata'
                        ? 'Hentikan Otomatis Mata'
                        : 'Putar Otomatis Mata'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onStartAllSimulations}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      autoPlayScope === 'semua'
                        ? 'bg-emerald-300 text-slate-950'
                        : 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                    }`}
                  >
                    {autoPlayScope === 'semua' ? (
                      <Square className="h-3 w-3 fill-current" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {autoPlayScope === 'semua' ? 'Stop Semua' : 'Otomatis Semua'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('toggle');
                      onTogglePlay();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700 cursor-pointer"
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{isPlaying ? 'Jeda' : 'Putar'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onReplaySimulation}
                    title="Ulangi dari Tahap 1"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Ulangi</span>
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    aria-label="Tahap sebelumnya"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextStep}
                    aria-label="Tahap berikutnya"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Row 2: 6-Stage Interactive Timeline */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {steps.map((step, idx) => {
                  const isActive = idx === activeStepIndex;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => onSelectStep(idx)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-sky-500/25 text-sky-100 border border-sky-400'
                          : 'text-slate-400 border border-slate-800 bg-slate-900/70 hover:text-slate-200'
                      }`}
                    >
                      <span className="font-mono-tabular mr-1">{step.index}.</span>
                      <span>{step.title}</span>
                    </button>
                  );
                })}
              </div>

              {/* Row 3: Stage Explanation + Contextual Interactive Controls */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-800/90 items-start">
                {activeStep && (
                  <div className="md:col-span-5 min-w-0 space-y-1">
                    <div className="flex items-baseline gap-2 text-xs">
                      <span className="font-bold text-sky-300">
                        Tahap {activeStep.index}: {activeStep.title}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-200">
                      {activeStep.description}
                    </p>
                  </div>
                )}

                <div className="md:col-span-7 flex flex-col gap-2 md:border-l md:border-slate-800 md:pl-3.5">
                  {/* STAGE 1: Selectable Light Sources + Room Light Slider */}
                  {activeStepIndex === 0 && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-400 mr-0.5">
                          Pilih Sumber:
                        </span>
                        {LIGHT_SOURCE_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              triggerHaptic('tap');
                              onChangeLightSource(opt.id);
                            }}
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition-colors cursor-pointer ${
                              lightSource === opt.id
                                ? 'border-amber-300 bg-amber-400 text-slate-950'
                                : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] text-sky-200/90 bg-sky-950/35 border border-sky-500/30 rounded-lg px-2.5 py-1.5">
                        <strong>{selectedLightOption.category}:</strong> {selectedLightOption.note}
                      </p>
                    </div>
                  )}

                  {/* STAGE 6: Visual Summary Chain */}
                  {activeStepIndex === 5 && (
                    <div className="rounded-lg border border-sky-500/35 bg-sky-950/30 p-2.5 space-y-1.5">
                      <div className="text-[11px] font-bold text-sky-300">
                        Alur Ringkas Proses Melihat:
                      </div>
                      <div className="flex flex-wrap items-center gap-1 text-[11px]">
                        {VISION_FLOW_CHAIN.map((node, i) => (
                          <React.Fragment key={node}>
                            <span className="rounded-md bg-slate-900 border border-sky-400/40 px-2 py-0.5 font-semibold text-sky-100">
                              {node}
                            </span>
                            {i < VISION_FLOW_CHAIN.length - 1 && (
                              <ArrowRight className="h-3 w-3 text-sky-400 shrink-0" />
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Pupil & Environment Light Controls (Always interactive, highlighted on Stage 1 & 3) */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('tap');
                          onChangeLightIntensity(0.95);
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold border transition-colors cursor-pointer ${
                          isBright
                            ? 'border-amber-300 bg-amber-400 text-slate-950'
                            : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <Sun className="h-3.5 w-3.5" />
                        <span>LINGKUNGAN TERANG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('tap');
                          onChangeLightIntensity(0.22);
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold border transition-colors cursor-pointer ${
                          isDim
                            ? 'border-sky-400 bg-sky-500 text-slate-950'
                            : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <Moon className="h-3.5 w-3.5" />
                        <span>LINGKUNGAN REDUP</span>
                      </button>
                    </div>

                    <label className="flex items-center gap-2 text-[11px] text-slate-300">
                      <span>Cahaya</span>
                      <input
                        type="range"
                        min={15}
                        max={100}
                        value={Math.round(lightIntensity * 100)}
                        onChange={(e) => onChangeLightIntensity(Number(e.target.value) / 100)}
                        className="hud-slider w-20"
                        aria-label="Tingkat kecerahan cahaya"
                      />
                      <span className="font-mono-tabular text-sky-300 font-semibold w-12 text-right">
                        {isBright ? 'Terang' : isDim ? 'Redup' : 'Sedang'}
                      </span>
                    </label>
                  </div>

                  {/* Lens Focus Controls (Always interactive, highlighted on Stage 4) */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('tap');
                          onChangeObjectDistance(0.15);
                        }}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold border transition-colors cursor-pointer ${
                          isNear
                            ? 'border-sky-400 bg-sky-500 text-slate-950'
                            : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        MELIHAT OBJEK DEKAT
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('tap');
                          onChangeObjectDistance(0.88);
                        }}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold border transition-colors cursor-pointer ${
                          isFar
                            ? 'border-sky-400 bg-sky-500 text-slate-950'
                            : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        MELIHAT OBJEK JAUH
                      </button>
                    </div>

                    <span className="text-[11px] text-slate-300">
                      {isBright
                        ? 'Pupil mengecil'
                        : isDim
                        ? 'Pupil membesar'
                        : 'Pupil normal'}{' '}
                      ·{' '}
                      {isNear
                        ? 'Lensa menebal'
                        : isFar
                        ? 'Lensa menipis'
                        : 'Lensa sedang'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* PETUALANGAN TELINGA: 7 TAHAP BELAJAR CARA KITA MENDENGAR         */}
          {/* =============================================================== */}
          {mode === 'bunyi' && (
            <div className="flex flex-col gap-2.5">
              {/* Row 1: Sub-mode switch + Primary Simulation Action + Audio */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <div className="inline-flex rounded-xl bg-slate-950 p-0.5 border border-slate-800">
                    <button
                      type="button"
                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-400 text-slate-950 cursor-pointer"
                    >
                      7 Tahap Mendengar
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectMode('telinga')}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                    >
                      Bagian Telinga
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onStartSoundSimulation}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      autoPlayScope === 'telinga'
                        ? 'bg-amber-300 text-slate-950'
                        : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    }`}
                  >
                    {autoPlayScope === 'telinga' ? (
                      <Square className="h-3 w-3 fill-current" />
                    ) : (
                      <Play className="h-3.5 w-3.5 fill-current" />
                    )}
                    <span>
                      {autoPlayScope === 'telinga'
                        ? 'Hentikan Otomatis Telinga'
                        : 'Putar Otomatis Telinga'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onStartAllSimulations}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      autoPlayScope === 'semua'
                        ? 'bg-emerald-300 text-slate-950'
                        : 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                    }`}
                  >
                    {autoPlayScope === 'semua' ? (
                      <Square className="h-3 w-3 fill-current" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {autoPlayScope === 'semua' ? 'Stop Semua' : 'Otomatis Semua'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('toggle');
                      onTogglePlay();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700 cursor-pointer"
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{isPlaying ? 'Jeda' : 'Putar'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onReplaySimulation}
                    title="Ulangi dari Tahap 1"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('toggle');
                      onToggleAudio();
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      audioEnabled
                        ? 'border-amber-300 bg-amber-400 text-slate-950'
                        : 'border-slate-700 bg-slate-800/90 text-slate-200 hover:text-white'
                    }`}
                  >
                    {audioEnabled ? (
                      <>
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Suara Aktif</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="h-3.5 w-3.5" />
                        <span>Putar Nada</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    aria-label="Tahap sebelumnya"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextStep}
                    aria-label="Tahap berikutnya"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Row 2: 7-Stage Interactive Timeline */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {steps.map((step, idx) => {
                  const isActive = idx === activeStepIndex;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => onSelectStep(idx)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-amber-400/25 text-amber-100 border border-amber-400'
                          : 'text-slate-400 border border-slate-800 bg-slate-900/70 hover:text-slate-200'
                      }`}
                    >
                      <span className="font-mono-tabular mr-1">{step.index}.</span>
                      <span>{step.title}</span>
                    </button>
                  );
                })}
              </div>

              {/* Row 3: Explanation + Contextual Sound Sources + Separate Amplitude & Frequency Controls */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-800/90 items-start">
                <div className="md:col-span-5 min-w-0 space-y-2">
                  {activeStep && (
                    <div>
                      <div className="text-xs font-bold text-amber-300 mb-0.5">
                        Tahap {activeStep.index}: {activeStep.title}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-200">
                        {activeStep.description}
                      </p>
                    </div>
                  )}

                  {/* Stage 1: 4 Selectable Sound Sources */}
                  {activeStepIndex === 0 && (
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1">
                        {SOUND_SOURCE_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              triggerHaptic('tap');
                              onChangeSoundSource(opt.id);
                            }}
                            className={`rounded-lg px-2 py-1 text-[11px] font-bold border cursor-pointer ${
                              soundSource === opt.id
                                ? 'border-amber-300 bg-amber-400 text-slate-950'
                                : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] text-amber-200/90 bg-amber-950/30 border border-amber-400/30 rounded-lg px-2.5 py-1">
                        {selectedSoundOption.note}
                      </p>
                    </div>
                  )}

                  {/* Stage 5: Quick highlight chips for Martil, Landasan, Sanggurdi */}
                  {activeStepIndex === 4 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['maleus', 'inkus', 'stapes'] as const).map((boneId, idx) => {
                        const names = ['1. Martil', '2. Landasan', '3. Sanggurdi'];
                        return (
                          <button
                            key={boneId}
                            type="button"
                            onClick={() => onSelectOrgan(boneId)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border cursor-pointer ${
                              selectedOrganId === boneId
                                ? 'border-amber-300 bg-amber-400 text-slate-950'
                                : 'border-amber-400/40 bg-amber-950/30 text-amber-200 hover:bg-amber-900/40'
                            }`}
                          >
                            {names[idx]}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Stage 7: Visual Summary Chain */}
                  {activeStepIndex === 6 && (
                    <div className="rounded-lg border border-amber-400/35 bg-amber-950/25 p-2 space-y-1">
                      <div className="text-[10.5px] font-bold text-amber-300">
                        Alur Ringkas Proses Mendengar:
                      </div>
                      <div className="flex flex-wrap items-center gap-1 text-[10px]">
                        {HEARING_FLOW_CHAIN.map((node, i) => (
                          <React.Fragment key={node}>
                            <span className="rounded bg-slate-900 border border-amber-400/35 px-1.5 py-0.5 font-semibold text-amber-100">
                              {node}
                            </span>
                            {i < HEARING_FLOW_CHAIN.length - 1 && (
                              <ArrowRight className="h-2.5 w-2.5 text-amber-400 shrink-0" />
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Dedicated Amplitude & Frequency Controls + Live Waveform Preview */}
                <div className="md:col-span-7 flex flex-col gap-2 md:border-l md:border-slate-800 md:pl-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                    <div className="sm:col-span-7 space-y-2">
                      {/* 1. AMPLITUDO */}
                      <label className="flex flex-col gap-1 text-[11px] text-slate-300">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-amber-300">
                            Amplitudo (Kuat / Lemah Bunyi)
                          </span>
                          <span className="font-mono-tabular text-amber-200 font-semibold">
                            {ampLabel}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={20}
                          max={100}
                          value={Math.round(soundAmplitude * 100)}
                          onChange={(e) => onChangeSoundAmplitude(Number(e.target.value) / 100)}
                          className="hud-slider hud-slider-amber w-full"
                          aria-label="Amplitudo (kuat lemahnya bunyi)"
                        />
                      </label>

                      {/* 2. FREKUENSI */}
                      <label className="flex flex-col gap-1 text-[11px] text-slate-300">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sky-300">
                            Frekuensi (Tinggi / Rendah Nada)
                          </span>
                          <span className="font-mono-tabular text-sky-200 font-semibold">
                            {soundFrequency} Hz · {pitchLabel}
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
                          aria-label="Frekuensi (tinggi rendahnya nada dalam Hertz)"
                        />
                      </label>
                    </div>

                    {/* Live Waveform Box */}
                    <div className="sm:col-span-5 rounded-xl border border-slate-800 bg-slate-950/90 p-2">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                          <Waves className="h-3 w-3" />
                          Gelombang
                        </span>
                        <span>{soundAmplitude >= 0.75 ? 'Getaran Lebar' : 'Getaran Halus'}</span>
                      </div>
                      <svg
                        viewBox="0 0 180 38"
                        className="w-full h-[38px]"
                        role="img"
                        aria-label="Pratinjau bentuk gelombang berdasarkan amplitudo dan frekuensi"
                      >
                        <line
                          x1="0"
                          y1="19"
                          x2="180"
                          y2="19"
                          stroke="#334155"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                        <path
                          d={compactWavePath}
                          fill="none"
                          stroke="#fbbf24"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* PERBANDINGAN MATA & TELINGA BERDAMPINGAN                         */}
          {/* =============================================================== */}
          {mode === 'perbandingan' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('toggle');
                    onTogglePlay();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-700 cursor-pointer"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{isPlaying ? 'Jeda' : 'Putar'}</span>
                </button>
                <span className="text-xs text-slate-300 hidden sm:inline">
                  Kiri: <strong className="text-sky-300">Mata (Cahaya → Otak)</strong> · Kanan:{' '}
                  <strong className="text-amber-300">Telinga (Getaran → Otak)</strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs text-slate-300">
                  <Eye className="h-3.5 w-3.5 text-sky-400" />
                  <span>Cahaya</span>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={Math.round(lightIntensity * 100)}
                    onChange={(e) => onChangeLightIntensity(Number(e.target.value) / 100)}
                    className="hud-slider w-16"
                  />
                </label>

                <label className="flex items-center gap-1.5 text-xs text-slate-300">
                  <Ear className="h-3.5 w-3.5 text-amber-400" />
                  <span>Bunyi</span>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={Math.round(soundAmplitude * 100)}
                    onChange={(e) => onChangeSoundAmplitude(Number(e.target.value) / 100)}
                    className="hud-slider hud-slider-amber w-16"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => onSelectMode('wajah')}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  <User className="h-3.5 w-3.5" />
                  <span>Kepala 3D</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
