import type { App, Screen } from '../../app';
import { h } from '../dom';
import { BADGES, levelFromXp } from '../../stats/rewards';

export function badgesScreen(app: App): Screen {
  const p = app.data.progress;
  const got = Object.keys(p.badges).length;
  const el = h(
    'div',
    { class: 'page page-narrow' },
    h('div', { class: 'topbar' }, h('button', { class: 'btn', 'data-nav': '', 'data-autofocus': '', onclick: () => app.go('home') }, '← Geri (Esc)'), h('h1', { style: 'margin:0' }, 'Rozetler')),
    h('p', { class: 'muted' }, `${got}/${BADGES.length} rozet · Seviye ${levelFromXp(p.xp)} · ${p.xp} XP · En uzun seri ${p.streak.best} gün`),
    h(
      'div',
      { class: 'badges' },
      ...BADGES.map((b) =>
        h(
          'div',
          { class: 'badge' + (p.badges[b.id] ? '' : ' off'), title: b.desc },
          h('div', { class: 'bi' }, b.icon),
          h('div', { style: 'font-weight:650' }, b.name),
          h('div', { class: 'muted' }, b.desc),
          p.badges[b.id] ? h('div', { class: 'faint', style: 'font-size:11px' }, new Date(p.badges[b.id]).toLocaleDateString('tr-TR')) : null,
        ),
      ),
    ),
  );
  return { el, menu: true, back: () => app.go('home') };
}
