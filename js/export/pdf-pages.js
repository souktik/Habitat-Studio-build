// The pages of a PDF: what the habitat report and the mission report share. E.makePdf writes them; this file decides where a page ends.
import * as E from '../../core/engine.js';
import { WIDE, lettering, widthOf } from './report-svg.js';

export const SHARP = 3; // pixels in one point of a drawing
const HEAD = 48; // points a heading and the space around it need
const OTHER = { '…': '...', '•': '·', '≥': 'at least ', '≤': 'at most ', '₄': '4', '‑': '-', '\u2009': ' ', '\u202f': ' ' };

// The PDF's own font knows only western European letters. What it lacks becomes the nearest thing it has.
const plain = (text) => String(text).replace(/[…•≥≤₄‑\u2009\u202f]/g, (x) => OTHER[x]).replace(/\s+/g, ' ')
  .replace(/[^\x20-\xff]/g, (x) => { const base = x.normalize('NFD')[0]; return base <= 'ÿ' ? base : x; });
const unwritable = (text) => /[^\x20-\x7e\xa0-\xff₂→−–—’‘“”≈✓✗]/u.test(plain(text));

const picture = ({ w, h, svg }) => ({ t: 'image', img: { w: w * SHARP, h: h * SHARP, svg } });
// Free height left on the page, in points: makePdf is asked where its last line went.
function roomOn(blocks) {
  const spots = [...E.makePdf(blocks.map((b) => (b.img ? { ...b, img: { ...b.img, data: '' } } : b))).matchAll(/(?:48|\d+) (\d+\.\d) (?:Td \(|cm \/Im)/g)];
  return spots.length ? spots[spots.length - 1][1] - 48 : 0;
}

// Collects the blocks for E.makePdf. The drawings still hold their SVG text; pdfBytes turns them into pictures.
export function pages() {
  const blocks = [], room = () => roomOn(blocks);
  const put = (t, s, i) => blocks.push({ t, s: plain(s), i }), add = (t, s, i) => put(t, String(s).replaceAll(' · ', ', '), i), show = (drawn) => blocks.push(picture(drawn));
  // add: the engine joins some of its words with middle dots; the reports use commas. put: words as they are.
  // makePdf starts a page when less than `least` points are left: 90 for a heading, 10 for text. Until then this adds empty lines.
  const newPage = (least = 90) => { while (room() >= least) blocks.push({ t: 'text', s: '\xa0' }); };
  // need: height of what must stay on one page with the heading.
  const head = (s, need = 0) => { if (room() < need + HEAD) newPage(); add('head', s); };
  // A line in the person's own words, which can hold any script.
  const own = (t, s, size, bold) => (unwritable(s) || (widthOf(s, size) > WIDE && widthOf(s, 1) > 0.56 * s.length) ? show(lettering(s, size, bold)) : put(t, s));
  // used: the list from sourceList(), once every figure has its tag.
  const sources = (used) => {
    head('Sources');
    used.forEach((x, i) => {
      if (room() < 60) newPage(10);
      add('text', `[${i + 1}] ${x.title}`);
      add('note', x.says);
      if (x.url) add('note', x.url);
    });
  };
  return { blocks, add, show, room, newPage, head, own, sources };
}

// SVG drawing → canvas of w × h pixels, on `paper`. By the browser.
export async function drawSvg({ svg, w, h }, paper = '#fff') {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), image = new Image();
  try {
    image.src = url;
    await image.decode();
    return canvasOf(image, w, h, paper);
  } finally { URL.revokeObjectURL(url); }
}

function canvasOf(image, w, h, paper) {
  const canvas = document.createElement('canvas'), ctx = Object.assign(canvas, { width: w, height: h }).getContext('2d');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(image, 0, 0, w, h);
  return canvas;
}

const toJpeg = (canvas) => ({ w: canvas.width, h: canvas.height, data: atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]) });
export const jpegOf = (image, w, h) => toJpeg(canvasOf(image, w, h, '#fff'));
const rasterJpeg = async (drawn) => toJpeg(await drawSvg(drawn));

// The PDF as bytes. raster turns a drawing { svg, w, h } into { w, h, data }; a test in node brings its own.
export async function pdfBytes(blocks, raster = rasterJpeg) {
  for (const block of blocks) if (block.img && block.img.svg) block.img = await raster(block.img);
  return Uint8Array.from(E.makePdf(blocks), (x) => x.charCodeAt(0));
}
