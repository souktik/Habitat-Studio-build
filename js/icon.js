// The one icon set: Lucide, drawn in the colour of the text around it. Add icons with tools/icons.mjs.
import { ICONS } from '../vendor/lucide/lucide.js';
import { s } from './dom.js';

// Decoration only: the button or row that holds it carries the name.
export const icon = (name, size = 16) => s('svg', { class: 'icon', viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': 'true' }, ICONS[name].map(([tag, attrs]) => s(tag, attrs)));
