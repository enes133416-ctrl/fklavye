/**
 * Tüm modların ortak geri bildirimi: sıradaki tuş ve parmak, Q hayaleti
 * animasyonu (sessiz, cezasız), tık sesleri, takılınca ipucunun geri gelmesi.
 */
import type { App } from '../app';
import { codeForChar, fingerForChar, KEY_BY_CHAR, qGhostCodeFor, shiftSideFor } from '../layout/fLayout';
import type { KeyResult } from '../engine/typingCore';
import type { KeyboardView } from '../ui/keyboard';
import type { HandsView } from '../ui/hands';
import { hintLevel, keyMastery } from './hints';

const HESITATE_MS = 2000;

export class Feedback {
  private hesTimer: ReturnType<typeof setTimeout> | null = null;
  private level = 0;
  combo = 0;
  bestCombo = 0;

  constructor(
    private app: App,
    private kb: KeyboardView,
    private hands: HandsView,
    private wrap: HTMLElement,
  ) {
    this.refreshHint();
  }

  /** override: tanışma turunda tam ipucu (0) */
  refreshHint(override?: number): void {
    this.level = override ?? hintLevel(this.app);
    this.kb.setHint(this.level);
    this.wrap.classList.toggle('hide-hands', this.level >= 2);
  }

  /** Sıradaki karakteri göster */
  next(ch: string | null): void {
    this.kb.setNext(ch);
    if (ch) {
      const f = fingerForChar(ch);
      const needShift = KEY_BY_CHAR.get(ch)?.shift;
      const shiftFinger = needShift ? (shiftSideFor(ch) === 'ShiftLeft' ? 'LP' : 'RP') : null;
      this.hands.highlight(f, shiftFinger);
      // Seviye 2'de yeni/zayıf tuşun harfi yine de görünür
      this.kb.el.classList.toggle('force-next', keyMastery(this.app, ch) < 0.6);
    } else this.hands.highlight(null);
    this.armHesitation();
  }

  private armHesitation(): void {
    if (this.hesTimer) clearTimeout(this.hesTimer);
    this.kb.reveal(false);
    this.wrap.classList.toggle('hide-hands', this.level >= 2);
    if (this.level === 0) return;
    this.hesTimer = setTimeout(() => {
      this.kb.reveal(true);
      this.wrap.classList.remove('hide-hands');
    }, HESITATE_MS);
  }

  /** Bir tuş basışının sonucu */
  key(res: Pick<KeyResult, 'kind' | 'target' | 'ghost' | 'wordDone' | 'rt'>, code: string, now: number): void {
    const ok = res.kind === 'correct';
    this.kb.press(code, ok);
    this.app.fatigue.push(now, ok, res.rt);
    if (ok) {
      this.combo++;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.app.sound.key();
      if (res.wordDone) this.app.sound.word();
    } else {
      this.combo = 0;
      if (res.ghost) {
        // Hayalet: sadece bilgi ver — ses yok, ceza yok
        const q = qGhostCodeFor(res.target);
        if (q) this.kb.ghost(q, codeForChar(res.target.toLocaleLowerCase('tr-TR')));
      } else {
        this.app.sound.error();
      }
    }
  }

  wordBurst(el: Element | null | undefined): void {
    this.app.particles.burstAt(el, getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#6fc48a', 8);
  }

  destroy(): void {
    if (this.hesTimer) clearTimeout(this.hesTimer);
  }
}
