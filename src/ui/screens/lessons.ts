/** Bölümler: satır satır, el el veya harf dışı tuşlar — nereden başlayacağını sen seç */
import type { App, Screen } from '../../app';
import { h, fmtPct } from '../dom';
import { LESSONS } from '../../games/lessons';
import { keyMastery } from '../../games/hints';
import { NO_STATS, statKeysOf } from '../../layout/special';
import { KeyboardView } from '../keyboard';
import { charSet, extrasOpen, shiftOpen } from '../../engine/progression';

function lessonMastery(app: App, keys: string[]): { m: number; seen: number } {
  const ks = keys.filter((k) => !NO_STATS.has(k));
  let sum = 0;
  let seen = 0;
  for (const k of ks) {
    if (statKeysOf(k).some((s) => (app.data.stats.keys[s]?.n ?? 0) > 0)) seen++;
    sum += keyMastery(app, k);
  }
  return { m: ks.length ? sum / ks.length : 0, seen: ks.length ? seen / ks.length : 0 };
}

export function lessonsScreen(app: App): Screen {
  const preview = new KeyboardView(app.data.settings.keyboardType, { compact: true, showNumbers: true });
  preview.setHint(0);
  const pvTitle = h('div', { style: 'font-weight:650' });
  const pvDesc = h('div', { class: 'muted', style: 'font-size:13.5px;margin-bottom:10px' });
  const show = (id: string) => {
    const l = LESSONS.find((x) => x.id === id)!;
    preview.setOpen(charSet(l.keys), shiftOpen(l.keys), extrasOpen(l.keys));
    pvTitle.textContent = l.name;
    pvDesc.textContent = l.desc;
  };
  const start = (id: string) => app.go('play', { mode: 'practice', lessonId: id });

  const groups = [...new Set(LESSONS.map((l) => l.group))];
  const sections = groups.map((g) =>
    h(
      'div',
      { class: 'lesson-group' },
      h('h2', null, g),
      h(
        'div',
        { class: 'lessons' },
        ...LESSONS.filter((l) => l.group === g).map((l) => {
          const { m, seen } = lessonMastery(app, l.keys);
          const btn = h(
            'button',
            {
              class: 'card lesson',
              'data-nav': '',
              'data-lesson': l.id,
              onclick: () => start(l.id),
              onfocus: () => show(l.id),
              onmouseenter: () => show(l.id),
            },
            h('div', { class: 'ttl' }, l.name),
            h('div', { class: 'keys mono' }, l.show),
            h('div', { class: 'desc' }, l.desc),
            h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(m * 100)}%` })),
            h('div', { class: 'faint', style: 'font-size:12px;margin-top:4px' }, seen > 0 ? `Ustalık ${fmtPct(m)}` : 'Henüz çalışılmadı'),
          );
          return btn;
        }),
      ),
    ),
  );

  const el = h(
    'div',
    { class: 'page' },
    h(
      'div',
      { class: 'topbar' },
      h('button', { class: 'btn', 'data-nav': '', onclick: () => app.go('home') }, '← Geri (Esc)'),
      h('h1', { style: 'margin:0' }, 'Bölümler'),
      h('span', { class: 'muted' }, 'Nereden başlayacağını sen seç. Her tur 2 dakika; Esc ile istediğin an bitir.'),
    ),
    h(
      'div',
      { class: 'lessons-layout' },
      h('div', null, ...sections),
      h(
        'div',
        { class: 'side' },
        h('div', { class: 'panel lesson-preview' }, pvTitle, pvDesc, preview.el),
        h(
          'div',
          { class: 'panel', style: 'margin-top:14px;font-size:13.5px' },
          h('h3', null, 'Nasıl çalışır?'),
          h('p', { class: 'muted' }, 'Bölümler, ana seanstaki tuş açılma sırasından bağımsızdır: henüz açılmamış tuşları da burada çalışabilirsin. Sonuçlar istatistiklerine eklenir.'),
          h('p', { class: 'muted' }, 'Her bölümde yalnızca o bölümün tuşları kullanılır; zayıf olduğun tuşlar biraz daha sık gelir.'),
        ),
      ),
    ),
  );
  show(LESSONS[0].id);
  return { el, menu: true, back: () => app.go('home') };
}
