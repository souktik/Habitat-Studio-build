// The words of the build film, drawn over each 3D picture. One title at a time: it is gone before the next one comes.
import * as E from '../../core/engine.js';
import { NAME, SIGNED } from '../brand.js';
import { eventsOff, numbers, withoutEvents, write } from './post-picture.js';

const W = 1920, H = 1080, EDGE = 96, IN = 0.45, OUT = 0.35, ROOM = W - EDGE * 2;
const COLUMNS = [330, 160, 250, 300, 290, 398], FACE = 'Michroma, sans-serif', MUTED = '#C9D3D6';
const FONTS = ['400 52px Michroma', '600 30px Raleway', '700 44px Raleway'];

export const fontsReady = () => Promise.all(FONTS.map((font) => document.fonts.load(font))); // a canvas does not wait for fonts

// Darkens the picture from one edge inwards, so that words stay readable on bright ground.
function shade(ctx, edge, end, strong = 1) {
  const fade = ctx.createLinearGradient(0, edge, 0, end);
  [[0, 0.92], [0.55, 0.66], [1, 0]].forEach(([at, dark]) => fade.addColorStop(at, `rgba(5,8,15,${dark * strong})`));
  ctx.fillStyle = fade;
  ctx.fillRect(0, Math.min(edge, end), W, Math.abs(end - edge));
}

// What the last scene says. It is read once, when the film is opened.
export function endWords(app) {
  const { c } = app, result = app.result(), { fail } = result, off = eventsOff(c, result), steps = E.buildSteps(c), days = steps.reduce((all, s) => all + s.days, 0);
  return {
    name: app.name || 'My habitat', good: !fail,
    ending: (fail ? (fail.day ? `✗ Crew lost on day ${fail.day}` : '✗ Cannot launch yet') : `✓ Survived all ${c.days} days`) + (off ? ', ' + withoutEvents(off) : ''),
    numbers: numbers({ c, result }),
    foot: `Built in about ${days} days. ${SIGNED}. Concept study: numbers are calculated, some inputs are estimates.`
  };
}

function lastCard(ctx, { name, good, ending, numbers: all, foot }) {
  let x = EDGE;
  write(ctx, name, EDGE, H - 236, { size: 46, weight: 400, font: FACE, room: ROOM * 0.52 });
  write(ctx, ending, W - EDGE, H - 236, { size: 36, weight: 700, color: good ? '#A9D18E' : '#FFB86B', align: 'right', room: ROOM * 0.44 });
  all.forEach(([label, value], i) => {
    write(ctx, label, x, H - 166, { size: 26, color: MUTED, room: COLUMNS[i] - 28 });
    write(ctx, value, x, H - 116, { size: 42, weight: 700, room: COLUMNS[i] - 28 });
    x += COLUMNS[i];
  });
  write(ctx, foot, EDGE, H - 52, { size: 23, color: MUTED, room: ROOM });
}

// ctx: a 16:9 canvas of any size. scenes: from filmPlan.
export function paintTitles(ctx, scenes, end, t) {
  const scene = scenes.find((s) => t < s.to) || scenes[scenes.length - 1], last = scene.id === 'end';
  const strong = Math.min(1, (scene.from ? 0 : 1) + (t - scene.from) / IN, last ? 1 : Math.max(0, (scene.to - t) / OUT)); // the first title is there at once
  ctx.save();
  ctx.scale(ctx.canvas.width / W, ctx.canvas.height / H);
  shade(ctx, H, H - (last ? 330 + 100 * strong : 330));
  shade(ctx, 0, 190, 0.5);
  ctx.globalAlpha = strong;
  if (last) lastCard(ctx, end);
  else {
    write(ctx, scene.title, EDGE, H - 138, { size: 52, weight: 400, font: FACE, room: ROOM });
    write(ctx, scene.line, EDGE, H - 82, { size: 32, color: MUTED, room: ROOM });
  }
  ctx.globalAlpha = 0.85;
  write(ctx, NAME, EDGE, 100, { size: 26, weight: 400, font: FACE });
  ctx.restore();
}
