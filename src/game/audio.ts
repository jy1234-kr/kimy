export class BusAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  isMuted(): boolean {
    return this.muted;
  }

  init(): void {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private tone(
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType = 'sine',
    vol = 0.06,
    delay = 0
  ): void {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noiseBurst(dur: number, filterFreq: number, vol = 0.05, delay = 0): void {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, filterFreq * 0.45), t + dur);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  holdTap(combo = 0): void {
    const pitchBoost = Math.min(180, combo * 9);
    this.tone(285 + pitchBoost, 410 + pitchBoost, 0.055, 'triangle', 0.045);
  }

  shift(): void {
    this.tone(210, 300, 0.065, 'sine', 0.042);
  }

  warning(): void {
    this.tone(660, 660, 0.075, 'square', 0.022, 0);
    this.tone(820, 820, 0.09, 'square', 0.025, 0.11);
  }

  perfectDodge(): void {
    this.tone(523.25, 659.25, 0.1, 'triangle', 0.065, 0);
    this.tone(783.99, 1046.5, 0.18, 'sine', 0.06, 0.07);
  }

  bump(heavy = true): void {
    this.tone(heavy ? 120 : 165, 36, heavy ? 0.28 : 0.18, 'sawtooth', heavy ? 0.1 : 0.055);
    if (heavy) {
      this.noiseBurst(0.18, 220, 0.06);
    }
  }

  meditate(): void {
    // Gentle watercolor pentatonic arpeggio
    this.tone(392.0, 392.0, 0.22, 'sine', 0.05, 0);
    this.tone(493.88, 493.88, 0.26, 'sine', 0.05, 0.08);
    this.tone(587.33, 587.33, 0.3, 'sine', 0.045, 0.16);
    this.tone(783.99, 783.99, 0.42, 'sine', 0.045, 0.24);
  }

  windowBlast(): void {
    this.noiseBurst(0.65, 1600, 0.07, 0);
    this.tone(620, 340, 0.18, 'triangle', 0.035, 0);
  }

  coffee(): void {
    this.tone(520, 760, 0.09, 'triangle', 0.055, 0);
    this.tone(420, 620, 0.08, 'triangle', 0.05, 0.09);
    this.tone(180, 92, 0.24, 'sawtooth', 0.055, 0.19);
  }

  legCross(): void {
    this.noiseBurst(0.14, 900, 0.045, 0);
    this.tone(240, 380, 0.09, 'triangle', 0.05, 0.02);
  }

  radioWater(): void {
    this.tone(620, 880, 0.09, 'sine', 0.04, 0);
    this.tone(540, 780, 0.09, 'sine', 0.04, 0.08);
    this.tone(690, 960, 0.11, 'sine', 0.04, 0.16);
  }

  brakeScreech(): void {
    this.noiseBurst(0.32, 2400, 0.05, 0);
    this.tone(150, 42, 0.26, 'sawtooth', 0.09, 0);
  }

  peeSplash(): void {
    // Comic gasp pop
    this.tone(360, 760, 0.09, 'square', 0.035, 0);
    // Soft rushing stream white noise ("쏴아아...")
    this.noiseBurst(1.15, 1300, 0.065, 0.18);
    this.noiseBurst(0.85, 820, 0.045, 0.65);
    // Comical sad descending slide whistle
    this.tone(520, 140, 0.72, 'triangle', 0.065, 0.55);
  }

  milestone(): void {
    this.tone(440, 440, 0.1, 'triangle', 0.05, 0);
    this.tone(554.37, 554.37, 0.12, 'triangle', 0.05, 0.09);
    this.tone(659.25, 659.25, 0.22, 'triangle', 0.055, 0.18);
  }

  heartbeat(): void {
    this.tone(92, 46, 0.12, 'sine', 0.09, 0);
    this.tone(82, 42, 0.14, 'sine', 0.07, 0.17);
  }

  win(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n, idx === 3 ? 0.48 : 0.14, 'triangle', 0.075, idx * 0.1);
    });
  }

  lose(): void {
    this.tone(280, 240, 0.18, 'sawtooth', 0.055, 0);
    this.tone(220, 175, 0.22, 'sawtooth', 0.055, 0.18);
    this.tone(170, 68, 0.55, 'sawtooth', 0.065, 0.39);
  }
}
