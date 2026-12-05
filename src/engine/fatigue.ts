/**
 * Yorgunluk algılama: son 60 saniyede hata oranı artıyor VE tepki süresi uzuyorsa
 * nazikçe mola önerilir. Ayrıca uzun kesintisiz çalışmada da önerilir.
 */
import { median } from './stats';

interface Ev {
  t: number;
  ok: boolean;
  rt: number | null;
}

export interface FatigueSignal {
  tired: boolean;
  reason: 'errors+slow' | 'long' | null;
  errBefore: number;
  errAfter: number;
  rtBefore: number;
  rtAfter: number;
}

export class FatigueMonitor {
  private events: Ev[] = [];
  private lastSuggest = -Infinity;
  private activeSince: number | null = null;
  private lastEvent = 0;

  constructor(
    private windowMs = 60_000,
    private cooldownMs = 4 * 60_000,
    private longMs = 12 * 60_000,
  ) {}

  push(t: number, ok: boolean, rt: number | null): void {
    if (this.activeSince === null || t - this.lastEvent > 60_000) this.activeSince = t;
    this.lastEvent = t;
    this.events.push({ t, ok, rt });
    const cutoff = t - this.windowMs * 1.5;
    while (this.events.length && this.events[0].t < cutoff) this.events.shift();
  }

  /** Mola verildi: sayaçları sıfırla */
  rested(t: number): void {
    this.events = [];
    this.activeSince = null;
    this.lastSuggest = t;
  }

  check(t: number): FatigueSignal {
    const none: FatigueSignal = { tired: false, reason: null, errBefore: 0, errAfter: 0, rtBefore: 0, rtAfter: 0 };
    if (t - this.lastSuggest < this.cooldownMs) return none;
    if (this.activeSince !== null && t - this.activeSince > this.longMs) {
      this.lastSuggest = t;
      return { ...none, tired: true, reason: 'long' };
    }
    const half = this.windowMs / 2;
    const a = this.events.filter((e) => e.t >= t - this.windowMs && e.t < t - half);
    const b = this.events.filter((e) => e.t >= t - half);
    if (a.length < 25 || b.length < 25) return none;
    const err = (xs: Ev[]) => xs.filter((e) => !e.ok).length / xs.length;
    const rts = (xs: Ev[]) => median(xs.filter((e) => e.ok && e.rt !== null).map((e) => e.rt!));
    const errBefore = err(a);
    const errAfter = err(b);
    const rtBefore = rts(a);
    const rtAfter = rts(b);
    const tired = errAfter >= errBefore + 0.04 && errAfter >= 0.07 && rtAfter >= rtBefore * 1.12;
    if (tired) this.lastSuggest = t;
    return { tired, reason: tired ? 'errors+slow' : null, errBefore, errAfter, rtBefore, rtAfter };
  }
}
