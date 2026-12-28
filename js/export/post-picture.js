// The picture to post: the base in 3D, with its name, how the mission ends and its key numbers. Layout from v2's makePicture.
import * as E from '../../core/engine.js';
import { NAME, SIGNED } from '../brand.js';

const W = 1200, H = 800, SCALE = 1.6, TOP = 124, BOTTOM = 176, EDGE = 36, BODY = 'Raleway, sans-serif';
const WIDE = [270, 100, 170, 194, 184, 210]; // one column for each of the numbers

// How many kinds of event are switched off. A result without them has to say so.
export const eventsOff = ({ off }, { events }) => new Set(events.filter((e) => off[e.id]).map((e) => e.id)).size;
export const withoutEvents = (count) => `with ${count} event${count === 1 ? '' : 's'} switched off`;

export const numbers = ({ c, result }) => [
  ['Place', E.SITES[c.site].name], ['Crew', String(c.crew)], ['Stay', `${c.days} days`],
  ['Mass to land', E.format.tonnes(E.mass(c).total)], ['Power made', `${E.format.number(Math.round(result.plan.supply))} kW`], [`Dose in ${c.days} days`, `${E.format.number(result.dose)} mSv`]
];

// Writes one line, smaller if it would be wider than `room`.
export function write(ctx, text, x, y, { size, weight = 600, font = BODY, color = '#F6F6F6', room = W - EDGE * 2, align = 'left' }) {
  const set = (px) => { ctx.font = `${weight} ${px}px ${font}`; };
  set(size);
  const wide = ctx.measureText(text).width;
  if (wide > room) set(size * room / wide);
  Object.assign(ctx, { fillStyle: color, textAlign: align });
  ctx.fillText(text, x, y);
}

function shade(ctx, from, to) {
  const fade = ctx.createLinearGradient(0, from, 0, to);
  fade.addColorStop(0, 'rgba(5,8,15,.92)');
  fade.addColorStop(0.6, 'rgba(5,8,15,.78)');
  fade.addColorStop(1, 'rgba(5,8,15,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, Math.min(from, to), W, Math.abs(to - from));
}

// viewer: the 3D viewer that shows this base. Resolves to a PNG blob of 1920 × 1280.
export async function postPicture(app, viewer) {
  const { c } = app, result = app.result(), { fail } = result, off = eventsOff(c, result);
  const words = ['400 26px Michroma', '600 18px Raleway', '700 34px Raleway'];
  const [base] = await Promise.all([
    viewer.picture({ width: W, height: H, keepOut: [{ x: 0, y: 0, w: W, h: TOP }, { x: 0, y: H - BOTTOM, w: W, h: BOTTOM }] }).then((blob) => createImageBitmap(blob)),
    ...words.map((font) => document.fonts.load(font)) // a canvas does not wait for fonts
  ]);
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  Object.assign(canvas, { width: W * SCALE, height: H * SCALE });
  ctx.scale(SCALE, SCALE);
  ctx.drawImage(base, 0, 0, W, H);
  base.close();
  shade(ctx, 0, TOP + 40);
  shade(ctx, H, H - BOTTOM - 50);

  write(ctx, NAME, EDGE, 50, { size: 19, weight: 400, font: 'Michroma, sans-serif', room: 660 });
  write(ctx, app.name || 'My habitat', EDGE, 100, { size: 34, weight: 700, room: 700 });
  write(ctx, fail ? (fail.day ? `✗ Crew lost on day ${fail.day}` : '✗ Cannot launch yet') : `✓ Survived all ${c.days} days`, W - EDGE, 52, { size: 24, weight: 700, color: fail ? '#FFB86B' : '#A9D18E', align: 'right', room: 440 });
  if (off) write(ctx, withoutEvents(off), W - EDGE, 82, { size: 18, color: '#FFB86B', align: 'right', room: 440 });

  let x = EDGE;
  numbers({ c, result }).forEach(([name, value], i) => {
    write(ctx, name, x, H - 128, { size: 17, color: '#C9D3D6', room: WIDE[i] - 20 });
    write(ctx, value, x, H - 94, { size: 28, weight: 700, room: WIDE[i] - 20 });
    x += WIDE[i];
  });
  if (app.note) write(ctx, app.note, EDGE, H - 54, { size: 20 });
  write(ctx, `${SIGNED}. Concept study: numbers are calculated, some inputs are estimates.`, EDGE, H - 22, { size: 15, color: '#C9D3D6' });
  return new Promise((done, stop) => { canvas.toBlob((blob) => (blob ? done(blob) : stop(new Error('The picture could not be made'))), 'image/png'); });
}
