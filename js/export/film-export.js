// The build film as pictures with words, and as an H.264 MP4 file. Each frame is drawn and encoded on its own, so a slow computer gives the same film, only later.
import { BufferTarget, CanvasSource, Mp4OutputFormat, Output, canEncodeVideo } from 'mediabunny';
import { makeFilm } from '../three/film.js';
import { FPS, FRAMES } from '../three/film-plan.js';
import { endWords, fontsReady, paintTitles } from './film-titles.js';

// Best size first: [width, height, bits per second].
const SIZES = [[1920, 1080, 10e6], [1280, 720, 5e6]], LIVE = [1280, 720];

// Lets the page react between two frames. Unlike a timer it is not slowed down when the tab is in the background.
const breathe = () => new Promise((done) => { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => { port1.close(); done(); }; port2.postMessage(0); });

async function encode(film, canvas, [width, height, bitrate], { onFrame, signal }) {
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() }); // in-memory: the film starts to play before it is fully loaded
  const source = new CanvasSource(canvas, { codec: 'avc', bitrate, keyFrameInterval: 2 });
  output.addVideoTrack(source, { frameRate: FPS });
  film.size(width, height);
  try {
    await output.start();
    for (let i = 0; i < FRAMES; i += 1) {
      signal.throwIfAborted();
      film.show(i / FPS);
      await source.add(i / FPS, 1 / FPS);
      onFrame(i + 1, FRAMES);
      await breathe();
    }
    signal.throwIfAborted();
    await output.finalize();
  } catch (error) {
    if (output.state !== 'finalized' && output.state !== 'canceled') await output.cancel().catch(() => {});
    throw error;
  }
  return output.target.buffer;
}

// Draws the film of app's base on canvas. Resolves to null if there is no module or no WebGL.
export async function openFilm(app, canvas) {
  const three = await makeFilm(app.c, app.name);
  if (!three) return null;
  await fontsReady();
  const ctx = canvas.getContext('2d', { alpha: false }), end = endWords(app);
  const film = {
    size(width, height) { Object.assign(canvas, { width, height }); three.size(width, height); },
    show(t) {
      three.draw(t);
      ctx.drawImage(three.canvas, 0, 0, canvas.width, canvas.height);
      paintTitles(ctx, three.plan.scenes, end, t);
    }
  };
  film.size(...LIVE);
  return {
    show: film.show,
    close: three.close,
    // onFrame(done, all) after every frame; signal stops it. Resolves to { data, width, height }, or null if this browser cannot make H.264 at either size.
    async save({ onFrame, signal }) {
      let wrong = null;
      try {
        for (const size of SIZES) {
          const [width, height, bitrate] = size;
          if (!await canEncodeVideo('avc', { width, height, bitrate })) continue;
          try { return { data: await encode(film, canvas, size, { onFrame, signal }), width, height }; } catch (error) {
            if (signal.aborted) throw error;
            console.warn(error); // some encoders say yes and then fail: the smaller size is tried next
            wrong = error;
          }
        }
      } finally { film.size(...LIVE); }
      if (wrong) throw wrong;
      return null;
    }
  };
}
