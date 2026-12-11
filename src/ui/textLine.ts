/**
 * Tek satır, kayan metin: büyük yazı, sıradaki karakter belirgin,
 * yazılanlar soluk, hatalar kırmızı alt çizgili.
 */
import { h } from './dom';
import { displayChar, isShortcutChar, NEWLINE } from '../layout/special';

export class TextLine {
  readonly el: HTMLElement;
  private strip: HTMLElement;
  private spans: HTMLElement[] = [];
  private pos = 0;
  private ghostPos = -1;
  /** Her karakterin piksel konumu (özel tuş etiketleri farklı genişlikte olduğu için) */
  private offsets: number[] | null = null;
  private onResize = () => {
    this.offsets = null;
    this.paint(this.pos, false);
  };

  constructor() {
    this.strip = h('div', { class: 'strip' });
    this.el = h('div', { class: 'textline' }, h('div', { class: 'caret-zone' }), this.strip);
    window.addEventListener('resize', this.onResize);
  }

  destroy(): void {
    window.removeEventListener('resize', this.onResize);
  }

  setText(text: string): void {
    this.strip.textContent = '';
    this.spans = [];
    const frag = document.createDocumentFragment();
    for (const c of text) {
      const s = document.createElement('span');
      s.className = c === ' ' ? 'ch sp' : c === NEWLINE ? 'ch nl' : isShortcutChar(c) ? 'ch tok' : 'ch';
      s.textContent = c === ' ' ? '\u00a0' : displayChar(c);
      this.spans.push(s);
      frag.appendChild(s);
    }
    this.strip.appendChild(frag);
    this.pos = 0;
    this.ghostPos = -1;
    this.offsets = null;
    this.paint(0, true);
  }

  /** Konum değişince yalnız etkilenen spanları güncelle */
  update(pos: number, errorAt: Set<number>, wrongTyped?: Map<number, string>): void {
    const from = Math.min(this.pos, pos);
    const to = Math.max(this.pos, pos);
    for (let i = Math.max(0, from - 1); i <= Math.min(this.spans.length - 1, to); i++) {
      const s = this.spans[i];
      s.classList.toggle('done', i < pos);
      s.classList.toggle('err', errorAt.has(i));
      s.classList.toggle('cur', i === pos);
      if (wrongTyped) s.classList.toggle('wrong', wrongTyped.has(i) && i < pos);
    }
    this.pos = pos;
    this.paint(pos, false);
  }

  /** Mevcut konumda hata işareti */
  markError(pos: number): void {
    const s = this.spans[pos];
    if (!s) return;
    s.classList.add('err');
    s.classList.remove('shake');
    void s.offsetWidth;
    s.classList.add('shake');
  }

  private paint(pos: number, all: boolean): void {
    if (all) this.spans.forEach((s, i) => s.classList.toggle('cur', i === pos));
    this.strip.style.setProperty('--x', this.xAt(pos) + 'px');
  }

  /** Hayalet Yarışı: hayaletin imleci */
  setGhost(pos: number): void {
    if (pos === this.ghostPos) return;
    this.spans[this.ghostPos]?.classList.remove('ghost-cur');
    this.ghostPos = pos;
    this.spans[pos]?.classList.add('ghost-cur');
  }

  /** Özel vurgu (ör. Hayalet Avı'nda hedef harfler) */
  markChars(pred: (c: string, i: number) => boolean, cls: string): void {
    this.spans.forEach((s, i) => s.classList.toggle(cls, pred(s.textContent ?? '', i)));
  }

  private xAt(pos: number): number {
    if (!this.spans.length || !this.strip.isConnected) return 0;
    if (!this.offsets) {
      this.offsets = this.spans.map((s) => s.offsetLeft);
      const last = this.spans[this.spans.length - 1];
      this.offsets.push(last.offsetLeft + last.offsetWidth);
    }
    return this.offsets[Math.min(pos, this.offsets.length - 1)] ?? 0;
  }

  spanAt(i: number): HTMLElement | undefined {
    return this.spans[i];
  }
}
