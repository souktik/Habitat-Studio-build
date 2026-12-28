// What the view shows while the base has no modules: two ways to begin.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { button } from '../frame/controls.js';
import { addModule } from './chosen.js';

export const emptyBase = (app) => h('div', { class: 'glass empty' }, h('h2', null, 'Place your first module'),
  h('p', { class: 'muted' }, 'A module is a pressurised hull to live and work in. Or open a complete base and change it.'),
  h('div', { class: 'btns' }, button('Add a rigid module', () => addModule(app, 'rigid'), { main: true, sign: 'plus' }),
    button('Open a sample base', () => app.update((c) => { c.design = E.presets(c.site, c.crew, c.days).good; }))));
