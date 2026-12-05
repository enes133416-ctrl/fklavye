import type { App, Screen } from '../../app';
import { h } from '../dom';
import { KeyboardView } from '../keyboard';
import { HandsView } from '../hands';

export function postureScreen(app: App): Screen {
  const kb = new KeyboardView(app.data.settings.keyboardType, { compact: true, showNumbers: false });
  kb.setHint(0);
  const hands = new HandsView();
  hands.highlight('LI', 'RI');
  const go = () => {
    app.data.settings.postureSeen = true;
    app.store.saveNow();
    app.go('home');
  };
  const el = h(
    'div',
    { class: 'center-page' },
    h(
      'div',
      { class: 'calib' },
      h('h1', null, 'Doğru oturuş ve el pozisyonu'),
      h(
        'div',
        { class: 'posture' },
        h('div', { class: 'panel' }, h('div', { class: 'ico' }, '🪑'), h('h3', null, 'Oturuş'), h('p', null, 'Sırtın dik, ayakların yerde. Dirseklerin yaklaşık 90°. Ekran göz hizasında ya da biraz altında.')),
        h('div', { class: 'panel' }, h('div', { class: 'ico' }, '✋'), h('h3', null, 'Ana sıra'), h('p', null, 'Sol el: U İ E A — sağ el: K M L Y. İşaret parmakların A ve K’daki kabartmayı hisseder. Başparmak boşlukta.')),
        h('div', { class: 'panel' }, h('div', { class: 'ico' }, '🎵'), h('h3', null, 'Ritim ve mola'), h('p', null, 'Önce doğruluk, sonra hız. Sabit bir ritimle yaz. Bileklerini masaya bastırma; yorulunca kısa mola ver.')),
      ),
      h('div', { class: 'kb-wrap' }, kb.el, hands.el),
      h('p', { class: 'muted', style: 'margin-top:14px' }, 'Her tuşun rengi, ona basacak parmağın rengidir.'),
      h('button', { class: 'btn primary', 'data-nav': '', 'data-autofocus': '', onclick: go }, 'Anladım, başlayalım (Enter)'),
    ),
  );
  return { el, menu: true, back: go };
}
