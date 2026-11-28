import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Ear,
  Eye,
  FlaskConical,
  Maximize2,
  Mic,
  Minimize2,
  Network,
  Orbit,
  RotateCcw,
  Square,
  Tag,
  User,
  Vibrate,
  Volume2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  HEARING_STEPS,
  MODE_CAMERA_PRESETS,
  ORGAN_DETAILS,
  VISION_STEPS,
  type AppMode,
  type LightSourceType,
  type SoundSourceType,
} from './data/anatomyContent';
import {
  getNarrationSegmentForOrgan,
  getNarrationSegmentForState,
  NARRATION_BY_ID,
  type NarrationSegment,
} from './data/narrationScripts';
import {
  AnatomySceneController,
  type ProjectedLabel,
} from './scene/AnatomySceneController';
import { ConceptMapOverlay } from './components/ConceptMapOverlay';
import { ControlDock } from './components/ControlDock';
import { GlossaryOverlay } from './components/GlossaryOverlay';
import { MiniLabOverlay } from './components/MiniLabOverlay';
import { NarrationOverlay } from './components/NarrationOverlay';
import { OrganInfoPanel } from './components/OrganInfoPanel';
import { QuizOverlay } from './components/QuizOverlay';
import {
  deleteCustomVoiceOver,
  listCustomVoiceOverMeta,
  NarrationPlayer,
  saveCustomVoiceOver,
  type VoiceOverMeta,
} from './utils/narrationEngine';
import { HearingToneEngine } from './utils/soundEngine';
import {
  getHapticsEnabled,
  setHapticsEnabled,
  triggerHaptic,
} from './utils/haptics';

type PrimaryMenuId =
  | 'petualangan_mata'
  | 'petualangan_telinga'
  | 'laboratorium_mini'
  | 'peta_konsep'
  | 'kuis'
  | 'kepala_3d';

const PRIMARY_NAV_ITEMS: Array<{
  id: PrimaryMenuId;
  label: string;
  accent: 'sky' | 'amber' | 'violet' | 'emerald' | 'slate';
  icon: typeof Eye;
}> = [
  { id: 'petualangan_mata', label: 'Petualangan Mata', accent: 'sky', icon: Eye },
  { id: 'petualangan_telinga', label: 'Petualangan Telinga', accent: 'amber', icon: Ear },
  { id: 'laboratorium_mini', label: 'Laboratorium Mini', accent: 'emerald', icon: FlaskConical },
  { id: 'peta_konsep', label: 'Peta Konsep', accent: 'violet', icon: Network },
  { id: 'kuis', label: 'Kuis', accent: 'amber', icon: Award },
  { id: 'kepala_3d', label: 'Kepala 3D', accent: 'slate', icon: User },
];

