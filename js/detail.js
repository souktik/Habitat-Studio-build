// "Detail: high / light", for every 3D picture. High: models with seams, bolts and textures, soft corners in the light. Light: the simple models without textures, for a slow computer or connection.
const KEY = 'lasar-detail', heard = new Set();

// A phone or a computer with little memory starts with light.
function usual() {
  const small = window.matchMedia && window.matchMedia('(pointer: coarse) and (max-width: 860px)').matches;
  return small || (navigator.deviceMemory || 8) < 4 ? 'light' : 'high';
}
function saved() { try { return localStorage.getItem(KEY); } catch { return null; } }

let level = ['high', 'light'].includes(saved()) ? saved() : usual();

export const isHigh = () => level === 'high';
export function setDetail(next) {
  level = next;
  try { localStorage.setItem(KEY, next); } catch { /* it then lasts until a reload */ }
  heard.forEach((listener) => listener());
}
// Calls listener after every change. Returns a function that stops it.
export function onDetail(listener) { heard.add(listener); return () => heard.delete(listener); }
