// The offline mix uses the production renderer and exposes its noise-layer primitive only in memory.
const fs = require('node:fs'),
  path = require('node:path');
const { webkit } = require('playwright');
const output = process.argv[2];
if (!output || fs.existsSync(output)) throw Error('Provide a new WAV path.');
const source =
  fs
    .readFileSync(path.join(__dirname, '../dist/kinetics.js'), 'utf8')
    .replace(/latch,\s+closeup,/, 'layer, latch, closeup,') + '\nexport { engine };';
(async () => {
  const browser = await webkit.launch({
    executablePath: process.env.BROWSER_PATH || undefined,
  });
  try {
    const page = await browser.newPage();
    const { data, events } = await page.evaluate(async (source) => {
      const { engine } = await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })));
      // A deterministic take of the site's own noise and valve textures.
      let seed = 82713641;
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      const seconds = 32.25,
        rate = 48000,
        pre = 0.5;
      let now = 0;
      const offline = new OfflineAudioContext(2, rate * (pre + seconds), rate);
      const wrapped = new Proxy(offline, {
        get(o, k) {
          if (k === 'currentTime') return now;
          const v = o[k];
          return typeof v === 'function' ? v.bind(o) : v;
        },
      });
      const fx = engine(wrapped);
      fx.on();
      const events = [];
      const smooth = (x, a = 0, b = 1) => {
        x = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return x * x * (3 - 2 * x);
      };

      const cue = (t, type) => events.push([+t.toFixed(3), type]);
      const at = (t, type) => {
        now = pre + t;
        if (type) cue(t, type);
      };
      const layer = fx.layer;
      let previous = 0,
        lastHeat = false,
        lastHold = false,
        lastBeat = null;
      // 5 audio steps per video frame, using the camera and creature's own clocks.
      for (let i = 0; i < 16.5 * 120; i++) {
        const t = i / 120,
          clock = t + 0.06,
          S = (a, b) => smooth(t, a, b);
        at(t);
        const q = 1.23 * S(8.35, 10.05) + 1.77 * S(10.24, 12.61) + S(13.45, 14.4) + S(15, 15.95);
        const heat = Math.max(
          S(1.63, 1.94) * (1 - S(2.42, 3.54)),
          smooth(q, 0.286, 0.428) * (1 - smooth(q, 0.55, 0.849)),
        );
        const hold = t >= 5.28 && t < 7.89,
          air = 0.5 + 0.5 * Math.sin(clock * 2.7),
          beat = q < 2 ? Math.sin(clock * 3.47) : null;
        if (i === Math.round(1.38 * 120)) {
          cue(t, 'inhale');
          layer('air', 190, 1220, 0.38, 0.215, { attack: 0.155, sustain: 0.221, fade: 0.107, pan: 0.18 });
          layer('throat', 84, 146, 0.37, 0.31, { attack: 0.126, fade: 0.155, q: 1.6 });
        }
        fx.closeup(hold, air, heat);
        fx.downstroke(beat, hold, heat);
        fx.breathe(heat, air);
        if (heat > 0.025 && !lastHeat) cue(t, 'flame');
        if (lastBeat > 0 && beat !== null && beat <= 0) cue(t, 'wing');
        if (lastHold !== hold) cue(t, hold ? 'hold' : 'release');
        lastHeat = heat > 0.025;
        lastBeat = beat;
        lastHold = hold;
        if (i === Math.round(2.23 * 120)) {
          cue(t, 'fireball');
          layer('wind', 158, 47, 0.82, 0.59, { attack: 0.019, sustain: 0.184, fade: 0.287, q: 0.85 });
          layer('air', 1620, 129, 0.87, 0.375, {
            attack: 0.041,
            sustain: 0.141,
            fade: 0.28,
            q: 0.75,
            pan: 0.17,
          });
          layer('coals', 3350, 1520, 1.33, 0.285, { attack: 0.025, sustain: 0.432, fade: 0.19, pan: 0.33 });
        }
        const n = q >= 2.7 ? 6 + Math.round(Math.max(0, q - 3)) : Math.round(q * 2);
        if (n !== previous) {
          const d = Math.sign(n - previous);
          fx.slide(d);
          if (q > 1) fx.latch(d * 0.22, q >= 2.7 ? 0.76 : 0.5);
          cue(t, 'scroll ' + n);
          previous = n;
        }
      }
      function panels(t, len, open) {
        at(t, open ? 'separate' : 'assemble');
        const sign = open ? 1 : -1;
        layer('wind', open ? 190 : 56, open ? 52 : 163, len + 0.2, 0.44, {
          attack: open ? 0.058 : 0.55 * len,
          sustain: 0.62 * len,
          fade: 0.17,
        });
        layer('air', open ? 1670 : 220, open ? 203 : 1549, len + 0.11, 0.23, {
          attack: 0.42 * len,
          sustain: 0.62 * len,
          fade: 0.154,
          pan: -0.32 * sign,
          q: 1.23,
        });
        layer('air', open ? 1240 : 176, open ? 203 : 1880, len + 0.16, 0.17, {
          delay: 0.026,
          attack: 0.34 * len,
          sustain: 0.56 * len,
          fade: 0.165,
          pan: 0.55 * sign,
          q: 1.66,
        });
        fx.latch(-0.24 * sign, 0.87);
        for (const [offset, pan] of [
          [0.12, -0.67],
          [0.29, 0.52],
          [0.81, -0.43],
          [0.925, 0.36],
          [1, 0],
        ]) {
          at(t + len * offset);
          const power = offset === 1 ? 1.17 : 0.51;
          fx.latch(pan * sign, power);
          layer('wind', 298, 66, 0.31, 0.54 * power, { attack: 0.004, fade: 0.21, pan: pan * sign, q: 1.4 });
        }
      }
      at(16.5, 'Porsche');
      fx.slide(1);
      // The exploded view opens at frame 43 of the 210-frame scrub and retracts at frame 95.
      const carTime = (f) => 16.5 + (3.75 * f) / 7;
      panels(carTime(1.42), (3.75 * 0.88) / 7, true);
      panels(carTime(3.15), (3.75 * 1.21) / 7, false);
      at(19.05);
      layer('wind', 83, 170, 1.17, 0.23, { attack: 0.47, fade: 0.42, pan: 0.42 });
      at(20.25, 'wind');
      layer('air', 381, 693, 2.1, 0.195, { attack: 0.43, sustain: 1.08, fade: 0.45, pan: 0.46, q: 0.73 });
      layer('wind', 94, 163, 1.96, 0.29, { attack: 0.32, sustain: 1.03, fade: 0.28 });
      layer('air', 1840, 939, 2.1, 0.111, { attack: 0.69, sustain: 1.21, fade: 0.32, pan: -0.5, q: 0.94 });
      at(21.33, 'gust');
      layer('wind', 154, 62, 1.56, 0.54, { attack: 0.117, sustain: 0.42, fade: 0.35 });
      layer('air', 794, 163, 1.59, 0.357, { attack: 0.135, sustain: 0.47, fade: 0.33, pan: -0.42, q: 0.57 });
      layer('air', 1813, 372, 1.51, 0.249, {
        attack: 0.234,
        sustain: 0.58,
        fade: 0.27,
        pan: 0.42,
        q: 0.87,
        delay: 0.09,
      });
      layer('coals', 2863, 1877, 1.32, 0.089, { attack: 0.161, sustain: 0.546, fade: 0.17, pan: 0.51 });
      at(23, 'booking');
      fx.slide(-1);
      at(23.63, 'select');
      fx.latch(-0.22, 1.16);
      at(24.21, 'confirm');
      fx.latch(0.24, 1.3);
      layer('wind', 267, 119, 0.25, 0.25, { attack: 0.004, fade: 0.125 });
      at(24.292);
      fx.latch(0, 0.39);
      const cut = 25,
        car = cut + 83 / 24;
      at(cut, 'catalog');
      fx.slide(1);
      for (const frame of [24, 42, 61]) {
        const t = cut + frame / 24;
        at(t, 'card ' + frame);
        fx.slide(1);
        at(t + Math.log(2) / 10.4);
        fx.latch(0.2, 0.85);
      }
      at(car, 'GT3');
      fx.slide(-1);
      panels(car + 26 / 24, 0.529, true);
      panels(car + 69 / 24, 0.534, false);
      const result = await offline.startRendering();
      const bytes = new Uint8Array(rate * seconds * 4),
        view = new DataView(bytes.buffer);
      for (let channel = 0; channel < 2; channel++) {
        const arr = result.getChannelData(channel);
        for (let j = 0; j < rate * seconds; j++) {
          const t = j / rate;
          const fade = smooth(t, 0, 0.15) * (1 - smooth(t, seconds - 0.18, seconds));
          view.setInt16(4 * j + 2 * channel, Math.round(arr[rate * pre + j] * 32767 * fade * 1.28), true);
        }
      }
      let raw = '';
      for (let j = 0; j < bytes.length; j += 16384)
        raw += String.fromCharCode(...bytes.subarray(j, j + 16384));
      return { data: btoa(raw), events };
    }, source);
    const bytes = Buffer.from(data, 'base64'),
      header = Buffer.alloc(44);
    header.write('RIFF', 0);
    header.writeUInt32LE(bytes.length + 36, 4);
    header.write('WAVEfmt ', 8);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(2, 22);
    header.writeUInt32LE(48000, 24);
    header.writeUInt32LE(192000, 28);
    header.writeUInt16LE(4, 32);
    header.writeUInt16LE(16, 34);
    header.write('data', 36);
    header.writeUInt32LE(bytes.length, 40);
    let peak = 0;
    for (let i = 0; i < bytes.length; i += 2) peak = Math.max(peak, Math.abs(bytes.readInt16LE(i)));
    const dbFS = 20 * Math.log10(peak / 32768),
      duration = bytes.length / 192000;
    if (duration !== 32.25 || dbFS > -3 || dbFS < -25) throw Error('invalid levels');
    fs.writeFileSync(output, Buffer.concat([header, bytes]), { flag: 'wx' });
    console.log({ duration, dbFS, events });
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
