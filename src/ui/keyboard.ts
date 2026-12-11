/**
 * Ekran klavyesi: F düzeni, parmak renkleri, sıradaki tuş vurgusu,
 * Q hayaleti animasyonu ve kademeli ipucu soldurma (hint-0..3).
 */
import { KEY_BY_CHAR, KEY_BY_CODE, KEYBOARD_ROWS, shiftSideFor, type Finger } from '../layout/fLayout';
import { h, keyLabel } from './dom';
import { isLetter } from '../layout/turkish';
import { ctrlSideFor, NEWLINE, shortcutByChar } from '../layout/special';

export interface KbExtras {
  enter: boolean;
  caps: boolean;
  ctrl: boolean;
}

export interface NextOpts {
  /** Caps Lock'a basılmalı (aç/kapat) */
  caps?: boolean;
  /** Caps Lock açık: büyük harf için Shift gerekmez */
  capsOn?: boolean;
}

interface Special {
  code: string;
  label: string;
  w: number;
  finger?: Finger;
}

export class KeyboardView {
  readonly el: HTMLElement;
  private keys = new Map<string, HTMLElement>();
  private lit: HTMLElement[] = [];
  private ghostTimers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();

  constructor(kbType: 'iso' | 'ansi' = 'iso', opts: { compact?: boolean; showNumbers?: boolean } = {}) {
    this.el = h('div', { class: 'kb' + (opts.compact ? ' kb-compact' : '') });
    const iso = kbType === 'iso';
    const [num, top, home, bottom] = KEYBOARD_ROWS;
    const rowsSpec: Array<Array<string | Special>> = [];
    if (opts.showNumbers !== false) rowsSpec.push([...num, { code: 'Backspace', label: '⌫', w: 2 }]);
    if (iso) {
      rowsSpec.push([{ code: 'Tab', label: 'Tab', w: 1.5 }, ...top, { code: 'Enter', label: '⏎', w: 1.5 }]);
      rowsSpec.push([{ code: 'CapsLock', label: 'Caps', w: 1.75 }, ...home, { code: 'EnterLow', label: '', w: 1.25 }]);
      rowsSpec.push([{ code: 'ShiftLeft', label: '⇧', w: 1.25, finger: 'LP' }, ...bottom, { code: 'ShiftRight', label: '⇧', w: 2.75, finger: 'RP' }]);
    } else {
      rowsSpec.push([{ code: 'Tab', label: 'Tab', w: 1.5 }, ...top, 'Backslash']);
      rowsSpec.push([{ code: 'CapsLock', label: 'Caps', w: 1.75 }, ...home.filter((c) => c !== 'Backslash'), { code: 'Enter', label: '⏎', w: 2.25 }]);
      rowsSpec.push([{ code: 'ShiftLeft', label: '⇧', w: 2.25, finger: 'LP' }, ...bottom.filter((c) => c !== 'IntlBackslash'), { code: 'ShiftRight', label: '⇧', w: 2.75, finger: 'RP' }]);
    }
    rowsSpec.push([
      { code: 'ControlLeft', label: 'Ctrl', w: 1.5, finger: 'LP' },
      { code: 'MetaLeft', label: '⊞', w: 1.25 },
      { code: 'AltLeft', label: 'Alt', w: 1.25 },
      { code: 'Space', label: '', w: 6.25, finger: 'TH' },
      { code: 'AltRight', label: 'AltGr', w: 1.25 },
      { code: 'ControlRight', label: 'Ctrl', w: 1.5, finger: 'RP' },
    ]);

    rowsSpec.forEach((row, ri) => {
      const r = h('div', { class: 'kb-row' + (ri === rowsSpec.length - 1 ? ' kb-space' : '') });
      for (const item of row) {
        let el: HTMLElement;
        if (typeof item === 'string') {
          const def = KEY_BY_CODE.get(item)!;
          const isNum = def.row === 0;
          el = h(
            'div',
            { class: `key f-${def.finger}${def.homing ? ' homing' : ''}${isNum ? ' num' : ''}`, dataset: { code: item, ch: def.base } },
            isNum ? h('span', { class: 'sub' }, def.shift) : null,
            h('span', { class: 'lbl' }, keyLabel(def.base)),
          );
        } else {
          el = h('div', { class: `key special${item.finger ? ' f-' + item.finger : ''}${item.code === 'EnterLow' ? ' enter-low' : ''}`, style: `--w:${item.w}`, dataset: { code: item.code } }, h('span', { class: 'lbl' }, item.label));
        }
        this.keys.set(el.dataset.code!, el);
        r.appendChild(el);
      }
      this.el.appendChild(r);
    });
  }

