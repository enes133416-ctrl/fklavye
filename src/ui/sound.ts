/** Web Audio ile sentezlenmiş kısa, yumuşak sesler (dosya yok). */
export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  enabled = true;
  keySounds = false;
  volume = 0.5;

  private ensure(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext({ latencyHint: 'interactive' });
        this.master = this.ctx.createGain();
        this.master.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    this.master!.gain.value = this.volume * 0.6;
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'sine', gain = 0.3, when = 0, slideTo?: number): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, gain: number, hp = 2000): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = hp;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(this.master);
    src.start();
  }

  /** Tuş tıkı (isteğe bağlı) */
  key(): void {
    if (this.keySounds) this.noise(0.025, 0.25, 3000);
  }
  /** Doğru kelime: hafif tık */
  word(): void {
    this.tone(880, 0.07, 'sine', 0.12);
    this.tone(1320, 0.06, 'sine', 0.06, 0.03);
  }
  /** Hata: çok yumuşak, cezalandırmayan */
  error(): void {
    this.tone(220, 0.06, 'triangle', 0.06);
  }
  combo(n: number): void {
    const base = 660 * Math.pow(1.06, Math.min(12, n));
    this.tone(base, 0.08, 'sine', 0.1);
  }
  pop(): void {
    this.tone(500, 0.09, 'sine', 0.14, 0, 1200);
  }
  metronome(accent: boolean): void {
    this.tone(accent ? 1500 : 1000, 0.03, 'square', accent ? 0.06 : 0.035);
  }
  level(): void {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, 'sine', 0.12, i * 0.08));
  }
  win(): void {
    [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.12, i * 0.09));
  }
  soft(): void {
    this.tone(440, 0.25, 'sine', 0.08, 0, 330);
  }
  unlock(): void {
    [659, 880, 1175].forEach((f, i) => this.tone(f, 0.22, 'sine', 0.12, i * 0.11));
  }
}
