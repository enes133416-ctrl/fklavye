/** Yazı satırı ve klavye/el ipuçları (özel tuşlar dahil). */
import { FINGER_NAMES, fingerForChar, KEY_BY_CHAR, shiftSideFor, type Finger } from '../../src/layout/fLayout';
import { ctrlSideFor, displayChar, isShortcutChar, shortcutByChar } from '../../src/layout/special';
import { isLetter } from '../../src/layout/turkish';
import { h } from '../../src/ui/dom';
import { HandsView } from '../../src/ui/hands';
import { KeyboardView } from '../../src/ui/keyboard';
import { BACKSPACE, CAPS, CTRL, ENTER, keyName, SHIFT, TAB } from './curriculum';
import type { Rec } from './core';

const SYMBOL: Record<string, string> = { [TAB]: '⇥', [BACKSPACE]: '⌫', [CAPS]: '⇪' };

export class Line {
  readonly strip = h('div', { class: 'strip' });
  readonly el = h('div', { class: 'textline' }, this.strip);
  private spans: HTMLElement[];

  constructor(text: string) {
    this.spans = [...text].map((c) => {
      const special = c in SYMBOL || isShortcutChar(c);
      const s = h('span', { class: 'ch' + (special ? ' tok' : c === ENTER ? ' nl' : '') }, c === ' ' ? '\u00a0' : (SYMBOL[c] ?? displayChar(c)));
      this.strip.append(s);
      return s;
    });
  }

  update(recs: readonly Rec[], wrong: boolean): void {
    const pos = recs.length;
    this.spans.forEach((s, i) => {
      s.classList.toggle('done', i < pos);
      s.classList.toggle('err', i < pos && !recs[i].ok);
      s.classList.toggle('cur', i === pos);
      s.classList.toggle('bad', i === pos && wrong);
    });
    const cur = this.spans[Math.min(pos, this.spans.length - 1)];
    this.strip.style.setProperty('--x', cur.offsetLeft + 'px');
  }

  shake(pos: number): void {
    const s = this.spans[pos];
    if (!s) return;
    s.classList.remove('shake');
    void s.offsetWidth;
    s.classList.add('shake');
  }
}

/** Özel tuşların klavyedeki yeri ve parmağı */
const SPECIAL: Record<string, [codes: string[], finger: Finger]> = {
  [TAB]: [['Tab'], 'LP'],
  [CAPS]: [['CapsLock'], 'LP'],
  [BACKSPACE]: [['Backspace'], 'RP'],
  [ENTER]: [['Enter', 'EnterLow'], 'RP'],
};

const HESITATE_MS = 1500;

export class Hints {
  readonly kb: KeyboardView;
  readonly hands = new HandsView();
  readonly el: HTMLElement;
  readonly caption = h('div', { class: 'caption' });
  private lit: HTMLElement[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** blind: sınavda ipucu yalnız duraksayınca görünür */
  constructor(
    ansi: boolean,
    private open: Set<string>,
    private blind: boolean,
  ) {
    this.kb = new KeyboardView(ansi ? 'ansi' : 'iso');
    this.kb.setOpen(open, open.has(SHIFT), { enter: open.has(ENTER), caps: open.has(CAPS), ctrl: open.has(CTRL) });
    for (const [k, code] of [[TAB, 'Tab'], [BACKSPACE, 'Backspace']] as const) this.kb.keyEl(code)?.classList.toggle('locked', !open.has(k));
    this.kb.setHint(blind ? 2 : 0);
    this.el = h('div', { class: 'kb-wrap' + (blind ? ' hide-hands' : '') }, this.kb.el, this.hands.el as unknown as HTMLElement);
  }

  next(ch: string, capsOn: boolean): void {
    this.lit.forEach((e) => e.classList.remove('next'));
    this.lit = [];
    const sp = SPECIAL[ch];
    if (sp) {
      this.kb.setNext(null);
      this.lit = sp[0].map((c) => this.kb.keyEl(c)).filter((e): e is HTMLElement => !!e);
      this.lit.forEach((e) => e.classList.add('next'));
      this.hands.highlight(sp[1]);
      this.say(`${keyName(ch)} · ${FINGER_NAMES[sp[1]]} parmak`);
    } else {
      this.kb.setNext(ch || null, { capsOn });
      const sc = shortcutByChar(ch);
      const base = sc ? sc.letter : ch;
      const f = ch ? fingerForChar(base) : null;
      const shift = !sc && KEY_BY_CHAR.get(ch)?.shift && !(capsOn && isLetter(ch));
      const side = sc ? ctrlSideFor(ch) : shift ? shiftSideFor(ch) : null;
      const extra: Finger | null = side ? (side.endsWith('Left') ? 'LP' : 'RP') : null;
      this.hands.highlight(f, extra);
      if (f) {
        const mod = side ? `${side.endsWith('Left') ? 'Sol' : 'Sağ'} ${sc ? 'Ctrl' : 'Shift'} + ` : '';
        this.say(ch === ' ' ? 'Boşluk · başparmak' : `${mod}${keyName(base)} · ${FINGER_NAMES[f]} parmak${sc ? ` (${sc.meaning})` : ''}`);
      }
    }
    clearTimeout(this.timer);
    if (!this.blind) return;
    this.reveal(false);
    this.timer = setTimeout(() => this.reveal(true), HESITATE_MS);
  }

  /** Yeni tuşları klavyede işaretle */
  mark(keys: readonly string[]): void {
    for (const k of keys) {
      const codes = k === SHIFT ? ['ShiftLeft', 'ShiftRight'] : k === CTRL ? ['ControlLeft', 'ControlRight'] : (SPECIAL[k]?.[0] ?? [KEY_BY_CHAR.get(k)?.key.code ?? '']);
      for (const c of codes) this.kb.keyEl(c)?.classList.add('fresh');
    }
  }

  has(k: string): boolean {
    return this.open.has(k);
  }

  private say(t: string): void {
    this.caption.textContent = t;
  }

  private reveal(on: boolean): void {
    this.kb.reveal(on);
    this.el.classList.toggle('hide-hands', !on);
    this.caption.classList.toggle('hidden', !on);
  }

  destroy(): void {
    clearTimeout(this.timer);
  }
}
