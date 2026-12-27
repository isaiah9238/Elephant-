class MusicBoxAudioEngine {
  private ctx: AudioContext | null = null;
  private isMuted = false;
  private fadeMultiplier = 1;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay policy rejection until next user gesture
      });
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
  }

  public setFadeMultiplier(multiplier: number): void {
    this.fadeMultiplier = Math.min(1, Math.max(0, multiplier));
  }

  public playChime(frequencyHz: number, warmthPct = 55, durationSec = 1.9): void {
    if (this.isMuted || this.fadeMultiplier <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const peakGain = Math.max(0.008, 0.18 * this.fadeMultiplier);
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(peakGain, now + 0.018);
    masterGain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);
    masterGain.connect(ctx.destination);

    // Warm lowpass filter controlled by warmthPct (0 = bright crystal, 100 = warm wooden cradle box)
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const cutoff = 4800 - (Math.min(100, Math.max(0, warmthPct)) / 100) * 2600;
    filter.frequency.setValueAtTime(cutoff, now);
    filter.connect(masterGain);

    // Fundamental pure tone
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(frequencyHz, now);
    osc1.connect(filter);

    // Music-box tine harmonic (2.0x octave shimmer, faster decay)
    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.06, now);
    harmonicGain.gain.exponentialRampToValueAtTime(0.0005, now + durationSec * 0.45);
    harmonicGain.connect(filter);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(frequencyHz * 2, now);
    osc2.connect(harmonicGain);

    // Gentle fifth resonance
    const fifthGain = ctx.createGain();
    fifthGain.gain.setValueAtTime(0.025, now);
    fifthGain.gain.exponentialRampToValueAtTime(0.0004, now + durationSec * 0.35);
    fifthGain.connect(filter);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(frequencyHz * 2.998, now);
    osc3.connect(fifthGain);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);

    osc1.stop(now + durationSec + 0.05);
    osc2.stop(now + durationSec * 0.5);
    osc3.stop(now + durationSec * 0.4);
  }
}

export const musicBoxAudio = new MusicBoxAudioEngine();
