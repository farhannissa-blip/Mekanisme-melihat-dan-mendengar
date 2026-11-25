/**
 * Web Vibration API helper for subtle, tactile haptic feedback on supported
 * mobile/touch devices. Fails silently on unsupported browsers, desktop, or
 * restricted iframe contexts.
 */

export type HapticPattern = 'tap' | 'nav' | 'organ' | 'step' | 'toggle';

const HAPTIC_STORAGE_KEY = 'ipa3d_haptics_enabled';
const MIN_COOLDOWN_MS = 35;

const PATTERNS: Record<HapticPattern, number | number[]> = {
  // Ultra-light micro-pulse for toolbar buttons, tabs, and presets
  tap: 10,
  // Clean single pulse for switching major visualization modes
  nav: 14,
  // Distinct subtle double-tap confirmation when selecting a 3D organ
  organ: [14, 24, 18],
  // Crisp rhythmic pulse when starting or stepping through light/sound stages
  step: [10, 18, 12],
  // Soft tick for binary toggles (play/pause, cutaway, labels, audio)
  toggle: 8,
};

let hapticsEnabledCache: boolean | null = null;
let lastTriggerTime = 0;

export function isHapticsSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.vibrate === 'function'
  );
}

export function getHapticsEnabled(): boolean {
  if (hapticsEnabledCache !== null) return hapticsEnabledCache;
  try {
    const stored = window.localStorage.getItem(HAPTIC_STORAGE_KEY);
    if (stored === 'false') {
      hapticsEnabledCache = false;
      return false;
    }
  } catch {
    // Ignore storage access errors in private/sandboxed contexts
  }
  hapticsEnabledCache = true;
  return true;
}

export function setHapticsEnabled(enabled: boolean): void {
  hapticsEnabledCache = enabled;
  try {
    window.localStorage.setItem(HAPTIC_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage access errors
  }
  if (!enabled && isHapticsSupported()) {
    try {
      navigator.vibrate(0);
    } catch {
      // Ignore
    }
  }
}

export function triggerHaptic(pattern: HapticPattern = 'tap'): boolean {
  if (!getHapticsEnabled() || !isHapticsSupported()) {
    return false;
  }

  const now = Date.now();
  if (now - lastTriggerTime < MIN_COOLDOWN_MS) {
    return false;
  }
  lastTriggerTime = now;

  try {
    return navigator.vibrate(PATTERNS[pattern]);
  } catch {
    return false;
  }
}
