// Hands a finished file to the person as a download.
import { h } from '../dom.js';

// 'My base' and ' schedule.csv' → 'My base schedule.csv'. From v2.
export const fileName = (app, end) => ((app.name || 'habitat').replace(/[^A-Za-z0-9 _-]/g, '').trim() || 'habitat') + end;

export function download(name, type, data) {
  const url = URL.createObjectURL(new Blob([data], { type })), link = h('a', { href: url, download: name, hidden: true });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000); // some browsers read the file a little later
}
