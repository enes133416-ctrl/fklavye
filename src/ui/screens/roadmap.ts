/** Yol haritası: tüm tuşların kilit durumu ve ustalığı tek bakışta ("yetenek ağacı") */
import type { App, Screen } from '../../app';
import { h, svg, keyLabel, fmtPct } from '../dom';
import { UNITS, nextLockedKey, checkUnlock } from '../../engine/progression';
import { PSEUDO_NAMES } from '../../layout/special';
import { keyMastery, targetMs } from '../../games/hints';
import { unlockKey } from '../../games/outcome';
import { FINGER_NAMES, KEY_BY_CHAR } from '../../layout/fLayout';

function ring(m: number): SVGElement {
  const r = 29;
  const c = 2 * Math.PI * r;
  return svg(
    'svg',
    { viewBox: '0 0 64 64', width: 64, height: 64 },
    svg('circle', { cx: 32, cy: 32, r, fill: 'none', stroke: 'var(--line)', 'stroke-width': 4 }),
    svg('circle', { cx: 32, cy: 32, r, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-dasharray': `${c * m} ${c}`, transform: 'rotate(-90 32 32)' }),
  );
}

export function roadmapScreen(app: App): Screen {
  const render = (): HTMLElement => {
    const p = app.data.progress;
    const next = nextLockedKey(p.open);
    const chk = checkUnlock(app.data.stats, p.open, targetMs(app));
    const manual = () => {
      if (!next) return;
      unlockKey(app, next);
      app.sound.unlock();
      app.toast(`🔓 ${keyLabel(next)} elle açıldı. Sıradaki derste tanışacaksınız.`, 'unlock');
      app.store.saveNow();
      app.go('roadmap');
    };
    const units = UNITS.map((u) => {
      const allOpen = u.keys.every((k) => p.open.includes(k));
      const anyOpen = u.keys.some((k) => p.open.includes(k));
      const won = Boolean(p.bossWins[u.id]);
      return h(
        'div',
        { class: 'unit' + (anyOpen ? '' : ' locked') },
        h('div', null, h('div', { style: 'font-weight:650' }, `${u.id + 1}. ${u.name}`), h('div', { class: 'muted', style: 'font-size:13px' }, allOpen ? 'Tüm tuşlar açık' : anyOpen ? 'Devam ediyor' : 'Kilitli')),
        h(
          'div',
          { class: 'nodes' },
          ...u.keys.map((k) => {
            const open = p.open.includes(k);
            const m = open ? keyMastery(app, k) : 0;
            const isNext = k === next;
            const finger = FINGER_NAMES[KEY_BY_CHAR.get(k)?.key.finger ?? 'TH'];
            return h(
              isNext ? 'button' : 'div',
              {
                class: 'node' + (open ? '' : ' locked') + (isNext ? ' nextup' : ''),
                title: PSEUDO_NAMES[k] ? PSEUDO_NAMES[k] + (open ? ` · ustalık ${fmtPct(m)}` : '') : `${keyLabel(k)} — ${finger} parmak${open ? ` · ustalık ${fmtPct(m)}` : ''}`,
                'data-nav': isNext ? '' : undefined,
                onclick: isNext ? manual : undefined,
              },
              open ? ring(m) : null,
              keyLabel(k),
              h('span', { class: 'm' }, open ? fmtPct(m) : isNext ? 'sıradaki' : '🔒'),
            );
          }),
        ),
        h('div', { class: 'node boss-node', title: won ? 'Boss yenildi' : allOpen ? 'Boss hazır — menüden Boss Savaşı' : 'Ünite tamamlanınca' }, won ? '🏆' : allOpen ? '⚔️' : '🔒', h('span', { class: 'm' }, won ? 'yenildi' : allOpen ? 'hazır' : 'boss')),
      );
    });
    return h(
      'div',
      { class: 'page' },
      h('div', { class: 'topbar' }, h('button', { class: 'btn', 'data-nav': '', 'data-autofocus': '', onclick: () => app.go('home') }, '← Geri (Esc)'), h('h1', { style: 'margin:0' }, 'Yol haritası'), h('div', { class: 'grow' }), next ? h('button', { class: 'btn', 'data-nav': '', onclick: manual }, `Sıradaki tuşu şimdi aç: ${keyLabel(next)}`) : null),
      h(
        'p',
        { class: 'muted' },
        'Yeni tuş, açık tuşların ortalaması %92 doğruluğu ve hedef hızın %70’ini geçince kendiliğinden açılır. ',
        next ? `Şu an: doğruluk ${fmtPct(chk.avgAccuracy)}, hız ${fmtPct(chk.avgSpeed)} (her tuşta en az 15 deneme gerekir).` : 'Tüm tuşlar açık!',
      ),
      h('div', { class: 'tree' }, ...units),
    );
  };
  const el = render();
  return { el, menu: true, back: () => app.go('home') };
}
