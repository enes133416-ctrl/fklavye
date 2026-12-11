import type { App, Screen } from '../../app';
import { h, keyLabel, fmtPct } from '../dom';
import { GAME_NAMES, type GameId } from '../../stats/profile';
import { checkUnlock, nextLockedKey, charSet } from '../../engine/progression';
import { storyLines } from '../../engine/textgen';
import { ensureQuests, levelFromXp, xpForLevel } from '../../stats/rewards';
import { targetMs, topGhostKeys } from '../../games/hints';
import { availableBoss } from '../../games/session';

const MODES: Array<{ id: GameId; ico: string; desc: string }> = [
  { id: 'practice', ico: '✍️', desc: 'Gerçek kelimelerle uyarlanabilir ders' },
  { id: 'zen', ico: '🌊', desc: 'Süre yok, skor yok — dinlenerek pratik' },
  { id: 'rain', ico: '🌧️', desc: 'Kelimeler yere değmeden yaz' },
  { id: 'race', ico: '🏁', desc: 'Kendi en iyi turunun hayaletine karşı' },
  { id: 'hunt', ico: '👻', desc: 'Q alışkanlığını söndür' },
  { id: 'rhythm', ico: '🥁', desc: 'Metronomla sabit tempo' },
  { id: 'boss', ico: '⚔️', desc: 'Ünite sonu zor kombinasyonlar' },
  { id: 'story', ico: '📜', desc: 'Atasözleri ve cümleler' },
];

