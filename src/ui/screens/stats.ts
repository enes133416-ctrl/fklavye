/** İstatistikler: ısı haritası, parmaklar, DBK/doğruluk eğilimi, Q hayaleti söndürme, zayıf bigramlar */
import type { App, Screen } from '../../app';
import { h, fmtPct, fmtNum, keyLabel } from '../dom';
import { KeyboardView } from '../keyboard';
import { barChart, lineChart, seqColor, type Pt } from '../charts';
import { FINGERS, FINGER_NAMES, KEY_BY_CHAR } from '../../layout/fLayout';
import { median, percentile } from '../../engine/stats';
import { weakness } from '../../engine/mastery';
import { targetMs } from '../../games/hints';
import { GAME_NAMES } from '../../stats/profile';

const FINGER_SHORT: Record<string, string> = { LP: 'Sol serçe', LR: 'Sol yüzük', LM: 'Sol orta', LI: 'Sol işaret', RI: 'Sağ işaret', RM: 'Sağ orta', RR: 'Sağ yüzük', RP: 'Sağ serçe' };

export function statsScreen(app: App): Screen {
  const d = app.data;
  const t = targetMs(app);
  const rounds = d.history.rounds;
  const days = Object.entries(d.history.days).sort((a, b) => a[0].localeCompare(b[0]));
  const last7 = days.slice(-7);
  const k7 = last7.reduce((a, [, v]) => a + v.keys, 0);
  const c7 = last7.reduce((a, [, v]) => a + v.correct, 0);
  const g7 = last7.reduce((a, [, v]) => a + v.ghosts, 0);
  const recent = rounds.slice(-10).filter((r) => r.mode !== 'rhythm');
  const wpm10 = recent.length ? recent.reduce((a, r) => a + r.wpm * r.durationMs, 0) / Math.max(1, recent.reduce((a, r) => a + r.durationMs, 0)) : NaN;
  const totalMin = days.reduce((a, [, v]) => a + v.ms, 0) / 60000;

  const kpi = (v: string, k: string) => h('div', { class: 'kpi' }, h('div', { class: 'v' }, v), h('div', { class: 'k' }, k));
  const kpis = h(
    'div',
    { class: 'kpis' },
    kpi(String(d.stats.totals.keystrokes), 'Toplam vuruş'),
    kpi(k7 ? fmtPct(c7 / k7, 1) : '–', 'Doğruluk (son 7 gün)'),
    kpi(fmtNum(wpm10), 'DBK (son 10 tur)'),
    kpi(k7 ? fmtPct(g7 / k7, 1) : '–', 'Q hayaleti oranı (7 gün)'),
    kpi(`${Math.round(totalMin)} dk`, 'Toplam pratik'),
  );

  // --- Isı haritası ---
  const kb = new KeyboardView(d.settings.keyboardType, { compact: true, showNumbers: false });
  kb.setHint(0);
  kb.el.classList.add('heat-map');
  let heatMode: 'err' | 'slow' = 'err';
  const heatNote = h('div', { class: 'muted', style: 'font-size:13px' });
  const paintHeat = () => {
    const m = new Map<string, { color: string; fg: string; title: string; text: string }>();
    const keys = Object.entries(d.stats.keys).filter(([, v]) => v.n >= 5);
    const slowVals = keys.map(([, v]) => median(v.rts)).filter(isFinite);
    const sMin = Math.min(...slowVals, 9999);
    const sMax = Math.max(...slowVals, 0);
    for (const [k, v] of keys) {
      const code = KEY_BY_CHAR.get(k)?.key.code;
      if (!code) continue;
      const med = median(v.rts);
      const err = 1 - v.acc;
      const tval = heatMode === 'err' ? Math.min(1, err / 0.2) : isFinite(med) && sMax > sMin ? (med - sMin) / (sMax - sMin) : 0;
      const c = seqColor(tval);
      m.set(code, {
        color: c.bg,
        fg: c.fg,
        title: `${keyLabel(k)} — doğruluk ${fmtPct(v.acc)} · medyan ${fmtNum(med)} ms · p90 ${fmtNum(percentile(v.rts, 0.9))} ms · ${v.n} deneme · 👻 ${v.ghosts}`,
        text: heatMode === 'err' ? fmtPct(v.acc) : isFinite(med) ? String(Math.round(med)) : '',
      });
    }
    kb.setHeat(m);
    heatNote.textContent = heatMode === 'err' ? 'Koyu = daha çok hata. Tuş üzerindeki sayı doğruluk.' : 'Koyu = daha yavaş. Tuş üzerindeki sayı medyan tepki süresi (ms).';
  };
  const segBtns = (['err', 'slow'] as const).map((mode) =>
    h('button', { class: mode === heatMode ? 'on' : '', 'data-nav': '', onclick: (e: Event) => { heatMode = mode; segBtns.forEach((b) => b.classList.remove('on')); (e.currentTarget as HTMLElement).classList.add('on'); paintHeat(); } }, mode === 'err' ? 'Doğruluk' : 'Hız'),
  );
  paintHeat();
  const heat = h(
    'div',
    { class: 'panel wide' },
    h('div', { class: 'row' }, h('h2', { style: 'margin:0' }, 'Tuş ısı haritası'), h('div', { class: 'spacer' }), h('div', { class: 'heat-legend' }, 'az', h('div', { class: 'ramp' }), 'çok'), h('div', { class: 'seg' }, ...segBtns)),
    h('div', { class: 'row', style: 'justify-content:center;margin:14px 0 6px' }, kb.el),
    heatNote,
  );

  // --- Parmaklar ---
  const fAcc = FINGERS.map((f) => {
    const it = d.stats.fingers[f];
    return { label: FINGER_SHORT[f], value: it && it.n ? it.acc * 100 : 0, text: it && it.n ? fmtPct(it.acc) : '–', tip: it ? `${FINGER_NAMES[f]}: doğruluk ${fmtPct(it.acc)}, ${it.n} vuruş` : '' };
  });
  const fSpd = FINGERS.map((f) => {
    const it = d.stats.fingers[f];
    const med = it ? median(it.rts) : NaN;
    const wpm = isFinite(med) ? 12000 / med : 0;
    return { label: FINGER_SHORT[f], value: wpm, text: isFinite(med) ? `${Math.round(wpm)} DBK` : '–', tip: isFinite(med) ? `medyan ${Math.round(med)} ms ≈ ${Math.round(wpm)} DBK` : '' };
  });
  const fingers = h(
    'div',
    { class: 'panel' },
    h('h2', null, 'Parmaklar'),
    h('h3', { class: 'muted' }, 'Doğruluk'),
    barChart(fAcc, { color: 'var(--series-3)', max: 100, name: 'Parmak doğruluğu' }),
    h('h3', { class: 'muted', style: 'margin-top:14px' }, 'Hız (medyan tepki süresinden)'),
    barChart(fSpd, { color: 'var(--series-1)', name: 'Parmak hızı' }),
  );

  // --- Eğilimler ---
  const useDays = days.length >= 3;
  let wpmPts: Pt[];
  let accPts: Pt[];
  let ghostPts: Pt[];
  if (useDays) {
    const byDay = new Map<string, { w: number; ms: number }>();
    for (const r of rounds) {
      if (r.mode === 'rhythm') continue;
      const day = new Date(r.t).toISOString().slice(0, 10);
      const e = byDay.get(day) ?? { w: 0, ms: 0 };
      e.w += r.wpm * r.durationMs;
      e.ms += r.durationMs;
      byDay.set(day, e);
    }
    const lbl = (s: string) => s.slice(8, 10) + '.' + s.slice(5, 7);
    wpmPts = [...byDay.entries()].sort().slice(-30).map(([k, v]) => ({ label: lbl(k), y: v.ms ? v.w / v.ms : 0 }));
    accPts = days.slice(-30).map(([k, v]) => ({ label: lbl(k), y: v.keys ? (v.correct / v.keys) * 100 : 0 }));
    ghostPts = days.slice(-30).map(([k, v]) => ({ label: lbl(k), y: v.keys ? (v.ghosts / v.keys) * 100 : 0 }));
  } else {
    const rs = rounds.slice(-30);
    const start = rounds.length - rs.length;
    wpmPts = rs.filter((r) => r.mode !== 'rhythm').map((r, i) => ({ label: `Tur ${start + i + 1}`, y: r.wpm }));
    accPts = rs.map((r, i) => ({ label: `Tur ${start + i + 1}`, y: r.acc * 100 }));
    ghostPts = rs.map((r, i) => ({ label: `Tur ${start + i + 1}`, y: r.chars ? (r.ghosts / r.chars) * 100 : 0 }));
  }
  const unit = useDays ? 'gün bazında' : 'son turlar';
  const trend = h(
    'div',
    { class: 'panel' },
    h('h2', null, 'Gelişim'),
    h('h3', { class: 'muted' }, `DBK (${unit})`),
    lineChart(wpmPts, { color: 'var(--series-1)', name: 'DBK', yFmt: (v) => v.toFixed(0) }),
    h('h3', { class: 'muted', style: 'margin-top:14px' }, `Doğruluk (${unit})`),
    lineChart(accPts, { color: 'var(--series-3)', name: 'Doğruluk', yFmt: (v) => '%' + v.toFixed(0), yMin: Math.max(0, Math.min(...accPts.map((p) => p.y), 100) - 2), yMax: 100 }),
  );
  const ghost = h(
    'div',
    { class: 'panel' },
    h('h2', null, 'Q alışkanlığı söndürme 👻'),
    h('p', { class: 'muted' }, 'Yanlış basışların ne kadarı eski Q yerine gidiyor? Bu çizgi zamanla sıfıra inmeli.'),
    lineChart(ghostPts, { color: 'var(--series-2)', name: 'Q hayaleti oranı', yFmt: (v) => '%' + v.toFixed(1) }),
    ghostTable(app),
  );

  // --- En zayıf bigramlar ---
  const bigs = Object.entries(d.stats.bigrams)
    .filter(([, v]) => v.n >= 5)
    .map(([k, v]) => ({ k, v, w: weakness(v, t) }))
    .sort((a, b) => b.w - a.w)
    .slice(0, 10);
  const bigramPanel = h(
    'div',
    { class: 'panel' },
    h('h2', null, 'En zayıf 10 ikili (bigram)'),
    bigs.length
      ? h(
          'table',
          { class: 'tbl' },
          h('tr', null, h('th', null, 'İkili'), h('th', null, 'Doğruluk'), h('th', null, 'Medyan'), h('th', null, 'Deneme'), h('th', null, 'Zayıflık')),
          ...bigs.map((b) =>
            h(
              'tr',
              null,
              h('td', { class: 'mono' }, b.k),
              h('td', null, fmtPct(b.v.acc)),
              h('td', null, isFinite(median(b.v.rts)) ? `${Math.round(median(b.v.rts))} ms` : '–'),
              h('td', null, String(b.v.n)),
              h('td', { style: 'width:30%' }, h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(b.w * 100)}%;background:var(--series-2)` }))),
            ),
          ),
        )
      : h('div', { class: 'viz-empty' }, 'Birkaç tur sonra burada en çok zorlandığın harf ikilileri görünecek.'),
    h('p', { class: 'muted', style: 'font-size:13px;margin-top:8px' }, 'Metin üretici bu ikilileri otomatik olarak biraz daha sık getirir — ama metnin en az %60’ı rahat kelimelerden oluşur.'),
  );

  const modeCounts = new Map<string, number>();
  for (const r of rounds) modeCounts.set(r.mode, (modeCounts.get(r.mode) ?? 0) + 1);
  const modesLine = h('p', { class: 'muted', style: 'font-size:13px' }, 'Oynanan turlar: ', [...modeCounts.entries()].map(([m, n]) => `${GAME_NAMES[m as keyof typeof GAME_NAMES] ?? m} ${n}`).join(' · ') || '–');

  const el = h(
    'div',
    { class: 'page' },
    h('div', { class: 'topbar' }, h('button', { class: 'btn', 'data-nav': '', 'data-autofocus': '', onclick: () => app.go('home') }, '← Geri (Esc)'), h('h1', { style: 'margin:0' }, 'İstatistikler')),
    kpis,
    h('div', { class: 'stats-grid', style: 'margin-top:18px' }, heat, trend, ghost, fingers, bigramPanel),
    modesLine,
  );
  return { el, menu: true, back: () => app.go('home') };
}

function ghostTable(app: App): HTMLElement {
  const top = Object.entries(app.data.stats.keys)
    .filter(([, v]) => v.ghosts > 0)
    .sort((a, b) => b[1].ghosts - a[1].ghosts)
    .slice(0, 6);
  if (!top.length) return h('p', { class: 'muted', style: 'font-size:13px' }, 'Henüz Q hayaleti yok. 🎉');
  return h('p', { style: 'font-size:14px;margin-top:8px' }, 'En çok hayalet: ', ...top.map(([k, v]) => h('span', { class: 'chip', style: 'margin-right:6px' }, `${keyLabel(k)} · ${v.ghosts}`)));
}
