import { h } from './dom';

export interface HudItem {
  id: string;
  label: string;
  small?: boolean;
  cls?: string;
}

/** Oyun sırasında göstergeler: doğruluk ve ritim büyük, hız küçük */
export class Hud {
  readonly el: HTMLElement;
  private vals = new Map<string, HTMLElement>();
  private boxes = new Map<string, HTMLElement>();

  constructor() {
    this.el = h('div', { class: 'hud' });
  }

  setItems(items: HudItem[]): void {
    this.el.textContent = '';
    this.vals.clear();
    this.boxes.clear();
    for (const it of items) {
      const v = h('div', { class: 'v' }, '–');
      const box = h('div', { class: `m${it.small ? ' small' : ''}${it.cls ? ' ' + it.cls : ''}` }, v, h('div', { class: 'k' }, it.label));
      this.vals.set(it.id, v);
      this.boxes.set(it.id, box);
      this.el.appendChild(box);
    }
  }

  set(id: string, value: string): void {
    const v = this.vals.get(id);
    if (v && v.textContent !== value) v.textContent = value;
  }

  show(id: string, on: boolean): void {
    const b = this.boxes.get(id);
    if (b) b.style.display = on ? '' : 'none';
  }
}