export function homeScreen(app: App): Screen {
  const d = app.data;
  const p = d.progress;
  const quests = ensureQuests(app);
  const lvl = levelFromXp(p.xp);
  const lo = xpForLevel(lvl);
  const hi = xpForLevel(lvl + 1);
  const next = nextLockedKey(p.open);
  const chk = checkUnlock(d.stats, p.open, targetMs(app));
  const ghosts = topGhostKeys(app, 3);
  const storyOk = storyLines(charSet(p.open), false).length >= 3;
  const bossUnit = availableBoss(app);
  const s = d.settings.session;
  const totalMin = Math.round((s.warmup + s.main + s.game + s.closing) / 60);

  const start = (mode: GameId | 'session') => app.go('play', { mode });

  const hero = h(
    'div',
    { class: 'hero' },
    h(
      'div',
      { style: 'flex:1' },
      h('h1', null, 'Bugünkü mikro seansın hazır'),
      h('p', { class: 'muted' }, `Yaklaşık ${totalMin + 1} dakika. Günde 2–3 kısa seans, tek uzun seanstan çok daha etkilidir: beyin araları uykuda ve dinlenirken pekiştirir.`),
      h('div', { class: 'phase-pills' }, ...[`Isınma ${Math.round(s.warmup / 60)} dk`, `Ana blok ${Math.round(s.main / 60)} dk`, `Oyun ${Math.round(s.game / 60)} dk`, `Kapanış ${Math.round(s.closing / 60)} dk`].map((t) => h('span', null, t))),
    ),
    h('button', { class: 'btn primary big', 'data-nav': '', 'data-autofocus': '', onclick: () => start('session') }, '▶ Seansı Başlat', h('kbd', null, 'Enter')),
  );

  const lessonsBtn = h(
    'button',
    { class: 'card lessons-entry', 'data-nav': '', onclick: () => app.go('lessons') },
    h('span', { class: 'hot' }, h('kbd', null, '9')),
    h('div', { class: 'ico' }, '📚'),
    h('div', null, h('div', { class: 'ttl' }, 'Bölümler'), h('div', { class: 'desc' }, 'Orta, üst, alt sıra ayrı ayrı; sol/sağ el; rakamlar, Shift, Caps Lock, Enter, noktalama, Ctrl kısayolları. Nereden başlayacağını sen seç.')),
  );

  const modes = h(
    'div',
    { class: 'modes' },
    ...MODES.map((m, i) => {
      const disabled = m.id === 'story' && !storyOk;
      const suggested = (m.id === 'hunt' && ghosts.length > 0 && (d.stats.keys[ghosts[0]]?.ghosts ?? 0) >= 3) || (m.id === 'boss' && bossUnit !== null && Object.keys(p.bossWins).length < 1 && p.open.length > 4);
      return h(
        'button',
        {
          class: `card${disabled ? ' disabled' : ''}${suggested ? ' suggested' : ''}`,
          'data-nav': '',
          title: disabled ? 'Daha fazla harf açılınca kullanılabilir' : '',
          onclick: () => (disabled ? app.toast('Bu mod için birkaç harf daha açılmalı.') : start(m.id)),
        },
        h('span', { class: 'hot' }, h('kbd', null, String(i + 1))),
        h('div', { class: 'ico' }, m.ico),
        h('div', { class: 'ttl' }, GAME_NAMES[m.id]),
        h('div', { class: 'desc' }, m.id === 'story' && !storyOk ? 'Birkaç harf daha açılınca' : m.desc),
      );
    }),
  );

  const progressPanel = h(
    'div',
    { class: 'panel' },
    h('div', { class: 'lvl' }, h('div', { class: 'badge-lvl' }, String(lvl)), h('div', { style: 'flex:1' }, h('div', null, `Seviye ${lvl}`, h('span', { class: 'muted' }, ` · ${p.xp - lo}/${hi - lo} XP`)), h('div', { class: 'bar' }, h('i', { style: `width:${((p.xp - lo) / (hi - lo)) * 100}%` })))),
    h('div', { class: 'row', style: 'margin-top:12px;justify-content:space-between' }, h('span', null, `🔥 Seri: ${p.streak.count} gün`), h('span', { class: 'muted' }, `En iyi: ${p.streak.best}`)),
  );

  const keyPanel = h(
    'div',
    { class: 'panel' },
    h('h3', null, 'Sıradaki tuş'),
    next
      ? h(
          'div',
          null,
          h('div', { class: 'row' }, h('span', { class: 'mono', style: 'font-size:34px;font-weight:700;color:var(--warn)' }, keyLabel(next)), h('div', { style: 'flex:1' }, h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(chk.progress * 100)}%;background:var(--warn)` })), h('div', { class: 'muted', style: 'font-size:13px;margin-top:4px' }, `Açık tuş doğruluğu ${fmtPct(chk.avgAccuracy)} (hedef %92) · hız ${fmtPct(chk.avgSpeed)} (hedef %70)`))),
        )
      : h('div', null, 'Tüm tuşlar açık! 🎉'),
    h('div', { class: 'muted', style: 'font-size:13px;margin-top:8px' }, `Açık: ${p.open.map(keyLabel).join(' ')}`),
  );

  const questPanel = h(
    'div',
    { class: 'panel' },
    h('h3', null, 'Günlük görevler'),
    ...quests.map((q) =>
      h(
        'div',
        { class: 'quest' + (q.done ? ' done' : '') },
        h('span', { class: 'chk' }, q.done ? '✓' : ''),
        h('span', { class: 'qt' }, q.title),
        h('span', { class: 'qp' }, q.kind === 'zenMs' ? `${Math.floor(q.progress / 60000)}/${q.target / 60000} dk` : `${q.progress}/${q.target}`),
      ),
    ),
  );

  const modeChip = h('span', { class: 'chip live' }, app.inputModeLabel());
  const offMode = app.onModeChange(() => (modeChip.textContent = app.inputModeLabel()));

  const nav = h(
    'div',
    { class: 'footer-nav' },
    h('button', { class: 'btn', 'data-nav': '', onclick: () => app.go('stats') }, '📊 İstatistikler'),
    h('button', { class: 'btn', 'data-nav': '', onclick: () => app.go('roadmap') }, '🗺️ Yol haritası'),
    h('button', { class: 'btn', 'data-nav': '', onclick: () => app.go('badges') }, '🏅 Rozetler'),
    h('button', { class: 'btn', 'data-nav': '', onclick: () => app.go('settings') }, '⚙️ Ayarlar'),
    h('button', { class: 'btn', 'data-nav': '', onclick: () => app.go('guide') }, '🪟 Windows’a F klavye ekle'),
    h('button', { class: 'btn ghost', 'data-nav': '', onclick: () => app.go('posture') }, '🧘 Doğru oturuş'),
  );

  const el = h(
    'div',
    { class: 'page' },
    h('div', { class: 'topbar' }, h('div', { class: 'brand' }, h('b', null, 'F'), ' klavye'), h('span', { class: 'muted' }, 'on parmak, yorulmadan'), h('div', { class: 'grow' }), modeChip),
    h('div', { class: 'home' }, h('div', null, hero, lessonsBtn, modes, nav), h('div', { class: 'side' }, progressPanel, keyPanel, questPanel)),
    h('p', { class: 'faint', style: 'margin-top:18px;font-size:13px' }, 'Klavye ile gez: ok tuşları, Enter seç, 1–8 mod kısayolları, 9 Bölümler.'),
  );

  return {
    el,
    menu: true,
    onKey(raw) {
      if (raw.code === 'Digit9' && !raw.ctrlKey && !raw.altKey) {
        app.go('lessons');
        return true;
      }
      const m = /^Digit([1-8])$/.exec(raw.code);
      if (m && !raw.ctrlKey && !raw.altKey) {
        const mode = MODES[Number(m[1]) - 1];
        if (mode.id === 'story' && !storyOk) return true;
        start(mode.id);
        return true;
      }
      return false;
    },
    destroy: offMode,
  };
}