const isMobileViewport = (): boolean =>
  typeof window !== 'undefined' && window.innerWidth < 768;

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<AnatomySceneController | null>(null);
  const toneEngineRef = useRef<HearingToneEngine | null>(null);
  const narrationRef = useRef<NarrationPlayer | null>(null);

  // Direct DOM refs for 60fps projected 3D pins (zero React re-renders per frame)
  const eyePinRef = useRef<HTMLButtonElement | null>(null);
  const earPinRef = useRef<HTMLButtonElement | null>(null);
  const calloutPinRef = useRef<HTMLDivElement | null>(null);

  const autoAdvanceTimeoutRef = useRef<number | null>(null);

  // Core Application State
  const [mode, setMode] = useState<AppMode>('wajah');
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [selectedOrganId, setSelectedOrganId] = useState<string | null>(null);
  const [infoPanelOpen, setInfoPanelOpen] = useState<boolean>(() => !isMobileViewport());
  const [collapsed, setCollapsed] = useState<boolean>(() => isMobileViewport());
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [autoPlayScope, setAutoPlayScope] = useState<'none' | 'mata' | 'telinga' | 'semua'>('none');
  const autoWalkthrough = autoPlayScope !== 'none';
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [glossaryOpen, setGlossaryOpen] = useState<boolean>(false);
  const [narrationOpen, setNarrationOpen] = useState<boolean>(false);
  const [miniLabOpen, setMiniLabOpen] = useState<boolean>(false);
  const [conceptMapOpen, setConceptMapOpen] = useState<boolean>(false);
  const [quizOpen, setQuizOpen] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [hapticsEnabled, setHapticsEnabledState] = useState<boolean>(() =>
    getHapticsEnabled()
  );

  // Narration & Custom Voice-Over State
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [activeNarrationId, setActiveNarrationId] = useState<string | null>(null);
  const [autoNarrate, setAutoNarrate] = useState<boolean>(true);
  const [customVoiceOvers, setCustomVoiceOvers] = useState<Record<string, VoiceOverMeta>>({});
  const autoNarrateRef = useRef<boolean>(autoNarrate);
  autoNarrateRef.current = autoNarrate;

  // Anatomy Cutaway & Transparency State
  const [cutawayAmount, setCutawayAmount] = useState<number>(0);
  const [eyeCutaway, setEyeCutaway] = useState<boolean>(true);
  const [earCutaway, setEarCutaway] = useState<boolean>(true);
  const [cochleaCutaway, setCochleaCutaway] = useState<boolean>(false);

  // Vision & Hearing Interactive Simulation Parameters
  const [lightSource, setLightSource] = useState<LightSourceType>('pantulan');
  const [lightIntensity, setLightIntensity] = useState<number>(0.72);
  const [objectDistance, setObjectDistance] = useState<number>(0.48);
  const [soundSource, setSoundSource] = useState<SoundSourceType>('lonceng');
  const [soundAmplitude, setSoundAmplitude] = useState<number>(0.62);
  const [soundFrequency, setSoundFrequency] = useState<number>(440);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState<number>(0);

  const steps = useMemo(() => {
    if (mode === 'cahaya') return VISION_STEPS;
    if (mode === 'bunyi') return HEARING_STEPS;
    return [];
  }, [mode]);

  const activeStep = steps[activeStepIndex] ?? null;
  const selectedOrgan = selectedOrganId ? ORGAN_DETAILS[selectedOrganId] ?? null : null;

  const clearAutoAdvanceTimer = useCallback(() => {
    if (autoAdvanceTimeoutRef.current !== null) {
      window.clearTimeout(autoAdvanceTimeoutRef.current);
      autoAdvanceTimeoutRef.current = null;
    }
  }, []);

  // Mode switcher with smooth camera choreography and anatomical cutaway auto-adjust
  const handleSelectMode = useCallback((nextMode: AppMode) => {
    triggerHaptic('nav');
    clearAutoAdvanceTimer();
    const mobile = isMobileViewport();
    setMode(nextMode);
    setActiveStepIndex(0);
    setAutoPlayScope('none');

    if (nextMode === 'wajah') {
      setCutawayAmount(0);
      setSelectedOrganId(null);
      if (mobile) {
        setInfoPanelOpen(false);
        setCollapsed(true);
      }
      setAudioEnabled(false);
      toneEngineRef.current?.stop();
      narrationRef.current?.stop();
      controllerRef.current?.flyToPreset(MODE_CAMERA_PRESETS.wajah);
    } else if (nextMode === 'transparan') {
      setCutawayAmount(0.84);
      setSelectedOrganId(null);
      if (mobile) {
        setInfoPanelOpen(false);
        setCollapsed(true);
      }
      setAudioEnabled(false);
      toneEngineRef.current?.stop();
      narrationRef.current?.stop();
      controllerRef.current?.flyToPreset(MODE_CAMERA_PRESETS.transparan);
    } else if (nextMode === 'mata') {
      setCutawayAmount(0.84);
      setEyeCutaway(true);
      setSelectedOrganId('kornea');
      setInfoPanelOpen(!mobile);
      if (mobile) setCollapsed(true);
      setAudioEnabled(false);
      toneEngineRef.current?.stop();
      controllerRef.current?.flyToPreset(MODE_CAMERA_PRESETS.mata);
      if (autoNarrateRef.current) {
        narrationRef.current?.play('eye-2');
      }
    } else if (nextMode === 'telinga') {
      setCutawayAmount(0.86);
      setEarCutaway(true);
      setSelectedOrganId('gendang_telinga');
      setInfoPanelOpen(!mobile);
      if (mobile) setCollapsed(true);
      controllerRef.current?.flyToPreset(MODE_CAMERA_PRESETS.telinga);
      if (autoNarrateRef.current) {
        narrationRef.current?.play('ear-4');
      }
    } else if (nextMode === 'cahaya') {
      setCutawayAmount(0.84);
      setEyeCutaway(true);
      setSelectedOrganId(null);
      setIsPlaying(true);
      if (mobile) {
        setCollapsed(true);
        setInfoPanelOpen(false);
      }
      setAudioEnabled(false);
      toneEngineRef.current?.stop();
      controllerRef.current?.flyToPreset(VISION_STEPS[0].camera);
      if (autoNarrateRef.current) {
        narrationRef.current?.play('eye-1');
      }
    } else if (nextMode === 'bunyi') {
      setCutawayAmount(0.86);
      setEarCutaway(true);
      setSelectedOrganId(null);
      setIsPlaying(true);
      if (mobile) {
        setCollapsed(true);
        setInfoPanelOpen(false);
      }
      controllerRef.current?.flyToPreset(HEARING_STEPS[0].camera);
      if (autoNarrateRef.current) {
        narrationRef.current?.play('ear-1');
      }
    } else if (nextMode === 'perbandingan') {
      setCutawayAmount(0.85);
      setEyeCutaway(true);
      setEarCutaway(true);
      setSelectedOrganId(null);
      setInfoPanelOpen(!mobile);
      if (mobile) setCollapsed(true);
      setIsPlaying(true);
      setAudioEnabled(false);
      toneEngineRef.current?.stop();
      narrationRef.current?.stop();
      controllerRef.current?.flyToPreset(MODE_CAMERA_PRESETS.perbandingan);
    } else if (nextMode === 'jelajah') {
      setCutawayAmount(0.76);
      setEyeCutaway(true);
      setEarCutaway(true);
      setSelectedOrganId(null);
      if (mobile) {
        setInfoPanelOpen(false);
        setCollapsed(true);
      }
      setAudioEnabled(false);
      toneEngineRef.current?.stop();
      narrationRef.current?.stop();
      controllerRef.current?.flyToPreset(MODE_CAMERA_PRESETS.jelajah);
    }
  }, []);

  const handleSelectOrgan = useCallback(
    (organId: string) => {
      const detail = ORGAN_DETAILS[organId];
      if (!detail) return;
      triggerHaptic('organ');
      setSelectedOrganId(organId);
      setInfoPanelOpen(true);
      if (isMobileViewport()) {
        setCollapsed(true);
      }
      clearAutoAdvanceTimer();
      setAutoPlayScope('none');

      if (mode !== 'perbandingan') {
        controllerRef.current?.flyToPreset(detail.camera);
      }
      if (organId === 'koklea') {
        setCochleaCutaway(true);
      }
      if (autoNarrateRef.current) {
        const organSeg = getNarrationSegmentForOrgan(organId);
        if (organSeg) {
          narrationRef.current?.play(organSeg.id);
        }
      }
    },
    [mode, clearAutoAdvanceTimer]
  );

  const handleSelectStep = useCallback(
    (idx: number) => {
      triggerHaptic('step');
      clearAutoAdvanceTimer();
      setActiveStepIndex(idx);
      setAutoPlayScope('none');
      if (isMobileViewport()) {
        setCollapsed(true);
        setInfoPanelOpen(false);
      }
      const list = mode === 'cahaya' ? VISION_STEPS : mode === 'bunyi' ? HEARING_STEPS : [];
      const targetStep = list[idx];
      if (targetStep) {
        if (mode === 'bunyi' && targetStep.highlightKey === 'koklea') {
          setCochleaCutaway(true);
        }
        controllerRef.current?.flyToPreset(targetStep.camera);
      }
      if (autoNarrateRef.current && (mode === 'cahaya' || mode === 'bunyi')) {
        const segId = mode === 'cahaya' ? `eye-${idx + 1}` : `ear-${idx + 1}`;
        narrationRef.current?.play(segId);
      }
    },
    [mode, clearAutoAdvanceTimer]
  );

  const handleStopAutoPlay = useCallback(() => {
    triggerHaptic('tap');
    clearAutoAdvanceTimer();
    setAutoPlayScope('none');
    narrationRef.current?.stop();
  }, [clearAutoAdvanceTimer]);

  const startEyeWalkthrough = useCallback(
    (scope: 'mata' | 'semua') => {
      triggerHaptic('step');
      clearAutoAdvanceTimer();
      setMode('cahaya');
      setCutawayAmount(0.84);
      setEyeCutaway(true);
      setSelectedOrganId(null);
      setActiveStepIndex(0);
      setIsPlaying(true);
      setAutoPlayScope(scope);
      if (isMobileViewport()) {
        setCollapsed(true);
        setInfoPanelOpen(false);
      }
      setAudioEnabled(false);
      toneEngineRef.current?.stop();
      controllerRef.current?.flyToPreset(VISION_STEPS[0].camera);
      if (autoNarrateRef.current) {
        narrationRef.current?.play('eye-1');
      }
    },
    [clearAutoAdvanceTimer]
  );

  const startEarWalkthrough = useCallback(
    (scope: 'telinga' | 'semua' = 'telinga') => {
      triggerHaptic('step');
      clearAutoAdvanceTimer();
      setMode('bunyi');
      setCutawayAmount(0.86);
      setEarCutaway(true);
      setSelectedOrganId(null);
      setActiveStepIndex(0);
      setIsPlaying(true);
      setAutoPlayScope(scope);
      if (isMobileViewport()) {
        setCollapsed(true);
        setInfoPanelOpen(false);
      }
      controllerRef.current?.flyToPreset(HEARING_STEPS[0].camera);
      if (autoNarrateRef.current) {
        narrationRef.current?.play('ear-1');
      }
    },
    [clearAutoAdvanceTimer]
  );

  const handleStartLightSimulation = useCallback(() => {
    if (autoPlayScope === 'mata') {
      handleStopAutoPlay();
      return;
    }
    startEyeWalkthrough('mata');
  }, [autoPlayScope, handleStopAutoPlay, startEyeWalkthrough]);

  const handleStartSoundSimulation = useCallback(() => {
    if (autoPlayScope === 'telinga') {
      handleStopAutoPlay();
      return;
    }
    startEarWalkthrough('telinga');
  }, [autoPlayScope, handleStopAutoPlay, startEarWalkthrough]);

  const handleStartAllSimulations = useCallback(() => {
    if (autoPlayScope === 'semua') {
      handleStopAutoPlay();
      return;
    }
    startEyeWalkthrough('semua');
  }, [autoPlayScope, handleStopAutoPlay, startEyeWalkthrough]);

  const handleReplaySimulation = useCallback(() => {
    if (mode === 'cahaya') {
      startEyeWalkthrough(autoPlayScope === 'semua' ? 'semua' : 'mata');
    } else if (mode === 'bunyi') {
      startEarWalkthrough('telinga');
    }
  }, [mode, autoPlayScope, startEyeWalkthrough, startEarWalkthrough]);

  const handleJumpFromGlossary = useCallback(
    (targetMode: 'cahaya' | 'bunyi', stepIdx: number) => {
      triggerHaptic('nav');
      clearAutoAdvanceTimer();
      setMode(targetMode);
      setActiveStepIndex(stepIdx);
      setSelectedOrganId(null);
      setAutoPlayScope('none');
      if (isMobileViewport()) {
        setCollapsed(true);
        setInfoPanelOpen(false);
      }
      setCutawayAmount(targetMode === 'cahaya' ? 0.84 : 0.86);
      setIsPlaying(true);
      if (targetMode === 'cahaya') {
        setEyeCutaway(true);
        setAudioEnabled(false);
        toneEngineRef.current?.stop();
      } else {
        setEarCutaway(true);
      }
      const list = targetMode === 'cahaya' ? VISION_STEPS : HEARING_STEPS;
      const targetStep = list[stepIdx];
      if (targetStep) {
        controllerRef.current?.flyToPreset(targetStep.camera);
      }
      if (autoNarrateRef.current) {
        const segId = targetMode === 'cahaya' ? `eye-${stepIdx + 1}` : `ear-${stepIdx + 1}`;
        narrationRef.current?.play(segId);
      }
    },
    [clearAutoAdvanceTimer]
  );

  const handleJumpTo3D = useCallback(
    (targetMode: AppMode, stepIndex?: number, organId?: string) => {
      const mobile = isMobileViewport();
      if ((targetMode === 'cahaya' || targetMode === 'bunyi') && typeof stepIndex === 'number') {
        handleJumpFromGlossary(targetMode, stepIndex);
        if (organId && ORGAN_DETAILS[organId]) {
          setSelectedOrganId(organId);
          setInfoPanelOpen(!mobile);
        }
        return;
      }

      handleSelectMode(targetMode);
      if (organId && ORGAN_DETAILS[organId]) {
        setSelectedOrganId(organId);
        setInfoPanelOpen(!mobile);
        if (organId === 'koklea') setCochleaCutaway(true);
        controllerRef.current?.flyToPreset(ORGAN_DETAILS[organId].camera);
      }
    },
    [handleJumpFromGlossary, handleSelectMode]
  );

  const handleSelectPrimaryMenu = useCallback(
    (menuId: PrimaryMenuId) => {
      setMiniLabOpen(false);
      setConceptMapOpen(false);
      setQuizOpen(false);
      setGlossaryOpen(false);
      setNarrationOpen(false);

      if (menuId === 'petualangan_mata') {
        handleSelectMode('cahaya');
      } else if (menuId === 'petualangan_telinga') {
        handleSelectMode('bunyi');
      } else if (menuId === 'kepala_3d') {
        handleSelectMode('wajah');
      } else if (menuId === 'laboratorium_mini') {
        triggerHaptic('nav');
        clearAutoAdvanceTimer();
        setAutoPlayScope('none');
        narrationRef.current?.stop();
        setMiniLabOpen(true);
      } else if (menuId === 'peta_konsep') {
        triggerHaptic('nav');
        clearAutoAdvanceTimer();
        setAutoPlayScope('none');
        narrationRef.current?.stop();
        setConceptMapOpen(true);
      } else if (menuId === 'kuis') {
        triggerHaptic('nav');
        clearAutoAdvanceTimer();
        setAutoPlayScope('none');
        narrationRef.current?.stop();
        setQuizOpen(true);
      }
    },
    [handleSelectMode, clearAutoAdvanceTimer]
  );

  // Narration player & custom voice-over IndexedDB hydration
  const walkthroughStateRef = useRef({
    autoPlayScope,
    isPlaying,
    mode,
    autoNarrate,
    activeStepIndex,
  });
  walkthroughStateRef.current = {
    autoPlayScope,
    isPlaying,
    mode,
    autoNarrate,
    activeStepIndex,
  };

  const advanceAutoWalkthroughStep = useCallback(() => {
    const cur = walkthroughStateRef.current;
    if (cur.autoPlayScope === 'none' || !cur.isPlaying) return;
    if (cur.mode !== 'cahaya' && cur.mode !== 'bunyi') return;

    const list = cur.mode === 'cahaya' ? VISION_STEPS : HEARING_STEPS;
    const next = cur.activeStepIndex + 1;

    if (next >= list.length) {
      // If playing all explanations ("semua") and Vision just finished, continue automatically to Hearing!
      if (cur.autoPlayScope === 'semua' && cur.mode === 'cahaya') {
        setMode('bunyi');
        setCutawayAmount(0.86);
        setEarCutaway(true);
        setSelectedOrganId(null);
        setActiveStepIndex(0);
        walkthroughStateRef.current = {
          ...cur,
          mode: 'bunyi',
          activeStepIndex: 0,
        };
        controllerRef.current?.flyToPreset(HEARING_STEPS[0].camera);
        if (cur.autoNarrate) {
          narrationRef.current?.play('ear-1');
        }
        return;
      }
      setAutoPlayScope('none');
      return;
    }

    const nextStep = list[next];
    if (nextStep) {
      if (cur.mode === 'bunyi' && nextStep.highlightKey === 'koklea') {
        setCochleaCutaway(true);
      }
      controllerRef.current?.flyToPreset(nextStep.camera);
    }
    setActiveStepIndex(next);
    walkthroughStateRef.current = {
      ...cur,
      activeStepIndex: next,
    };
    if (cur.autoNarrate) {
      const nextSegId = cur.mode === 'cahaya' ? `eye-${next + 1}` : `ear-${next + 1}`;
      narrationRef.current?.play(nextSegId);
    }
  }, []);

  useEffect(() => {
    const player = new NarrationPlayer({
      onStateChange: (speaking, segId) => {
        setIsSpeaking(speaking);
        setActiveNarrationId(segId);
      },
      onPlaybackEnded: () => {
        const cur = walkthroughStateRef.current;
        if (cur.autoPlayScope === 'none' || !cur.isPlaying || !cur.autoNarrate) return;
        if (cur.mode !== 'cahaya' && cur.mode !== 'bunyi') return;

        clearAutoAdvanceTimer();
        autoAdvanceTimeoutRef.current = window.setTimeout(() => {
          autoAdvanceTimeoutRef.current = null;
          advanceAutoWalkthroughStep();
        }, 650);
      },
    });
    narrationRef.current = player;

    listCustomVoiceOverMeta().then(setCustomVoiceOvers);

    return () => {
      clearAutoAdvanceTimer();
      player.dispose();
      narrationRef.current = null;
    };
  }, [advanceAutoWalkthroughStep, clearAutoAdvanceTimer]);

  const handlePlaySegment = useCallback((segmentId: string) => {
    narrationRef.current?.play(segmentId);
  }, []);

  const handleStopNarration = useCallback(() => {
    clearAutoAdvanceTimer();
    setAutoPlayScope('none');
    narrationRef.current?.stop();
  }, [clearAutoAdvanceTimer]);

  const handleQuickNarrateCurrent = useCallback(() => {
    triggerHaptic('toggle');
    if (isSpeaking) {
      clearAutoAdvanceTimer();
      setAutoPlayScope('none');
      narrationRef.current?.stop();
      return;
    }
    if (selectedOrganId) {
      const organSeg = getNarrationSegmentForOrgan(selectedOrganId);
      if (organSeg) {
        narrationRef.current?.play(organSeg.id);
        return;
      }
    }
    const seg = getNarrationSegmentForState(mode, activeStepIndex);
    if (seg) {
      narrationRef.current?.play(seg.id);
    }
  }, [isSpeaking, mode, activeStepIndex, selectedOrganId, clearAutoAdvanceTimer]);

  const handleUploadVoiceOver = useCallback(async (segmentId: string, file: File) => {
    const meta = await saveCustomVoiceOver(segmentId, file);
    setCustomVoiceOvers((prev) => ({ ...prev, [segmentId]: meta }));
  }, []);

  const handleDeleteVoiceOver = useCallback(async (segmentId: string) => {
    await deleteCustomVoiceOver(segmentId);
    setCustomVoiceOvers((prev) => {
      const next = { ...prev };
      delete next[segmentId];
      return next;
    });
  }, []);

  const handleJumpFromNarration = useCallback(
    (seg: NarrationSegment) => {
      if (seg.targetMode === 'cahaya' || seg.targetMode === 'bunyi') {
        handleJumpFromGlossary(seg.targetMode, seg.stepIndex ?? 0);
      } else {
        handleSelectMode(seg.targetMode);
      }
      narrationRef.current?.play(seg.id);
    },
    [handleJumpFromGlossary, handleSelectMode]
  );

  // Auto-advance timer (runs when autoNarrate is OFF, or as safety fallback if audio/TTS is silent)
  useEffect(() => {
    if (!autoWalkthrough || !isPlaying) return;
    if (autoNarrate && isSpeaking) return;
    if (mode !== 'cahaya' && mode !== 'bunyi') return;

    const timer = window.setTimeout(() => {
      advanceAutoWalkthroughStep();
    }, 5200);

    return () => window.clearTimeout(timer);
  }, [autoWalkthrough, isPlaying, autoNarrate, isSpeaking, mode, activeStepIndex, advanceAutoWalkthroughStep]);

  // Refs for stable Three.js callbacks (zero WebGL teardown on state change)
  const selectModeRef = useRef(handleSelectMode);
  selectModeRef.current = handleSelectMode;
  const selectOrganRef = useRef(handleSelectOrgan);
  selectOrganRef.current = handleSelectOrgan;

  // Initialize Three.js Scene safely with try/catch
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    setInitError(null);
    setContextLost(false);

    const toneEngine = new HearingToneEngine();
    toneEngineRef.current = toneEngine;

    const updateDomPin = (el: HTMLElement | null, proj: ProjectedLabel) => {
      if (!el) return;
      if (!proj.visible) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.transform = `translate3d(${proj.x.toFixed(1)}px, ${proj.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    };

    let controller: AnatomySceneController | null = null;
    try {
      controller = new AnatomySceneController(container, {
        onSelectModeFrom3D: (targetMode) => {
          selectModeRef.current(targetMode);
        },
        onSelectOrganFrom3D: (organId) => {
          selectOrganRef.current(organId);
        },
        onUpdateProjections: (hotspots, callout) => {
          updateDomPin(eyePinRef.current, hotspots.mata);
          updateDomPin(earPinRef.current, hotspots.telinga);
          if (calloutPinRef.current) {
            if (!callout.visible) {
              calloutPinRef.current.style.opacity = '0';
            } else {
              calloutPinRef.current.style.opacity = '1';
              calloutPinRef.current.style.transform = `translate3d(${callout.x.toFixed(1)}px, ${callout.y.toFixed(1)}px, 0) translate(-50%, -120%)`;
            }
          }
        },
        onContextLost: () => setContextLost(true),
        onContextRestored: () => setContextLost(false),
      });
      controllerRef.current = controller;
    } catch {
      setInitError(
        'Browser atau perangkat saat ini belum mengaktifkan WebGL 3D. Coba muat ulang atau tutup tab lain yang berat.'
      );
    }

    return () => {
      controller?.dispose();
      controllerRef.current = null;
      toneEngine.dispose();
      toneEngineRef.current = null;
    };
  }, [retryKey]);

  // Determine 3D callout position & label (either active simulation step or clicked organ)
  const activeCallout = useMemo(() => {
    if (selectedOrgan && mode !== 'perbandingan') {
      return {
        label: selectedOrgan.name,
        pos: selectedOrgan.calloutPos,
        accent: selectedOrgan.organGroup === 'mata' ? 'sky' : 'amber',
      };
    }
    if (activeStep) {
      return {
        label: `${activeStep.index}. ${activeStep.title}`,
        pos: activeStep.calloutPos,
        accent: mode === 'cahaya' ? 'sky' : 'amber',
      };
    }
    return null;
  }, [selectedOrgan, activeStep, mode]);

  // Push React state updates imperatively to Three.js controller
  useEffect(() => {
    controllerRef.current?.updateState({
      mode,
      isPlaying,
      autoRotate,
      cutawayAmount,
      eyeCutaway,
      earCutaway,
      cochleaCutaway,
      lightSource,
      lightIntensity,
      objectDistance,
      soundSource,
      soundFrequency,
      soundAmplitude,
      highlightKey: activeStep ? activeStep.highlightKey : null,
      selectedOrganId,
      calloutWorldPos: activeCallout ? activeCallout.pos : null,
      showLabels,
    });
  }, [
    mode,
    isPlaying,
    autoRotate,
    cutawayAmount,
    eyeCutaway,
    earCutaway,
    cochleaCutaway,
    lightSource,
    lightIntensity,
    objectDistance,
    soundSource,
    soundFrequency,
    soundAmplitude,
    activeStep,
    selectedOrganId,
    activeCallout,
    showLabels,
  ]);

  // Sync child-safe Web Audio tone synthesizer
  useEffect(() => {
    const engine = toneEngineRef.current;
    if (!engine) return;
    if (audioEnabled && (mode === 'bunyi' || miniLabOpen) && isPlaying) {
      engine.start(soundFrequency, soundAmplitude);
    } else {
      engine.stop();
    }
  }, [audioEnabled, mode, miniLabOpen, isPlaying, soundFrequency, soundAmplitude]);

  // Track Fullscreen changes safely
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    triggerHaptic('tap');
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if iframe restricts Fullscreen API
    }
  };

  const handleToggleHaptics = () => {
    const next = !hapticsEnabled;
    setHapticsEnabled(next);
    setHapticsEnabledState(next);
    if (next) {
      triggerHaptic('tap');
    }
  };

  // Keyboard shortcuts: 'H' hides bottom dock, 'G' toggles Glosarium
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setCollapsed((prev) => !prev);
      } else if (e.key === 'g' || e.key === 'G') {
        setGlossaryOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleResetView = () => {
    triggerHaptic('tap');
    setAutoRotate(false);
    if (selectedOrgan && mode !== 'perbandingan') {
      controllerRef.current?.flyToPreset(selectedOrgan.camera);
    } else if (activeStep) {
      controllerRef.current?.flyToPreset(activeStep.camera);
    } else {
      controllerRef.current?.flyToPreset(MODE_CAMERA_PRESETS[mode]);
    }
  };

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#0b111c]">
      {/* Dedicated Isolated WebGL Canvas Mount Container */}
      <div
        ref={canvasMountRef}
        onPointerDown={() => {
          if (isMobileViewport() && !collapsed) {
            setCollapsed(true);
          }
        }}
        className="absolute inset-0 w-full h-full touch-canvas"
        aria-label="Scene 3D Interaktif Kepala, Mata, dan Telinga Manusia"
      />

      {/* Graceful WebGL Context Loss / Init Error Banner */}
      {(contextLost || initError) && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b111c]/95 p-6 text-center">
          <div className="max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-5">
            <h2 className="text-base font-semibold text-white mb-1.5">
              {initError ? 'Tampilan 3D Belum Dapat Dimuat' : 'Konteks Grafis 3D Terhenti'}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              {initError ??
                'Perangkat sedang memulihkan tampilan WebGL. Tekan tombol di bawah untuk memuat ulang tampilan 3D.'}
            </p>
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Muat Ulang 3D</span>
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TOP BAR: Title, Subtitle, Camera Utilities & 8-Mode Navigation     */}
      {/* ================================================================= */}
      <header className="fixed top-0 inset-x-0 z-20 pointer-events-none px-2.5 sm:px-4 pt-2 sm:pt-3 flex flex-col gap-1.5 sm:gap-2">
        <div className="flex items-center sm:items-start justify-between gap-2">
          {/* App Title & Subtitle */}
          <div className="pointer-events-none select-none min-w-0">
            <h1 className="text-[13px] sm:text-base font-extrabold tracking-tight text-white leading-tight truncate">
              PETUALANGAN CAHAYA DAN BUNYI
            </h1>
            <p className="hidden sm:block mt-0.5 text-xs text-sky-200/85 truncate">
              Bagaimana Mata dan Telinga Membantu Kita Mengenal Dunia?
            </p>
          </div>

          {/* Camera & Utility Toolbar */}
          <div
            className="pointer-events-auto flex items-center gap-1 shrink-0"
            role="toolbar"
            aria-label="Kontrol Kamera dan Utilitas"
          >
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                controllerRef.current?.zoomByFactor(0.8);
              }}
              title="Perbesar (Zoom In)"
              aria-label="Perbesar tampilan"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700/80 bg-[#0f172a]/92 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <ZoomIn className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                controllerRef.current?.zoomByFactor(1.25);
              }}
              title="Perkecil (Zoom Out)"
              aria-label="Perkecil tampilan"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700/80 bg-[#0f172a]/92 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <ZoomOut className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('toggle');
                setAutoRotate((prev) => !prev);
              }}
              title={autoRotate ? 'Hentikan Putar Otomatis' : 'Putar Model Otomatis'}
              aria-label="Putar otomatis model 3D"
              aria-pressed={autoRotate}
              className={`h-8 w-8 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                autoRotate
                  ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                  : 'border-slate-700/80 bg-[#0f172a]/92 text-slate-200 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Orbit className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleResetView}
              title="Reset Sudut Kamera"
              aria-label="Reset sudut kamera"
              className="h-8 w-8 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-lg border border-slate-700/80 bg-[#0f172a]/92 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleToggleHaptics}
              title={hapticsEnabled ? 'Umpan Balik Getar (Haptic): Aktif' : 'Umpan Balik Getar (Haptic): Nonaktif'}
              aria-label="Alihkan umpan balik getar haptic"
              aria-pressed={hapticsEnabled}
              className={`hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                hapticsEnabled
                  ? 'border-sky-500/60 bg-[#0f172a]/92 text-sky-300 hover:bg-slate-800'
                  : 'border-slate-700/80 bg-[#0f172a]/92 text-slate-500 hover:text-slate-300'
              }`}
            >
              <Vibrate className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
              aria-label="Alihkan layar penuh"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700/80 bg-[#0f172a]/92 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('toggle');
                setShowLabels((prev) => !prev);
              }}
              title={showLabels ? 'Sembunyikan Label 3D' : 'Tampilkan Label 3D'}
              aria-label="Tampilkan atau sembunyikan label 3D"
              aria-pressed={showLabels}
              className={`h-8 sm:h-9 px-2 sm:px-2.5 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                showLabels
                  ? 'border-sky-500/60 bg-[#0f172a]/92 text-sky-300'
                  : 'border-slate-700/80 bg-[#0f172a]/92 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Label</span>
            </button>

            <button
              type="button"
              onClick={handleQuickNarrateCurrent}
              title={isSpeaking ? 'Hentikan Suara Narasi' : 'Dengarkan Suara Narasi Tahap Ini'}
              aria-label={isSpeaking ? 'Hentikan suara narasi' : 'Putar suara narasi'}
              aria-pressed={isSpeaking}
              className={`h-8 sm:h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isSpeaking
                  ? 'border-emerald-400 bg-emerald-500 text-slate-950 font-semibold'
                  : 'border-slate-700/80 bg-[#0f172a]/92 text-slate-200 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {isSpeaking ? (
                <>
                  <Square className="h-3 w-3 fill-current" />
                  <span className="hidden sm:inline">Stop Narasi</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-sky-400" />
                  <span className="hidden sm:inline">Narasi</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                setNarrationOpen(true);
              }}
              title="Buka Naskah Narasi & Upload Voice Over"
              aria-label="Buka naskah narasi dan upload voice over"
              aria-expanded={narrationOpen}
              className={`h-8 sm:h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                narrationOpen
                  ? 'border-sky-400 bg-sky-500 text-slate-950'
                  : 'border-slate-700/80 bg-[#0f172a]/92 text-slate-200 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Mic className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden md:inline">Naskah &amp; VO</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                setGlossaryOpen(true);
              }}
              title="Buka Glosarium Istilah IPA & Medis (G)"
              aria-label="Buka glosarium"
              aria-expanded={glossaryOpen}
              className={`h-8 sm:h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                glossaryOpen
                  ? 'border-sky-400 bg-sky-500 text-slate-950'
                  : 'border-slate-700/80 bg-[#0f172a]/92 text-slate-200 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Glosarium</span>
            </button>
          </div>
        </div>

        {/* Clean 6-Item Main Navigation Bar for Grade 5 IPAS */}
        <nav
          aria-label="Menu Utama Pembelajaran"
          className="pointer-events-auto flex items-center gap-1 overflow-x-auto pb-1 max-w-full"
        >
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-700/75 bg-[#0b1324]/95 p-1">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const noOverlayOpen = !miniLabOpen && !conceptMapOpen && !quizOpen;
              const isActive =
                (item.id === 'laboratorium_mini' && miniLabOpen) ||
                (item.id === 'peta_konsep' && conceptMapOpen) ||
                (item.id === 'kuis' && quizOpen) ||
                (noOverlayOpen &&
                  item.id === 'petualangan_mata' &&
                  (mode === 'cahaya' || mode === 'mata')) ||
                (noOverlayOpen &&
                  item.id === 'petualangan_telinga' &&
                  (mode === 'bunyi' || mode === 'telinga')) ||
                (noOverlayOpen &&
                  item.id === 'kepala_3d' &&
                  (mode === 'wajah' ||
                    mode === 'transparan' ||
                    mode === 'jelajah' ||
                    mode === 'perbandingan'));

              let activeClass = 'bg-slate-100 text-slate-950';
              if (item.accent === 'sky') activeClass = 'bg-sky-500 text-slate-950';
              if (item.accent === 'amber') activeClass = 'bg-amber-400 text-slate-950';
              if (item.accent === 'violet') activeClass = 'bg-violet-400 text-slate-950';
              if (item.accent === 'emerald') activeClass = 'bg-emerald-400 text-slate-950';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPrimaryMenu(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? activeClass
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* ================================================================= */}
      {/* INTERACTIVE 3D FACE HOTSPOTS (Visible in Wajah Normal Mode)        */}
      {/* ================================================================= */}
      <button
        ref={eyePinRef}
        type="button"
        onClick={() => handleSelectMode('mata')}
        style={{ opacity: 0, pointerEvents: 'none' }}
        className="fixed top-0 left-0 z-10 inline-flex items-center gap-1.5 rounded-lg border border-sky-400/70 bg-[#0f172a]/92 px-2.5 py-1.5 text-xs font-semibold text-sky-200 shadow-lg hover:bg-sky-500 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
      >
        <Eye className="h-3.5 w-3.5 shrink-0" />
        <span>Mata · Cahaya</span>
      </button>

      <button
        ref={earPinRef}
        type="button"
        onClick={() => handleSelectMode('telinga')}
        style={{ opacity: 0, pointerEvents: 'none' }}
        className="fixed top-0 left-0 z-10 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/70 bg-[#0f172a]/92 px-2.5 py-1.5 text-xs font-semibold text-amber-200 shadow-lg hover:bg-amber-400 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
      >
        <Ear className="h-3.5 w-3.5 shrink-0" />
        <span>Telinga · Bunyi</span>
      </button>

      {/* ================================================================= */}
      {/* ACTIVE 3D ANATOMICAL CALLOUT PIN                                   */}
      {/* ================================================================= */}
      <div
        ref={calloutPinRef}
        style={{ opacity: 0 }}
        className="fixed top-0 left-0 z-10 pointer-events-none transition-opacity duration-150"
      >
        {activeCallout && (
          <div className="flex flex-col items-center">
            <div
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap bg-[#0f172a]/95 shadow-lg ${
                activeCallout.accent === 'sky'
                  ? 'border-sky-400/70 text-sky-200'
                  : 'border-amber-400/70 text-amber-200'
              }`}
            >
              {activeCallout.label}
            </div>
            <div
              className={`w-px h-4 ${
                activeCallout.accent === 'sky' ? 'bg-sky-400/70' : 'bg-amber-400/70'
              }`}
            />
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* NON-OBSTRUCTIVE ORGAN INFO CARD / SIDE-BY-SIDE COMPARISON PANEL    */}
      {/* ================================================================= */}
      <OrganInfoPanel
        mode={mode}
        selectedOrgan={selectedOrgan}
        onCloseOrgan={() => setSelectedOrganId(null)}
        panelOpen={infoPanelOpen}
        onTogglePanel={() => {
          setInfoPanelOpen((prev) => {
            const next = !prev;
            if (next && isMobileViewport()) {
              setCollapsed(true);
            }
            return next;
          });
        }}
        onOpenTechDrawer={() => {
          if (isMobileViewport()) {
            setCollapsed(true);
          }
        }}
      />

      {/* ================================================================= */}
      {/* UNIFIED COLLAPSIBLE BOTTOM CONTROL DOCK                            */}
      {/* ================================================================= */}
      <ControlDock
        mode={mode}
        onSelectMode={handleSelectMode}
        collapsed={collapsed}
        onToggleCollapse={() => {
          setCollapsed((prev) => {
            const next = !prev;
            if (!next && isMobileViewport()) {
              setInfoPanelOpen(false);
            }
            return next;
          });
        }}
        isPlaying={isPlaying}
        onTogglePlay={() => {
          setIsPlaying((prev) => {
            if (prev) {
              clearAutoAdvanceTimer();
              setAutoPlayScope('none');
              narrationRef.current?.stop();
            }
            return !prev;
          });
        }}
        autoPlayScope={autoPlayScope}
        onStartAllSimulations={handleStartAllSimulations}
        onStartLightSimulation={handleStartLightSimulation}
        onStartSoundSimulation={handleStartSoundSimulation}
        onStopAutoPlay={handleStopAutoPlay}
        onReplaySimulation={handleReplaySimulation}
        cutawayAmount={cutawayAmount}
        onChangeCutaway={setCutawayAmount}
        eyeCutaway={eyeCutaway}
        onToggleEyeCutaway={setEyeCutaway}
        earCutaway={earCutaway}
        onToggleEarCutaway={setEarCutaway}
        cochleaCutaway={cochleaCutaway}
        onToggleCochleaCutaway={setCochleaCutaway}
        selectedOrganId={selectedOrganId}
        onSelectOrgan={handleSelectOrgan}
        steps={steps}
        activeStepIndex={activeStepIndex}
        onSelectStep={handleSelectStep}
        lightSource={lightSource}
        onChangeLightSource={setLightSource}
        lightIntensity={lightIntensity}
        onChangeLightIntensity={setLightIntensity}
        objectDistance={objectDistance}
        onChangeObjectDistance={setObjectDistance}
        soundSource={soundSource}
        onChangeSoundSource={setSoundSource}
        soundAmplitude={soundAmplitude}
        onChangeSoundAmplitude={setSoundAmplitude}
        soundFrequency={soundFrequency}
        onChangeSoundFrequency={setSoundFrequency}
        audioEnabled={audioEnabled}
        onToggleAudio={() => setAudioEnabled((prev) => !prev)}
      />

      {/* Subtle Live Narration Caption Strip (Docked cleanly above round panel button on mobile, top-left on desktop) */}
      {isSpeaking && activeNarrationId && NARRATION_BY_ID[activeNarrationId] && (
        <div
          className={`fixed bottom-[136px] inset-x-2.5 sm:bottom-auto sm:inset-x-auto sm:top-[106px] sm:left-4 z-20 sm:max-w-[440px] rounded-lg border border-emerald-400/50 bg-[#0f172a]/92 px-2.5 py-1.5 sm:px-3 sm:py-2 shadow-xl ${
            !collapsed || (infoPanelOpen && (selectedOrgan !== null || mode === 'perbandingan'))
              ? 'hidden md:block'
              : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-0.5 sm:mb-1">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-semibold text-emerald-300 truncate">
              <Volume2 className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
              <span className="truncate">
                {NARRATION_BY_ID[activeNarrationId].orderLabel} ·{' '}
                {customVoiceOvers[activeNarrationId]
                  ? 'Voice Over Anda'
                  : NARRATION_BY_ID[activeNarrationId].bundledAudioUrl
                  ? 'Voice Over Studio'
                  : 'Narasi Bawaan'}
              </span>
            </span>
            <button
              type="button"
              onClick={handleStopNarration}
              className="text-[10.5px] sm:text-[11px] font-medium text-slate-300 hover:text-white shrink-0 cursor-pointer"
            >
              Hentikan
            </button>
          </div>
          <p className="text-[11px] sm:text-xs leading-snug sm:leading-relaxed text-slate-100 line-clamp-2 sm:line-clamp-none">
            &ldquo;{NARRATION_BY_ID[activeNarrationId].script}&rdquo;
          </p>
        </div>
      )}

      {/* Interactive IPA & Medical Glossary Overlay */}
      <GlossaryOverlay
        open={glossaryOpen}
        onClose={() => setGlossaryOpen(false)}
        currentMode={mode}
        activeStepIndex={activeStepIndex}
        onJumpToStep={handleJumpFromGlossary}
      />

      {/* Narration Script & Custom Voice-Over Studio Overlay */}
      <NarrationOverlay
        open={narrationOpen}
        onClose={() => setNarrationOpen(false)}
        isSpeaking={isSpeaking}
        activeSegmentId={activeNarrationId}
        autoNarrate={autoNarrate}
        onToggleAutoNarrate={setAutoNarrate}
        customVoiceOvers={customVoiceOvers}
        onPlaySegment={handlePlaySegment}
        onStopNarration={handleStopNarration}
        onUploadVoiceOver={handleUploadVoiceOver}
        onDeleteVoiceOver={handleDeleteVoiceOver}
        onJumpToSegment={handleJumpFromNarration}
      />

      {/* Laboratorium Mini (5 Percobaan IPAS Kelas 5 SD) */}
      <MiniLabOverlay
        open={miniLabOpen}
        onClose={() => setMiniLabOpen(false)}
        lightIntensity={lightIntensity}
        onChangeLightIntensity={setLightIntensity}
        soundAmplitude={soundAmplitude}
        onChangeSoundAmplitude={setSoundAmplitude}
        soundFrequency={soundFrequency}
        onChangeSoundFrequency={setSoundFrequency}
        audioEnabled={audioEnabled}
        onToggleAudio={() => setAudioEnabled((prev) => !prev)}
        onJumpTo3D={handleJumpTo3D}
      />

      {/* Peta Konsep Interaktif (Mata & Telinga) */}
      <ConceptMapOverlay
        open={conceptMapOpen}
        onClose={() => setConceptMapOpen(false)}
        onJumpTo3D={handleJumpTo3D}
      />

      {/* Uji Pengetahuanmu (15 Soal IPAS Kelas 5 Interaktif + Inspeksi 3D) */}
      <QuizOverlay
        open={quizOpen}
        onClose={() => setQuizOpen(false)}
        onInspectIn3D={handleJumpTo3D}
      />
    </main>
  );
}
