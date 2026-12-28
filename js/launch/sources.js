// Where the figures of a mission come from, as [kind, source id]. For the Launch screen and the mission PDF.
import * as E from '../../core/engine.js';

const KIND = { P: 'published', M: 'maker claim', E: 'estimate' };
// The engine names a source only for the cargo figures, so the others are shown as estimates (as elsewhere in the app).
export const ROUNDED = { title: 'Rounded figures from version 2 of this tool', says: 'No source was kept for these rocket and spacecraft figures. Check them before using them in a design.', url: '' };

// key: an id in E.VEHICLES. The most cargo it can land at this site.
export function cargoSource(key, site) {
  const v = E.VEHICLES[key];
  if (site === 'mars' && key === 'starship') return ['maker claim', 'shdesign'];
  return v.src === 'est' || !v.src ? ['estimate', v.src || ROUNDED] : [KIND[v.tag], v.src];
}

// Where the limits behind a check come from.
export const CHECK_SOURCES = { 'Modules fit their cargo bays': ['estimate', 'est'], 'Refuelled before leaving Earth orbit': ['estimate', 'est'], 'Partners can legally work together': ['published', 'wolf'], 'Vehicles that can reach Mars': ['maker claim', 'shdesign'] };
