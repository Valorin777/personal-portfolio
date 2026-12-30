// Render the short contacts once. Playback only needs a source and a stereo pan.
function samples(ctx) {
  const rate = ctx.sampleRate;
  const make = (seconds) => ctx.createBuffer(1, Math.ceil(rate * seconds), rate);
  const { exp, sin, PI } = Math;
  function strike(buffer, offset, mass, level) {
    const data = buffer.getChannelData(0);
    const at = Math.round(offset * rate);
    for (let i = at; i < data.length; i++) {
      const t = (i - at) / rate;
      const angle = (2 * PI * t) / mass;
      // The spring, housing and catch decay at different rates.
      const knock = sin(angle * (195 + 180 * exp(-380 * t))) * exp(-91 * t);
      const catchNoise = (Math.random() - 0.5) * exp(-560 * t);
      const edge = 0.4 * sin(angle * 1132) * exp(-225 * t) + 0.2 * sin(angle * 3298) * exp(-140 * t);
      data[i] += level * (1 - exp(-6500 * t)) * (knock + edge + catchNoise);
    }
  }
  const click = make(0.073);
  strike(click, 0, 0.89, 0.046);
  const lock = make(0.123);
  strike(lock, 0, 0.78, 0.065);
  strike(lock, 0.041, 1.17, 0.146);
  strike(lock, 0.048, 0.92, 0.029);
  const sheet = make(0.259);
  const data = sheet.getChannelData(0);
  let low = 0,
    high = 0;
  for (let i = 0; i < data.length; i++) {
    const u = i / data.length;
    const x = 2 * Math.random() - 1;
    // Narrow the rustle as the sheet settles on the next detent.
    high += (x - high) * (1 - exp(-(23500 - 17200 * u) / rate));
    low += (x - low) * (1 - exp(-3000 / rate));
    const envelope = sin(PI * u) ** 2 * (1 + 0.18 * sin(u * 41));
    data[i] = (high - low) * envelope * 0.054;
  }
  strike(sheet, 0.166, 1.24, 0.087);
  return { click, lock, sheet };
}

export function dial(control) {
  const Context = window.AudioContext || window.webkitAudioContext;
  const noop = () => {};
  if (!control || !Context) {
    if (control) control.hidden = true;
    return { finish: noop, tick: noop, slide: noop };
  }
  let ctx, banks, bus, pending;
  const last = new Map();
  function show(on) {
    control.setAttribute('aria-pressed', String(on));
    control.title = on ? 'Выключить звуковые эффекты' : 'Включить звуковые эффекты';
    control.setAttribute('aria-label', control.title);
  }
  function off() {
    pending = null;
    if (bus) {
      const old = bus;
      old.gain.setTargetAtTime(0, ctx.currentTime, 0.003);
      setTimeout(() => old.disconnect(), 35);
      bus = null;
    }
    last.clear();
    show(false);
  }
  function play(key, interval, rate, from, to = from) {
    if (!bus || ctx.state !== 'running' || document.hidden) return;
    const now = ctx.currentTime;
    if (now - (last.get(key) ?? -1) < interval) return;
    last.set(key, now);
    const src = ctx.createBufferSource();
    src.buffer = banks[key];
    src.playbackRate.value = rate;
    const stereo = ctx.createStereoPanner();
    stereo.pan.setValueAtTime(from, now);
    stereo.pan.linearRampToValueAtTime(to, now + src.buffer.duration / rate);
    src.connect(stereo).connect(bus);
    src.start();
  }
  const api = {
    finish(i = 1) {
      play('lock', 0.085, [1.04, 0.91, 1.16][i] ?? 1, (i - 1) * 0.2);
    },
    tick(i = 0) {
      play('click', 0.065, 0.99 + 0.055 * Math.sin(i * 1.7), Math.sin(i * 0.41) * 0.28);
    },
    slide(i = 1) {
      const side = i < 0 ? -0.5 : 0.5;
      play('sheet', 0.16, 0.97 + Math.random() * 0.06, -side, side);
    },
  };
  control.hidden = false;
  show(false);
  control.onclick = async () => {
    if (bus || pending) return off();
    const request = (pending = Symbol());
    try {
      ctx ??= new Context();
      await ctx.resume();
      if (pending !== request) return;
      pending = null;
      banks ??= samples(ctx);
      bus = ctx.createGain();
      bus.connect(ctx.destination);
      show(true);
      api.finish();
    } catch {
      if (!pending || pending === request) off();
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) off();
  });
  document.addEventListener('motionchange', off);
  window.addEventListener('pagehide', off);
  return api;
}
