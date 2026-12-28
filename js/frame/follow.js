// The invitation to follow LASAR LAB: the four links, and the small box that shows them once per visit, after a file has been saved. It never takes the focus and never blocks anything.
import { h } from '../dom.js';
import { icon } from '../icon.js';

const LINKS = [['Instagram', 'https://www.instagram.com/lasar_lab'], ['LinkedIn', 'https://www.linkedin.com/company/lasarlab'], ['YouTube', 'https://www.youtube.com/@lasarlab'], ['WhatsApp', 'https://whatsapp.com/channel/0029VbCaD2N59PwOxehbVv3c']];
const KEY = 'follow-invite'; // kept for one visit (sessionStorage), so a reload does not ask again
let done = false, box = null;

function seen() {
  try { return done || sessionStorage.getItem(KEY) !== null; } catch { return done; }
}

function remember() {
  done = true;
  try { sessionStorage.setItem(KEY, 'seen'); } catch { /* blocked: then it is kept until a reload */ }
}

function onKey(event) { if (event.key === 'Escape') closeInvite(); }

export function closeInvite() {
  if (!box) return;
  box.remove();
  box = null;
  document.removeEventListener('keydown', onKey);
}

// Someone who has opened one of the links is not asked again.
export const followLinks = (look) => LINKS.map(([name, url]) => h('a', { class: look, href: url, target: '_blank', rel: 'noopener noreferrer', onClick: () => { remember(); closeInvite(); } }, name));

export function invite() {
  if (seen()) return;
  remember();
  box = h('aside', { class: 'invite', 'aria-label': 'Follow LASAR LAB' }, h('p', { role: 'status' }, 'File saved. Follow LASAR LAB for more:'), h('div', { class: 'links' }, followLinks()),
    h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Close', onClick: closeInvite }, icon('x')));
  document.body.append(box);
  document.addEventListener('keydown', onKey);
}
