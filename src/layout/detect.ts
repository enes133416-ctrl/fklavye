/**
 * İşletim sistemi klavye düzenini otomatik algılama:
 * event.key ile event.code karşılaştırılır. Son birkaç "bilgilendirici" basış oylanır,
 * böylece kullanıcı Windows'ta düzen değiştirirse (Alt+Shift / Win+Boşluk) algı güncellenir.
 */
import { KEY_BY_CODE, Q_TR_BY_CODE, US_BY_CODE } from './fLayout';

export type OsLayout = 'F' | 'Q' | 'US' | 'unknown';

const WINDOW = 8;

export class LayoutDetector {
  private samples: Array<Set<OsLayout>> = [];

  /** Bir tuş basışını işle. Bilgilendiriciyse true döner. */
  observe(code: string, key: string): boolean {
    if (key.length !== 1) return false;
    const k = key.toLocaleLowerCase('tr-TR');
    const f = KEY_BY_CODE.get(code)?.base;
    const q = Q_TR_BY_CODE[code];
    const us = US_BY_CODE[code];
    if (f === undefined || f === ' ') return false;
    // Rakam satırı bilgi vermez (çoğu düzende aynı)
    if (/^Digit/.test(code)) return false;
    const match = new Set<OsLayout>();
    if (k === f) match.add('F');
    if (k === q) match.add('Q');
    if (k === us) match.add('US');
    // Hepsi aynıysa veya hiçbiri eşleşmiyorsa bilgi yok
    if (match.size === 0 || match.size === 3) return false;
    this.samples.push(match);
    if (this.samples.length > WINDOW) this.samples.shift();
    return true;
  }

  get layout(): OsLayout {
    if (this.samples.length < 3) return 'unknown';
    const recent = this.samples.slice(-WINDOW);
    const score: Record<OsLayout, number> = { F: 0, Q: 0, US: 0, unknown: 0 };
    for (const s of recent) for (const l of s) score[l] += 1 / s.size;
    const ranked = (['F', 'Q', 'US'] as OsLayout[]).sort((a, b) => score[b] - score[a]);
    const best = ranked[0];
    if (score[best] / recent.length >= 0.7) return best;
    // Q ve US ayırt edilemiyorsa (ör. sadece harf tuşları) "F değil" demek yeterli
    if ((score.Q + score.US) / recent.length >= 0.8) return score.US > score.Q ? 'US' : 'Q';
    return 'unknown';
  }

  reset(): void {
    this.samples = [];
  }
}
