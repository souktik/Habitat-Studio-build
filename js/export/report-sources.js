// Where the figures of the PDF report come from: a number for each source, and the figures behind each system with their tags.
import * as E from '../../core/engine.js';
import { inBase, isLander, sourceOf, valuesOf } from '../library/parts.js';
import { choices } from '../systems/choices.js';

const KINDS = { P: 'published', M: 'maker claim', R: 'reported', E: 'estimate', K: 'calculated' };

// tag('published', 'limit') → 'published [3]'. Sources get their numbers in the order in which they are first used; `used` is that list.
export function sourceList() {
  const used = [];
  const tag = (kind, id) => {
    const source = typeof id === 'object' ? id : E.SOURCES[id];
    let at = used.findIndex((x) => ['title', 'says', 'url'].every((key) => x[key] === source[key]));
    if (at < 0) at = used.push(source) - 1;
    return `${kind} [${at + 1}]`;
  };
  return { tag, used };
}

// The systems the base has: { name, line }, with every figure and its tag in the line.
export function figureLines(c, result, tag) {
  return E.FUNCTIONS.filter(({ id }) => ['ok', 'short', 'part'].includes(E.status(id, c, result).k)).map(({ id, name }) => ({ name,
    line: choices(id, c, result).figures.map((f) => `${f.text}: ${f.value}, ${tag(KINDS[f.tag[0]], f.tag[1])}`).join('; ') + '.' }));
}

// One line for each part from the component library, with its mass in the base.
export function libraryLines(c, tag) {
  return inBase(c).map((item) => {
    const part = E.LIBRARY.tech.find((t) => t.id === item.id), row = E.LIBRARY.size(part, valuesOf(part)).out.find(([label]) => /^Mass/.test(label)), kind = row ? row[2] : 'estimate';
    return `${item.name} (${part.maker}, ${part.status.toLowerCase()}): ${item.mass > 0 ? `${E.format.tonnes(item.mass)}, ${tag(kind, sourceOf(part, kind))}` : isLander(part) ? 'parked on the site, adds no mass' : 'mass not published'}.`;
  });
}
