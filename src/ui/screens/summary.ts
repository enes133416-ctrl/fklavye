import type { App, Screen } from '../../app';
import type { Controller } from '../../games/session';
import { summarize } from '../../games/summary';
import { applySessionRewards } from '../../stats/rewards';
import { h, fmtPct, fmtNum, fmtTime } from '../dom';

export function summaryScreen(app: App, params?: Record<string, unknown>): Screen {
  const ctrl = params!.ctrl as Controller;
  const early = Boolean(params?.early);
  const s = summarize(app, ctrl);
  const d = app.data;
  if (s.chars > 0) {
    d.history.sessions.push({
      t: Date.now(),
      durationMs: s.durationMs,
      chars: s.chars,
      acc: s.acc,
      wpm: s.wpm,
      ghostRate: s.ghostRate,
      improvedKey: s.improvedKey ?? undefined,
      improvedBy: s.improvedBy,
    });
  }
  let rewardLine: HTMLElement | null = null;
  if (ctrl.kind === 'session' && !early) {
    const r = applySessionRewards(app);
    for (const b of r.badges) app.toast(`${b.icon} Rozet: ${b.name}`, 'good', 4500);
    for (const q of r.quests) app.toast(`✅ Görev tamam: ${q.title}`, 'good', 4500);
    if (r.levelUp) app.sound.level();
    rewardLine = h('p', { class: 'muted' }, `Seans tamamlandı: +${r.xp} XP`);
    app.sound.win();
  }
  app.store.saveNow();
  const kpi = (v: string, k: string) => h('div', { class: 'kpi' }, h('div', { class: 'v' }, v), h('div', { class: 'k' }, k));
  const el = h(
    'div',
    { class: 'center-page' },
    h(
      'div',
      { class: 'calib summary', style: 'max-width:820px' },
      h('h1', null, ctrl.kind === 'session' && !early ? 'Seans bitti! 🎉' : 'Güzel çalışma! 👏'),
      h('div', { class: 'highlight' }, s.headline),
      h('div', { class: 'kpis' }, kpi(fmtPct(s.acc), 'Doğruluk'), kpi(fmtPct(s.regularity), 'Ritim düzeni'), kpi(fmtNum(s.wpm), 'DBK'), kpi(fmtTime(s.durationMs), 'Süre')),
      s.suggestions.length ? h('div', { class: 'panel', style: 'text-align:left' }, h('h3', null, 'Bir sonraki için'), ...s.suggestions.map((x) => h('p', null, '• ', x))) : null,
      rewardLine,
      h('p', { class: 'muted' }, 'İpucu: günde 2–3 kısa seans, tek uzun seanstan daha etkilidir.'),
      h('div', { class: 'row', style: 'justify-content:center;margin-top:16px' }, h('button', { class: 'btn primary', 'data-nav': '', 'data-autofocus': '', onclick: () => app.go('home') }, 'Ana menü (Enter)'), h('button', { class: 'btn', 'data-nav': '', onclick: () => app.go('stats') }, '📊 İstatistikler')),
    ),
  );
  return { el, menu: true, back: () => app.go('home') };
}
