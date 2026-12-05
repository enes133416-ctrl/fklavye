import type { App, Screen } from '../../app';
import { h } from '../dom';

export function guideScreen(app: App): Screen {
  const el = h('div', { class: 'page' }, h('h1', null, 'guide'), h('button', { class: 'btn', 'data-nav': '', onclick: () => app.go('home') }, 'Geri'));
  return { el, menu: true, back: () => app.go('home') };
}
