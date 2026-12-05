/** Basit el çizimi: hangi parmakla basılacağını gösterir. */
import type { Finger } from '../layout/fLayout';
import { svg } from './dom';

// [x, y, genişlik, yükseklik] — sol el, serçeden başparmağa
const LEFT: Array<[Finger, number, number, number, number]> = [
  ['LP', 8, 46, 18, 46],
  ['LR', 30, 22, 19, 70],
  ['LM', 53, 12, 19, 80],
  ['LI', 76, 24, 19, 68],
];

export class HandsView {
  readonly el: SVGElement;
  private fingers = new Map<Finger, SVGElement>();

  constructor() {
    this.el = svg('svg', { viewBox: '0 0 300 170', class: 'hands', 'aria-hidden': 'true' });
    const mk = (side: 'L' | 'R', mirror: boolean) => {
      const g = svg('g', mirror ? { transform: 'translate(300,0) scale(-1,1)' } : {});
      g.appendChild(svg('rect', { x: 8, y: 92, width: 92, height: 66, rx: 26, class: 'palm' }));
      for (const [f, x, y, w, hh] of LEFT) {
        const id = (side + f.slice(1)) as Finger;
        const r = svg('rect', { x, y, width: w, height: hh, rx: 9, class: `finger f-${id}` });
        this.fingers.set(id, r);
        g.appendChild(r);
      }
      const th = svg('rect', { x: 96, y: 104, width: 40, height: 18, rx: 9, class: 'finger f-TH', transform: 'rotate(28 96 104)' });
      g.appendChild(th);
      if (side === 'L') this.fingers.set('TH', th);
      else th.classList.add('th-r');
      this.el.appendChild(g);
    };
    mk('L', false);
    mk('R', true);
  }

  highlight(f: Finger | null, extra?: Finger | null): void {
    this.el.querySelectorAll('.active').forEach((e) => e.classList.remove('active'));
    if (!f) return;
    if (f === 'TH') {
      this.el.querySelectorAll('.f-TH').forEach((e) => e.classList.add('active'));
    } else this.fingers.get(f)?.classList.add('active');
    if (extra) this.fingers.get(extra)?.classList.add('active');
  }
}