  keyEl(code: string): HTMLElement | undefined {
    return this.keys.get(code);
  }

  /** Kilitli tuşları soluklaştır */
  setOpen(open: Set<string>, shiftOpen: boolean, extras: KbExtras = { enter: false, caps: false, ctrl: false }): void {
    for (const [code, el] of this.keys) {
      const def = KEY_BY_CODE.get(code);
      if (!def) {
        if (code.startsWith('Shift')) el.classList.toggle('locked', !shiftOpen);
        else if (code === 'Enter' || code === 'EnterLow') el.classList.toggle('locked', !extras.enter);
        else if (code === 'CapsLock') el.classList.toggle('locked', !extras.caps);
        else if (code.startsWith('Control')) el.classList.toggle('locked', !extras.ctrl);
        continue;
      }
      if (def.base === ' ') continue;
      el.classList.toggle('locked', !open.has(def.base) && !(shiftOpen && open.has(def.shift)));
    }
  }

  /** Sıradaki karakteri vurgula (gerekirse karşı Shift ile) */
  setNext(ch: string | null, opts: NextOpts = {}): void {
    for (const el of this.lit) el.classList.remove('next');
    this.lit = [];
    if (!ch) return;
    const add = (code: string) => {
      const e = this.keys.get(code);
      if (e) this.lit.push(e);
    };
    if (ch === NEWLINE) {
      add('Enter');
      add('EnterLow');
      for (const e of this.lit) e.classList.add('next');
      return;
    }
    const sc = shortcutByChar(ch);
    if (sc) {
      add(ctrlSideFor(ch));
      ch = sc.letter;
    }
    const entry = KEY_BY_CHAR.get(ch);
    if (!entry) return;
    if (opts.caps) {
      add('CapsLock');
      for (const e of this.lit) e.classList.add('next');
      return;
    }
    const el = this.keys.get(entry.key.code);
    if (el) this.lit.push(el);
    if (entry.shift && !(opts.capsOn && isLetter(ch))) {
      const side = shiftSideFor(ch);
      const s = side && this.keys.get(side);
      if (s) this.lit.push(s);
    }
    for (const e of this.lit) e.classList.add('next');
  }

  /** Q hayaleti: eski Q yerinde soluk 👻, doğru F yerinde parlama */
  ghost(qCode: string, fCode: string | null): void {
    const q = this.keys.get(qCode);
    if (q) this.flashClass(q, 'ghost-src', 1100);
    const f = fCode ? this.keys.get(fCode) : undefined;
    if (f) this.flashClass(f, 'ghost-dst', 1100);
  }

  press(code: string, ok: boolean): void {
    const el = this.keys.get(code);
    if (el) this.flashClass(el, ok ? 'pressed' : 'wrong', ok ? 120 : 260);
  }

  private flashClass(el: HTMLElement, cls: string, ms: number): void {
    el.classList.remove(cls);
    // Yeniden tetikle
    void el.offsetWidth;
    el.classList.add(cls);
    const key = el;
    const prev = this.ghostTimers.get(key);
    if (prev && cls.startsWith('ghost')) clearTimeout(prev);
    const t = setTimeout(() => el.classList.remove(cls), ms);
    if (cls.startsWith('ghost')) this.ghostTimers.set(key, t);
  }

  /** 0: tam ipucu, 1: renkler soluk, 2: harfler gizli, 3: klavye gizli */
  setHint(level: number): void {
    this.el.classList.remove('hint-0', 'hint-1', 'hint-2', 'hint-3');
    this.el.classList.add('hint-' + Math.max(0, Math.min(3, level)));
  }

  /** Takılınca ipucunu geçici olarak geri getir */
  reveal(on: boolean): void {
    this.el.classList.toggle('reveal', on);
  }

  /** İstatistik ısı haritası için tuş renkleri */
  setHeat(values: Map<string, { color: string; fg?: string; title: string; text?: string }>): void {
    for (const [code, el] of this.keys) {
      const v = values.get(code);
      el.style.removeProperty('--heat');
      el.style.removeProperty('color');
      el.removeAttribute('title');
      el.querySelector('.heat-val')?.remove();
      if (v) {
        el.style.setProperty('--heat', v.color);
        if (v.fg) el.style.color = v.fg;
        el.title = v.title;
        el.classList.add('heat');
        if (v.text !== undefined) {
          let sub = el.querySelector('.heat-val');
          if (!sub) {
            sub = h('span', { class: 'heat-val' });
            el.appendChild(sub);
          }
          sub.textContent = v.text;
        }
      }
    }
  }
}
