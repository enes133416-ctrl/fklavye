/**
 * Hafif SVG grafikleri (kütüphane yok). Tek eksen, ince çizgiler,
 * silik ızgara, uç değer etiketi ve imleçli araç ipucu.
 */
import { h, svg } from './dom';

export interface Pt {
  label: string;
  y: number;
}

interface LineOpts {
  color: string; // CSS değişkeni, ör. var(--series-1)
  name: string;
  yFmt: (v: number) => string;
  yMin?: number;
  yMax?: number;
  height?: number;
}

/** Temiz eksen adımı: 1, 2, 2.5, 5 × 10ⁿ */
export function niceStep(v: number): number {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return m * p;
}

export function lineChart(points: Pt[], o: LineOpts): HTMLElement {
  const root = h('div', { class: 'viz' });
  if (points.length < 2) {
    root.appendChild(h('div', { class: 'viz-empty' }, 'Grafik için birkaç tur daha gerekli.'));
    return root;
  }
  const W = 560;
  const H = o.height ?? 200;
  const m = { l: 40, r: 46, t: 12, b: 26 };
  // 4 eşit, temiz aralık
  let yMin = o.yMin ?? 0;
  let yMax: number;
  if (o.yMax !== undefined) {
    const step = niceStep((o.yMax - yMin) / 4);
    yMax = o.yMax;
    yMin = yMax - step * 4;
  } else {
    const step = niceStep((Math.max(...points.map((p) => p.y)) * 1.08 - yMin) / 4);
    yMax = yMin + step * 4;
  }
  const x = (i: number) => m.l + (i / (points.length - 1)) * (W - m.l - m.r);
  const y = (v: number) => m.t + (1 - (v - yMin) / (yMax - yMin || 1)) * (H - m.t - m.b);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': o.name });
  // Izgara: 4 yatay çizgi
  for (let i = 0; i <= 4; i++) {
    const v = yMin + ((yMax - yMin) * i) / 4;
    s.appendChild(svg('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: i === 0 ? 'baseline' : 'gridline' }));
    const t = svg('text', { x: m.l - 6, y: y(v) + 4, 'text-anchor': 'end', class: 'tick' });
    t.textContent = o.yFmt(v);
    s.appendChild(t);
  }
  // X etiketleri: ilk, orta, son
  for (const i of [...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])]) {
    const t = svg('text', { x: x(i), y: H - 6, 'text-anchor': i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle', class: 'tick' });
    t.textContent = points[i].label;
    s.appendChild(t);
  }
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join('');
  s.appendChild(svg('path', { d: `${d}L${x(points.length - 1)},${y(yMin)}L${x(0)},${y(yMin)}Z`, class: 'area', style: `fill:${o.color}` }));
  s.appendChild(svg('path', { d, class: 'line', style: `stroke:${o.color}` }));
  const last = points[points.length - 1];
  s.appendChild(svg('circle', { cx: x(points.length - 1), cy: y(last.y), r: 4, class: 'dot', style: `fill:${o.color}` }));
  const end = svg('text', { x: x(points.length - 1) + 8, y: y(last.y) + 4, class: 'endlabel' });
  end.textContent = o.yFmt(last.y);
  s.appendChild(end);
  // Hover: imleç + ipucu
  const cross = svg('line', { y1: m.t, y2: H - m.b, class: 'cross', style: 'display:none' });
  const hdot = svg('circle', { r: 5, class: 'dot', style: `fill:${o.color};display:none` });
  s.append(cross, hdot);
  const tip = h('div', { class: 'viz-tip' });
  root.append(s, tip);
  s.addEventListener('mousemove', (e) => {
    const r = s.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.max(0, Math.min(points.length - 1, Math.round(((px - m.l) / (W - m.l - m.r)) * (points.length - 1))));
    const p = points[i];
    cross.setAttribute('x1', String(x(i)));
    cross.setAttribute('x2', String(x(i)));
    cross.style.display = '';
    hdot.setAttribute('cx', String(x(i)));
    hdot.setAttribute('cy', String(y(p.y)));
    hdot.style.display = '';
    tip.innerHTML = '';
    tip.append(h('div', { class: 'muted' }, p.label), h('div', null, h('span', { class: 'sw', style: `background:${o.color}` }), `${o.name}: `, h('b', null, o.yFmt(p.y))));
    tip.style.left = `${(x(i) / W) * r.width}px`;
    tip.style.top = `${(y(p.y) / H) * r.height}px`;
    tip.classList.add('on');
  });
  s.addEventListener('mouseleave', () => {
    cross.style.display = 'none';
    hdot.style.display = 'none';
    tip.classList.remove('on');
  });
  root.appendChild(tableView([o.name], points.map((p) => [p.label, o.yFmt(p.y)])));
  return root;
}

export interface Bar {
  label: string;
  value: number;
  text: string;
  tip?: string;
}

/** Yatay çubuklar: ≤24px kalınlık, uçta 4px yuvarlak, değer uçta */
export function barChart(bars: Bar[], o: { color: string; max?: number; name: string }): HTMLElement {
  const root = h('div', { class: 'viz' });
  if (!bars.some((b) => b.value > 0)) {
    root.appendChild(h('div', { class: 'viz-empty' }, 'Henüz yeterli veri yok.'));
    return root;
  }
  const W = 560;
  const row = 28;
  const H = bars.length * row + 4;
  const m = { l: 86, r: 56 };
  const max = o.max ?? Math.max(...bars.map((b) => b.value));
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': o.name });
  s.appendChild(svg('line', { x1: m.l, x2: m.l, y1: 0, y2: H, class: 'baseline' }));
  const tip = h('div', { class: 'viz-tip' });
  bars.forEach((b, i) => {
    const y0 = i * row + 4;
    const bw = Math.max(0, ((W - m.l - m.r) * b.value) / (max || 1));
    const lab = svg('text', { x: m.l - 8, y: y0 + 14, 'text-anchor': 'end', class: 'barlabel' });
    lab.textContent = b.label;
    // Uçta yuvarlak, tabanda kare
    const r = Math.min(4, bw);
    const bh = 18;
    const path = `M${m.l},${y0}H${m.l + bw - r}Q${m.l + bw},${y0} ${m.l + bw},${y0 + r}V${y0 + bh - r}Q${m.l + bw},${y0 + bh} ${m.l + bw - r},${y0 + bh}H${m.l}Z`;
    const bar = svg('path', { d: path, style: `fill:${o.color}` });
    const hit = svg('rect', { x: m.l, y: y0 - 4, width: W - m.l, height: row, fill: 'transparent' });
    const val = svg('text', { x: m.l + bw + 6, y: y0 + 14, class: 'barval' });
    val.textContent = b.text;
    hit.addEventListener('mousemove', (e) => {
      const rr = s.getBoundingClientRect();
      tip.innerHTML = '';
      tip.append(h('div', null, h('span', { class: 'sw', style: `background:${o.color}` }), h('b', null, b.label), ': ', b.tip ?? b.text));
      tip.style.left = `${e.clientX - rr.left}px`;
      tip.style.top = `${((y0) / H) * rr.height}px`;
      tip.classList.add('on');
    });
    hit.addEventListener('mouseleave', () => tip.classList.remove('on'));
    s.append(lab, bar, val, hit);
  });
  root.append(s, tip);
  return root;
}

export function tableView(cols: string[], rows: string[][]): HTMLElement {
  return h(
    'details',
    { class: 'tableview' },
    h('summary', null, 'Tablo olarak göster'),
    h('table', { class: 'tbl' }, h('tr', null, h('th', null, ''), ...cols.map((c) => h('th', null, c))), ...rows.map((r) => h('tr', null, ...r.map((c) => h('td', null, c))))),
  );
}

/** Sıralı mavi rampa (0..1) → renk; ve üzerine yazılacak metin rengi */
const RAMP = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];
export function seqColor(t: number): { bg: string; fg: string } {
  const i = Math.max(0, Math.min(RAMP.length - 1, Math.round(t * (RAMP.length - 1))));
  return { bg: RAMP[i], fg: i >= 3 ? '#ffffff' : '#111111' };
}
