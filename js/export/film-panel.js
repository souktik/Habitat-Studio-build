// The build film on the Share screen: watch it live, or save it as an MP4 file.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { button } from '../frame/controls.js';
import { download, fileLink, fileName } from './files.js';

const LONG = 40; // seconds, as SECONDS in film-plan.js, which loads only when the film is opened
const clock = (t) => `${Math.floor(t)} of ${LONG} s`;
const left = (seconds) => (seconds > 90 ? `about ${Math.round(seconds / 60)} minutes left` : `about ${Math.max(5, Math.ceil(seconds / 5) * 5)} seconds left`);

// show(element) puts the film in the view; show(null) takes it away. Returns { el (for the inspector), old (the name has changed), pause, stop (the screen is left) }.
export function filmPanel(app, put) {
  const canvas = h('canvas', { class: 'film', role: 'img', 'aria-label': 'Build film of your base' }), out = h('div', { class: 'stack', role: 'status' });
  const at = h('input', { type: 'range', min: 0, max: LONG, step: 0.1, value: 0, 'aria-label': 'Place in the film', onInput: () => { pause(); show(Number(at.value)); } }), time = h('span', { class: 'filmtime' }, clock(0));
  const bar = h('progress', { max: 1, value: 0, 'aria-label': 'Frames done' }), count = h('span', { class: 'muted' }), stopButton = button('Stop', () => halt('Stopped. Nothing was saved.'));
  const play = button('Play the preview', () => (frame ? pause() : run()), { 'data-keep': 'play' }), save = button('Save the film (MP4)', () => make(), { main: true });
  const box = h('div', { class: 'filmbox' }, canvas, h('div', { class: 'filmbar' }, at, time)), busy = h('div', { class: 'filmbusy', hidden: true }, bar, count, h('div', null, stopButton));
  const seen = (on) => put(on ? box : null);
  let film = null, opening = null, frame = 0, t = 0, job = null, over = false, stale = false, reason = '', name = app.name;

  function show(seconds) {
    t = Math.min(LONG, Math.max(0, seconds));
    try { film.show(Math.min(t, LONG - 1 / 30)); } catch (error) { console.error(error); pause(); drop(); out.replaceChildren('The film could not be drawn. Press Play to try again.'); return; }
    at.value = t;
    time.textContent = clock(t);
  }
  function drop() { if (film) film.close(); film = null; opening = null; stale = false; }
  function pause() { cancelAnimationFrame(frame); frame = 0; play.textContent = 'Play the preview'; }

  // The film, made at the first press. null: it cannot be shown.
  async function open() {
    if (film) return film;
    out.replaceChildren('Getting the film ready…');
    name = app.name;
    opening = opening || import('./film-export.js').then(({ openFilm }) => openFilm(app, canvas));
    const mine = opening, made = await mine;
    if (over || mine !== opening) { if (made && made !== film) made.close(); return null; }
    film = made;
    seen(film);
    out.replaceChildren(film ? '' : 'This browser cannot show 3D, so it cannot make the film.');
    return film;
  }
  // For both buttons: opens the film, then does the work, and says so if it fails.
  async function withFilm(work, sorry) {
    play.disabled = save.disabled = true;
    try { if (await open()) await work(); } catch (error) {
      if (over) return;
      if (!(job && job.signal.aborted)) { console.error(error); drop(); }
      out.replaceChildren(job && job.signal.aborted ? reason : sorry);
    } finally { play.disabled = save.disabled = false; at.disabled = false; busy.hidden = true; job = null; if (over || stale) { drop(); seen(false); } }
  }

  function run() {
    return withFilm(() => {
      let start = performance.now() - (t >= LONG ? 0 : t) * 1000;
      out.replaceChildren();
      play.textContent = 'Pause';
      const step = (now) => {
        frame = requestAnimationFrame(step);
        show((now - start) / 1000);
        if (t >= LONG) pause();
      };
      frame = requestAnimationFrame((now) => { start = now - (t >= LONG ? 0 : t) * 1000; step(now); });
    }, 'The film could not be shown. Try again.');
  }

  function make() {
    pause();
    return withFilm(async () => {
      const began = performance.now();
      job = new AbortController();
      at.disabled = true;
      Object.assign(busy, { hidden: false });
      out.replaceChildren('Drawing the film frame by frame. You can use another tab meanwhile; stay on this screen.');
      const got = await film.save({ signal: job.signal, onFrame(done, all) {
        bar.value = done / all;
        if (done % 15 === 0 || done === all) count.textContent = `${done} of ${all} frames` + (done > 30 ? ', ' + left((performance.now() - began) / 1000 / done * (all - done)) : '');
      } });
      show(t);
      if (!got) { out.replaceChildren('This browser cannot write H.264 video, so the film cannot be saved here. Try the newest Chrome, Edge or Safari on a computer.'); return; }
      const file = download(fileName(app, ' build film.mp4'), 'video/mp4', got.data);
      out.replaceChildren(h('span', null, `${got.width} × ${got.height}, ${Math.round(got.data.byteLength / 1e6)} MB. `, got.height < 1080 && h('span', { class: 'warn' }, 'This browser cannot write 1920 × 1080, so the film was saved at 1280 × 720. ')), 'Sent to your downloads. If nothing happened, press this link:', fileLink(file));
    }, 'The film could not be made. Try again.');
  }
  function halt(why) { if (job) { reason = why; job.abort(); } }

  const empty = !E.layout(app.c).mods.length;
  if (empty) { play.disabled = save.disabled = true; out.append('Add a module first. Then you can make a film.'); }
  return {
    el: h('div', { class: 'part' }, h('p', { class: 'muted' }, 'Your base being built, step by step. 40 seconds, no sound.'), h('div', { class: 'btns' }, save, play), busy, out),
    // The name is part of the film, so an older film is taken away.
    old() {
      if (empty || (!film && !opening) || app.name === name) return;
      pause();
      if (job) { stale = true; halt('The name has changed, so the film was stopped. Press Save again.'); } else { drop(); seen(false); out.replaceChildren(); }
    },
    pause,
    stop() { over = true; halt(''); pause(); if (!job) drop(); }
  };
}
