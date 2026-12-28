// Fetches models and textures, keeps them for the next visit, and knows how far it is.
// Each file is asked for with its version (files.js). A new version has another address, so updates arrive at once and old copies are thrown away.
import { FILES } from './files.js';

const STORE = 'lasar-3d', root = new URL('../../', import.meta.url), address = (path) => new URL(path + (FILES[path] ? '?v=' + FILES[path][1] : ''), root).href;
const busy = new Map(), heard = new Set(); // busy: path → bytes that have arrived, for all files of this round
let done = 0, shelf;

// How much of this round has arrived: { got, all } in bytes, or null if nothing is on its way.
export function progress() {
  if (!busy.size || done === busy.size) return null;
  let got = 0, all = 0;
  busy.forEach((n, path) => { const size = FILES[path] ? FILES[path][0] : n; got += Math.min(n, size); all += size; });
  return { got, all };
}
export function onProgress(listener) { heard.add(listener); return () => heard.delete(listener); }
const tell = () => heard.forEach((listener) => listener());

// The browser's store for files (not on an insecure address, and not in some private windows: then every file is simply fetched).
function open() {
  if (!shelf) {
    shelf = (async () => {
      const store = await caches.open(STORE), wanted = new Set(Object.keys(FILES).map(address));
      store.keys().then((keys) => keys.filter((request) => !wanted.has(request.url)).forEach((request) => store.delete(request))).catch(() => {});
      return store;
    })().catch(() => null);
  }
  return shelf;
}

async function arrive(path, reply) {
  if (!reply.body || !reply.body.getReader) return reply.arrayBuffer();
  const reader = reply.body.getReader(), parts = [];
  let size = 0;
  for (;;) {
    const { done: end, value } = await reader.read();
    if (end) break;
    parts.push(value);
    size += value.length;
    busy.set(path, size);
    tell();
  }
  const out = new Uint8Array(size);
  let at = 0;
  parts.forEach((x) => { out.set(x, at); at += x.length; });
  return out.buffer;
}

// The bytes of one file. Rejects if it cannot be had.
export async function getFile(path) {
  if (done === busy.size) { busy.clear(); done = 0; } // the last round is over
  busy.set(path, 0);
  tell();
  try {
    const url = address(path), store = await open(), kept = store && await store.match(url).catch(() => null);
    if (kept) return await arrive(path, kept);
    const reply = await fetch(url);
    if (!reply.ok) throw new Error(`${path}: ${reply.status}`);
    const data = await arrive(path, reply);
    if (store) store.put(url, new Response(data.slice(0), { headers: { 'content-type': 'application/octet-stream' } })).catch(() => {}); // no room: fetch it again next time
    return data;
  } finally {
    done += 1;
    tell();
  }
}
