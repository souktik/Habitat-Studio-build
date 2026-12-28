// The page of the contact sheet: every library model with its name and sizes, beside a person 1.8 m tall. Used by library-pictures.mjs.
import * as E from '../core/engine.js';
import { MODELS } from '../js/library/model-table.js';
import { nameOf } from '../js/library/parts.js';

// The families in the order of the sheet, so that every row is 7 or 8 wide.
const ROWS = ['Rigid modules', 'Folding and soft modules', 'Airlocks', 'Oxygen from soil', 'Food', 'Air and water racks', 'Solar power', 'Gas and water tanks', 'Radiators', 'Reactors', 'Printed shells', 'Spacesuits', 'Rovers', 'Landers', 'Batteries and fuel cells'];
const safe = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function sheet(cells, address) {
  const part = (id) => E.LIBRARY.tech.find((t) => t.id === id), families = ROWS.map((name) => [name, Object.keys(MODELS).filter((id) => MODELS[id].family === name && cells[id])]).filter(([, ids]) => ids.length);
  const cell = (id) => `<figure><img src="data:image/webp;base64,${cells[id]}" alt=""><figcaption><b>${safe(nameOf(part(id)))}</b>${MODELS[id].rows.map((r) => `<span>${r.name}<br><i>${r.value}</i><em class="${r.kind === 'estimate' ? 'guess' : ''}">${r.kind}</em></span>`).join('')}</figcaption></figure>`;
  return `<!doctype html><meta charset="utf-8"><base href="${address}"><link rel="stylesheet" href="vendor/fonts/fonts.css"><style>
  body{margin:0;background:#EAF0F5;color:#12202E;font:13px/1.45 "IBM Plex Sans",sans-serif;padding:40px 48px 48px}
  header{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:28px}
  h1{font-size:20px;font-weight:600;margin:0}header p{margin:0;color:#4A5D70}
  main{display:grid;grid-template-columns:repeat(8,1fr);gap:24px 16px}
  section{display:grid;grid-template-columns:subgrid;grid-column:span var(--n);grid-template-rows:auto 1fr;border-top:2px solid #12202E;padding-top:8px;row-gap:8px}
  h2{grid-column:1/-1;font-size:15px;font-weight:600;margin:0}
  figure{margin:0;background:#fff;border:1px solid #D3DDE6;border-radius:6px;overflow:hidden;display:flex;flex-direction:column}
  img{display:block;width:100%;background:#F6F9FB}
  figcaption{padding:8px 10px 10px;display:grid;gap:3px;align-content:start;border-top:1px solid #D3DDE6}
  b{font-size:13px;font-weight:600}span{font-size:12px;color:#4A5D70}i{font-style:normal;white-space:nowrap;color:#12202E;font-variant-numeric:tabular-nums}
  em{font-style:normal;white-space:nowrap;margin-left:6px;color:#2F5D1E}em.guess{color:#8A5200}
  </style><header><h1>The 62 parts of the component library</h1><p>Each part is drawn beside a person 1.8 m tall, at one scale within its box. The scale changes from box to box.</p></header>
  <main>${families.map(([name, ids]) => `<section style="--n:${ids.length}"><h2>${name}</h2>${ids.map(cell).join('')}</section>`).join('')}</main>`;
}
