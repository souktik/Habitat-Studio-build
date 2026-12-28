// Files in and out: downloads with a link to fall back on, the design file, and the build code.
import { h } from '../dom.js';

let afterSave = () => {};
export const onSave = (fn) => { afterSave = fn; }; // called each time a person saves a file

const urls = new Map(); // the newest file of each name; its link works until that file is made again

// 'My base' and ' schedule.csv' → 'My base schedule.csv'. From v2.
export const fileName = (app, end) => ((app.name || 'habitat').replace(/[^A-Za-z0-9 _-]/g, '').trim() || 'habitat') + end;

// Makes a file ready to be saved. Returns { name, url }.
export function makeFile(name, type, data) {
  if (urls.has(name)) URL.revokeObjectURL(urls.get(name));
  const url = URL.createObjectURL(new Blob([data], { type }));
  urls.set(name, url);
  return { name, url };
}

// A link the person can press to save the file: h('a') with the file's name in it.
export const fileLink = ({ name, url }, props) => h('a', { class: 'btn savelink', href: url, download: name, onClick: () => afterSave(), ...props }, 'Save ' + name);

// Starts the download at once. Returns the file, so that a screen can also show its fileLink.
export function download(name, type, data) {
  const file = makeFile(name, type, data), link = fileLink(file, { hidden: true });
  document.body.append(link);
  link.click();
  link.remove();
  return file;
}

export const saveDesign = (app) => download(fileName(app, ' design.json'), 'application/json', JSON.stringify(app.save(), null, 1));

// The object in a chosen design file, or null. app.open() then checks what it says.
export async function readDesign(file) {
  if (file.size > 1e6) return null; // a design file is a few kilobytes
  try { return JSON.parse(await file.text()); } catch { return null; }
}

// The design as one line of text (base64 of the design file), the same as in v2.
export function makeCode(app) {
  const bytes = new TextEncoder().encode(JSON.stringify(app.save()));
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
}

// The object in a build code, or null. Mail and chat apps may have broken the code into lines.
export function readCode(text) {
  try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/\s/g, '')), (char) => char.charCodeAt(0)))); } catch { return null; }
}
