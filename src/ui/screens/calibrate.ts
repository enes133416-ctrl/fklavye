/**
 * Kalibrasyon: fiziksel tuş eşlemesini doğrular, ISO/ANSI farkını ve
 * işletim sistemi düzenini algılar.
 */
import type { App, Screen } from '../../app';
import { KeyboardView } from '../keyboard';
import { h } from '../dom';
import { KEY_BY_CODE } from '../../layout/fLayout';

interface Step {
  q: string;
  hint: string;
  expect: string;
  alt?: string;
}

const STEPS: Step[] = [
  { q: 'Sol Shift’in hemen sağındaki tuşa bas.', hint: 'Q klavyede genelde “<” işareti vardır.', expect: 'IntlBackslash', alt: 'KeyZ' },
  { q: 'Ana sırada, Enter’ın hemen solundaki tuşa bas.', hint: 'Türkçe Q klavyede genelde “,” veya “;” yazar.', expect: 'Backslash', alt: 'Quote' },
  { q: 'Sol işaret parmağının kabartmalı tuşuna bas.', hint: 'Q klavyede “F” yazan tuş. F klavyede bu tuş “A” olur.', expect: 'KeyF' },
  { q: 'Sağ işaret parmağının kabartmalı tuşuna bas.', hint: 'Q klavyede “J” yazan tuş. F klavyede bu tuş “K” olur.', expect: 'KeyJ' },
];

export function calibrateScreen(app: App): Screen {
  const s = app.data.settings;
  let i = -1;
  let iso = true;
  const notes: string[] = [];
  const kb = new KeyboardView('iso', { compact: true });
  kb.setHint(1);
  const q = h('div', { class: 'step-q' });
  const hint = h('p', { class: 'muted' });
  const status = h('p', { style: 'min-height:24px' });
  const typed = h('div', { class: 'mono', style: 'font-size:26px;min-height:36px;letter-spacing:2px' });
  const modeChip = h('span', { class: 'chip live' }, app.inputModeLabel());
  const off = app.onModeChange(() => (modeChip.textContent = app.inputModeLabel()));
  const body = h('div', { class: 'calib' });
  const el = h('div', { class: 'center-page' }, body);

  function render(): void {
    body.textContent = '';
    if (i === -1) {
      body.append(
        h('h1', null, 'Merhaba! Klavyeni tanıyalım 👋'),
        h('p', { class: 'muted' }, 'Windows’un düzenini değiştirmen gerekmiyor. Uygulama tuşların fiziksel yerini kullanır (“Sanal F”). Birkaç tuşa basarak eşlemeyi doğrulayalım.'),
        h('p', null, h('kbd', null, 'Enter'), ' ile başla · ', h('kbd', null, 'Esc'), ' atla'),
      );
      return;
    }
    if (i < STEPS.length) {
      const st = STEPS[i];
      q.textContent = `${i + 1}/${STEPS.length} — ${st.q}`;
      hint.textContent = st.hint + ' Bu tuş klavyende yoksa Esc.';
      body.append(q, hint, kb.el, status);
      kb.el.querySelectorAll('.target').forEach((e) => e.classList.remove('target'));
      kb.keyEl(st.expect)?.classList.add('target');
      return;
    }
    if (i === STEPS.length) {
      body.append(
        h('h2', null, 'Son olarak birkaç harf yaz'),
        h('p', { class: 'muted' }, 'Klavyende ne yazıyorsa öyle yaz (ör. adını). Windows düzenini algılayacağız.'),
        typed,
        modeChip,
        h('p', { class: 'muted', style: 'margin-top:14px' }, h('kbd', null, 'Enter'), ' bitir'),
      );
      return;
    }
    body.append(
      h('h1', null, 'Hazırsın! ✅'),
      h('p', null, iso ? 'Klavyen ISO (Türkçe) düzende; tüm F tuşları yerinde.' : 'Klavyen ANSI düzende görünüyor: “<” tuşu yok. Bu tuş derslerde kullanılmaz; “X” ise Enter’ın üstündeki tuştadır.'),
      ...notes.map((n) => h('p', { class: 'muted' }, n)),
      h('p', null, 'Mod: ', modeChip),
      h('p', { class: 'muted' }, 'Windows’u F klavyeye geçirirsen uygulama bunu otomatik algılar ve “Gerçek F” moduna geçer.'),
      h('p', null, h('kbd', null, 'Enter'), ' devam'),
    );
  }

  function finish(): void {
    s.calibrated = true;
    s.keyboardType = iso ? 'iso' : 'ansi';
    app.store.saveNow();
    app.go(s.postureSeen ? 'home' : 'posture');
  }

  render();
  return {
    el,
    onKey(raw) {
      if (i === -1) {
        if (raw.code === 'Enter' || raw.code === 'NumpadEnter') {
          i = 0;
          render();
        } else if (raw.code === 'Escape') finish();
        return true;
      }
      if (i < STEPS.length) {
        const st = STEPS[i];
        if (raw.code === 'Escape') {
          if (i === 0) {
            iso = false;
            notes.push('“<” tuşu atlandı (klavyende yok).');
          }
          i++;
          render();
          return true;
        }
        if (raw.code === st.expect) {
          kb.press(raw.code, true);
          app.sound.word();
          i++;
          setTimeout(render, 180);
        } else if (st.alt && raw.code === st.alt) {
          // ANSI klavye: fazladan tuş yok
          iso = false;
          if (i === 0) notes.push('Sol Shift’in yanında ek tuş yok: ANSI düzen.');
          else notes.push('Enter’ın solundaki tuş tırnak tuşu: ANSI düzen.');
          i++;
          render();
        } else if (raw.code.startsWith('Shift') || raw.code.startsWith('Control') || raw.code.startsWith('Alt')) {
          return false;
        } else {
          kb.press(raw.code, false);
          const def = KEY_BY_CODE.get(raw.code);
          status.textContent = `Bu “${raw.key}” tuşuydu${def ? ` (F’de ${def.base.toLocaleUpperCase('tr-TR')})` : ''}. Yanıp sönen tuşa bas — yoksa Esc.`;
        }
        return true;
      }
      if (i === STEPS.length) {
        if (raw.code === 'Enter' || raw.code === 'NumpadEnter' || raw.code === 'Escape') {
          i++;
          render();
        } else if (raw.key.length === 1) {
          typed.textContent = (typed.textContent + raw.key).slice(-24);
        } else if (raw.code === 'Backspace') typed.textContent = (typed.textContent ?? '').slice(0, -1);
        return true;
      }
      if (raw.code === 'Enter' || raw.code === 'NumpadEnter' || raw.code === 'Escape') finish();
      return true;
    },
    destroy: off,
  };
}
