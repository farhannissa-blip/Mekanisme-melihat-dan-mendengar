/**
 * Procedural Web Audio API gentle acoustic tone generator for the hearing mechanism.
 * Strictly volume-limited for child-safe, comfortable educational listening.
 */
export class HearingToneEngine {
  private ctx: AudioContext | null = null;
  private oscMain: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private active = false;

  private computeSafeGain(amplitude: number): number {
    // Strictly capped at 0.075 max gain so sound is always gentle & non-startling
    const clamped = Math.max(0.15, Math.min(1.0, amplitude));
    return 0.012 + clamped * 0.063;
  }

  public start(frequencyHz: number, amplitude = 0.6) {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (this.active) {
      this.update(frequencyHz, amplitude);
      return;
    }

    const now = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(this.computeSafeGain(amplitude), now + 0.14);
    gain.connect(this.ctx.destination);

    const oscMain = this.ctx.createOscillator();
    oscMain.type = 'sine';
    oscMain.frequency.setValueAtTime(frequencyHz, now);
    oscMain.connect(gain);

    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.14, now);
    subGain.connect(gain);

    const oscSub = this.ctx.createOscillator();
    oscSub.type = 'triangle';
    oscSub.frequency.setValueAtTime(frequencyHz * 2, now);
    oscSub.connect(subGain);

    oscMain.start(now);
    oscSub.start(now);

    this.oscMain = oscMain;
    this.oscSub = oscSub;
    this.gainNode = gain;
    this.active = true;
  }

  public update(frequencyHz: number, amplitude: number) {
    if (!this.ctx || !this.active || !this.oscMain || !this.oscSub || !this.gainNode) return;
    const now = this.ctx.currentTime;
    const clampedFreq = Math.max(150, Math.min(2000, frequencyHz));
    this.oscMain.frequency.setTargetAtTime(clampedFreq, now, 0.04);
    this.oscSub.frequency.setTargetAtTime(clampedFreq * 2, now, 0.04);
    this.gainNode.gain.setTargetAtTime(this.computeSafeGain(amplitude), now, 0.05);
  }

  public stop() {
    if (!this.ctx || !this.active) return;
    const now = this.ctx.currentTime;
    try {
      this.gainNode?.gain.cancelScheduledValues(now);
      this.gainNode?.gain.setTargetAtTime(0.0001, now, 0.04);
      const o1 = this.oscMain;
      const o2 = this.oscSub;
      window.setTimeout(() => {
        try {
          o1?.stop();
          o2?.stop();
          o1?.disconnect();
          o2?.disconnect();
        } catch {
          // ignore
        }
      }, 120);
    } catch {
      // ignore
    }
    this.oscMain = null;
    this.oscSub = null;
    this.gainNode = null;
    this.active = false;
  }

  public dispose() {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
