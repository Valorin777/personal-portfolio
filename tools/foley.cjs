// Offline edition of the same Web Audio effects used on the live page.
const fs = require('node:fs'),
  path = require('node:path');
const { webkit } = require('playwright');
const output = process.argv[2];
if (!output || fs.existsSync(output)) throw Error('Provide a new WAV path.');
const source = fs.readFileSync(path.join(__dirname, '../dist/dial.js'), 'utf8') + '\nexport { samples };';
(async () => {
  const browser = await webkit.launch({
    executablePath: process.env.BROWSER_PATH || undefined,
  });
  try {
    const page = await browser.newPage();
    const { data, events } = await page.evaluate(async (source) => {
      const { samples } = await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })));
      let seed = 82713641;
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      const seconds = 32.25,
        rate = 48000,
        fps = 24;
      const offline = new OfflineAudioContext(2, rate * seconds, rate);
      const bank = samples(offline);
      const events = [];
      const cue = (t, type) => events.push([+t.toFixed(3), type]);
      const { PI, sin, cos, exp, sqrt, abs } = Math;
      const smooth = (x, a, b) => {
        x = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return x * x * (3 - 2 * x);
      };
      // The dry mechanism sits forward. Short, asymmetric reflections behind
      // it keep the room small enough to preserve quick sequences of clicks.
      const bus = offline.createGain();
      bus.connect(offline.destination);
      for (const [ms, pan, level] of [
        [11, -0.77, 0.13],
        [18, 0.7, 0.1],
        [31, -0.34, 0.058],
        [47, 0.18, 0.04],
      ]) {
        const delay = offline.createDelay(),
          roll = offline.createBiquadFilter(),
          tap = offline.createGain(),
          side = offline.createStereoPanner();
        delay.delayTime.value = ms / 1000;
        roll.frequency.value = 3000;
        tap.gain.value = level;
        side.pan.value = pan;
        bus.connect(delay).connect(roll).connect(tap).connect(side).connect(offline.destination);
      }
      function pan(node, t, len, from, to) {
        const stereo = offline.createStereoPanner();
        stereo.pan.setValueAtTime(from, t);
        stereo.pan.linearRampToValueAtTime(to, t + len);
        node.connect(stereo).connect(bus);
      }
      function play(key, t, gain, speed = 1, from = 0, to = from) {
        const src = offline.createBufferSource(),
          level = offline.createGain();
        src.buffer = bank[key];
        src.playbackRate.value = speed;
        level.gain.value = gain;
        src.connect(level);
        pan(level, t, src.buffer.duration / speed, from, to);
        src.start(t);
      }
      // Slide a passband through a separate region of a long noise buffer
      // for each moving layer. Equalise bandwidth so bass stays substantial.
      const noise = offline.createBuffer(1, rate * 4, rate);
      const mono = noise.getChannelData(0);
      for (let i = 0; i < mono.length; i++) mono[i] = 2 * Math.random() - 1;
      function sweep(t, len, lo, hi, strength, from = 0, to = from, peak = 0.45) {
        const src = offline.createBufferSource(),
          filter = offline.createBiquadFilter(),
          level = offline.createGain();
        src.buffer = noise;
        filter.type = 'bandpass';
        filter.Q.value = 0.89;
        filter.frequency.setValueAtTime(lo, t);
        filter.frequency.exponentialRampToValueAtTime(hi, t + len);
        const envelope = new Float32Array(129);
        for (let i = 0; i < envelope.length; i++) {
          const x = i / 128;
          const bell = x < peak ? smooth(x, 0, peak) : 1 - smooth(x, peak, 1);
          envelope[i] = strength * bell * sqrt(480 / (lo * (hi / lo) ** x));
        }
        level.gain.setValueCurveAtTime(envelope, t, len);
        src.connect(filter).connect(level);
        pan(level, t, len, from, to);
        src.start(t, Math.random() * (3.98 - len), len);
      }
      function seat(t, strength, side = 0, pitch = 1) {
        play('lock', t, strength, pitch, side);
        sweep(t + 0.033, 0.21, 222 * pitch, 64, 0.55 * strength, side, side * 0.4, 0.057);
      }
      function sheet(t, dir = 1, strength = 1) {
        play('sheet', t, strength, 0.92 + 0.1 * Math.random(), -0.52 * dir, 0.54 * dir);
        sweep(t, 0.28, 460, 1620, 0.23 * strength, -0.5 * dir, 0.4 * dir);
      }
      // 17 nested leaves travel in from the back and catch in order.
      cue(0, 'assembly');
      sweep(0, 1.42, 110, 740, 0.54, -0.58, 0.31, 0.51);
      sweep(0.01, 1.36, 940, 180, 0.42, 0.68, -0.58, 0.72);
      sweep(0.35, 1.29, 174, 52, 0.73, 0.02, 0.02, 0.8);
      for (let i = 0; i < 17; i++) {
        const u = i / 16,
          t = 0.75 + 0.52 * u,
          side = 0.59 - 0.075 * i;
        play('click', t, 1.36 + 0.56 * u, 1.29 - u * 0.49, side);
        sweep(0.04 + 0.029 * i, 0.48, 4600, 910, 0.055, side, -0.58 * side);
      }
      seat(1.286, 1.32, -0.06, 0.83);
      // Material changes travel across all of the leaves.
      for (const [t, pitch] of [
        [1.95, 1.16],
        [3.04, 1.04],
        [4.17, 0.91],
      ]) {
        cue(t, 'finish');
        seat(t, 1.2, 0.19, pitch);
        sweep(t + 0.02, 0.39, 940 * pitch, 210 * pitch, 0.42, 0.5, -0.4, 0.32);
        for (let i = 0; i < 17; i++)
          play('click', t + 0.036 + 0.011 * i, 0.4, 0.83 + i * 0.037, 0.49 - 0.061 * i);
      }
      cue(5.2, 'turn');
      play('click', 5.2, 1.94, 0.76, -0.02);
      sweep(5.31, 1.72, 152, 652, 0.4, -0.54, 0.56);
      sweep(5.34, 1.72, 1080, 2250, 0.14, -0.38, 0.76);
      sweep(7.03, 0.96, 780, 109, 0.52, 0.56, -0.39);
      sweep(7.15, 0.84, 1140, 416, 0.18, 0.76, -0.22);
      // Inverse smoothstep maps equal angular distances to the two eased sweeps.
      function ratchet(start, end, marks, sign) {
        for (let i = 0; i < marks; i++) {
          const u = (i + 0.5) / marks;
          const at = 0.5 - sin(Math.asin(1 - 2 * u) / 3);
          play(
            'click',
            start + at * (end - start),
            1.85 + Math.random() * 0.37,
            0.91 + 0.19 * Math.random(),
            sign * (u - 0.5),
          );
        }
      }
      ratchet(5.37, 6.99, 13, 1);
      ratchet(7.09, 7.91, 11, -1);
      seat(7.91, 0.73, -0.07);
      cue(8.35, 'fan');
      sweep(8.35, 1.71, 98, 412, 0.61, -0.3, 0.32, 0.49);
      sweep(8.64, 1.46, 1740, 338, 0.32, 0.48, -0.53, 0.61);
      for (let i = 0; i < 17; i++) {
        const u = i / 16;
        play('sheet', 8.55 + 1.27 * u, 0.53 + 0.26 * u, 1.17 - 0.26 * u, 0.27 - u * 0.54, u * 1.6 - 0.8);
      }
      seat(9.98, 0.93, 0, 0.91);
      cue(10.24, 'orbit');
      sweep(10.24, 1.26, 320, 77, 0.61, 0, 0.21);
      sweep(10.24, 1.32, 361, 2400, 0.4, -0.72, 0.72);
      for (let i = 0; i < 17; i++) {
        const angle = (i * PI) / 8;
        play(
          'sheet',
          10.3 + i * 0.052,
          0.68 + 0.23 * cos(angle),
          1 + 0.2 * sin(angle),
          0.61 * sin(angle),
          0.84 * sin(angle + 0.78),
        );
      }
      cue(11.6, 'stack');
      sweep(11.6, 1.14, 1460, 87, 0.66, 0.42, -0.33, 0.74);
      for (let i = 0; i < 17; i++) {
        const u = i / 16;
        play('sheet', 11.61 + 0.84 * (1 - (1 - u) ** 1.37), 0.58, 0.91 + u * 0.44, cos(i * PI) * 0.74, 0);
      }
      seat(12.54, 1.51, 0, 0.86);
      // The two in-page scrolls centre a new print about 90 ms after halfway.
      for (const t of [13.93, 15.48]) {
        cue(t, 'project');
        sheet(t - 0.08, 1, 1.27);
      }
      function panels(t, len, open) {
        cue(t, open ? 'separate' : 'assemble');
        const sign = open ? 1 : -1;
        sweep(t, len + 0.22, open ? 192 : 56, open ? 52 : 163, 0.79, 0, 0.12 * sign, open ? 0.17 : 0.72);
        sweep(t, len + 0.14, open ? 1670 : 220, open ? 203 : 1549, 0.38, -0.62 * sign, 0.56 * sign);
        sweep(t + 0.031, len + 0.16, open ? 1240 : 176, open ? 203 : 1880, 0.33, 0.62 * sign, -0.56 * sign);
        play('click', t, 2.1, 0.78);
        for (const [offset, side] of [
          [0.12, -0.67],
          [0.29, 0.52],
          [0.81, -0.43],
          [0.925, 0.36],
          [1, 0],
        ]) {
          seat(t + len * offset, offset === 1 ? 1.31 : 0.51, side * sign, 0.83 + 0.17 * offset);
        }
      }
      cue(16.5, 'Porsche');
      sheet(16.5);
      const carTime = (f) => 16.5 + (3.75 * f) / 7;
      panels(carTime(1.42), (3.75 * 0.88) / 7, true);
      panels(carTime(3.15), (3.75 * 1.21) / 7, false);
      sweep(19.05, 1.17, 83, 170, 0.43, -0.36, 0.42);
      cue(20.25, 'wind');
      sweep(20.08, 2.6, 381, 693, 0.31, -0.64, 0.52, 0.29);
      sweep(20.25, 1.96, 94, 163, 0.45, 0.16, -0.37, 0.27);
      sweep(20.25, 2.1, 1840, 939, 0.17, -0.5, -0.17, 0.57);
      const gust = 512 / fps;
      cue(gust, 'gust');
      sweep(gust, 1.56, 154, 62, 0.76, 0.25, -0.2, 0.16);
      sweep(gust, 1.59, 794, 163, 0.49, -0.42, 0.42, 0.23);
      sweep(gust + 0.09, 1.51, 1813, 372, 0.32, 0.42, -0.47, 0.26);
      for (let i = 0; i < 28; i++)
        sweep(
          gust + 0.1 + Math.random() * 1.04,
          0.05 + 0.17 * Math.random(),
          3420,
          1160,
          0.11,
          0.73 - Math.random() * 1.48,
        );
      cue(23, 'booking');
      sheet(22.88, -1);
      cue(567 / fps, 'select');
      seat(567 / fps, 1, -0.22, 1.16);
      cue(581 / fps, 'confirm');
      seat(581 / fps, 1.17, 0.24, 1.01);
      play('click', 583 / fps, 1.1, 0.8);
      const cut = 25,
        car = cut + 83 / fps;
      cue(cut, 'catalog');
      sheet(cut);
      for (const frame of [24, 42, 61]) {
        const t = cut + frame / fps;
        cue(t, 'card ' + frame);
        sheet(t);
        play('click', t + Math.log(2) / 10.4, 1.68, 0.92, 0.19);
      }
      cue(car, 'GT3');
      sheet(car, -1);
      sweep(car, 0.92, 250, 86, 0.33, 0.3, -0.23);
      panels(car + 26 / fps, 0.529, true);
      panels(car + 69 / fps, 0.534, false);
      const result = await offline.startRendering();
      const bytes = new Uint8Array(rate * seconds * 4),
        view = new DataView(bytes.buffer);
      const tracks = [result.getChannelData(0), result.getChannelData(1)];
      let peak = 0;
      for (let j = 0; j < tracks[0].length; j++) {
        const t = j / rate;
        const fade = smooth(t, 0, 0.062) * (1 - smooth(t, seconds - 0.18, seconds));
        for (const track of tracks) {
          track[j] = Math.tanh(2.9 * track[j]) * fade;
          peak = Math.max(peak, abs(track[j]));
        }
      }
      const trim = (32767 * 10 ** (-4.2 / 20)) / peak;
      for (let c = 0; c < 2; c++)
        for (let j = 0; j < tracks[c].length; j++)
          view.setInt16(4 * j + 2 * c, Math.round(tracks[c][j] * trim), true);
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
