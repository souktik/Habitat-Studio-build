// Small helpers that build page elements. No app logic here.
const SVG = 'http://www.w3.org/2000/svg';
const LATE = ['value', 'checked', 'selected', 'indeterminate']; // set after the children and limits exist

function addAll(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false || child === true) continue;
    el.append(child instanceof Node ? child : String(child));
  }
  return el;
}

function setProp(el, key, value) {
  if (value === null || value === undefined) return;
  if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
  else if (key === 'style' && typeof value === 'object') {
    for (const [name, v] of Object.entries(value)) {
      if (name.startsWith('--')) el.style.setProperty(name, v); else el.style[name] = v;
    }
  } else if (key.startsWith('aria-')) el.setAttribute(key, String(value));
  else if (value !== false) el.setAttribute(key === 'className' ? 'class' : key, value === true ? '' : value);
}

// h('button', { class: 'cta', onClick: fn }, 'Save')
export function h(tag, props, ...children) {
  const el = document.createElement(tag), all = Object.entries(props || {});
  all.filter(([key]) => !LATE.includes(key)).forEach(([key, value]) => setProp(el, key, value));
  addAll(el, children);
  all.filter(([key, value]) => LATE.includes(key) && value !== null && value !== undefined).forEach(([key, value]) => { el[key] = value; });
  return el;
}

// The same for SVG: s('path', { d: 'M0 0L9 9', stroke: '#fff' })
export function s(tag, attrs, ...children) {
  const el = document.createElementNS(SVG, tag);
  Object.entries(attrs || {}).forEach(([key, value]) => setProp(el, key, value));
  return addAll(el, children);
}

export function clear(el) { el.replaceChildren(); return el; }
