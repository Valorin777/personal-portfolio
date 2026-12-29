// Short, non-looping excitations. A valve closing at slightly irregular intervals
// makes a rough throat sound when filtered by the moving jaw and chest cavities.
function textures(ctx) {
  const hz = 32000;
  const make = () => ctx.createBuffer(1, hz * 2, hz);
  const air = make(),
    throat = make(),
    coals = make();
  const white = air.getChannelData(0),
    voice = throat.getChannelData(0),
    sparks = coals.getChannelData(0);
  let age = 0,
    period = 0,
    width = 0,
    pressure = 0,
    ember = 0,
    mean = 0,
    turbulence = 0;
  for (let i = 0; i < white.length; i++) {
    const r = Math.random() * 2 - 1;
    white[i] = r;
    if (++age >= period) {
      age = 0;
      period = hz * (0.0105 + 0.006 * Math.random() + (0.004 * i) / white.length);
      width = period * (0.18 + 0.21 * Math.random());
      pressure = 0.56 + 0.44 * Math.random();
    }
    const a = age / width;
    const valve = a < 1 ? pressure * (1 - a * a) : 0;
    turbulence += (r - turbulence) * 0.13;
    mean += (valve - mean) * 0.005;
    voice[i] = valve - mean + turbulence * (0.27 + 1.6 * valve) + r * 0.07;
    if (Math.random() < 0.00155) ember = 0.25 + Math.random() * 0.75;
    sparks[i] = r * ember;
    ember *= 0.986;
  }
  return { air, throat, coals };
}

function engine(ctx) {
  const clips = textures(ctx);
  const sum = ctx.createGain(),
    soft = ctx.createWaveShaper(),
    out = ctx.createGain();
  // Bound the final signal even if gestures and a burst overlap.
  soft.curve = Float32Array.from({ length: 2049 }, (_, i) => 0.51 * Math.tanh((i / 1024 - 1) * 1.7));
  sum.connect(soft).connect(out).connect(ctx.destination);
  out.gain.value = 0;

  // Small staggered early reflections, no feedback or continuously running sources.
  const room = ctx.createBiquadFilter();
  room.type = 'lowpass';
  room.frequency.value = 2450;
  sum.connect(room);
  for (const [seconds, pan, level] of [
    [0.026, -0.75, 0.12],
    [0.043, 0.68, 0.1],
    [0.087, -0.13, 0.053],
  ]) {
    const echo = ctx.createDelay(0.1),
      loc = ctx.createStereoPanner(),
      send = ctx.createGain();
    echo.delayTime.value = seconds;
    loc.pan.value = pan;
    send.gain.value = level;
    room.connect(echo).connect(loc).connect(send).connect(soft);
  }
  const sources = new Set();
  function layer(
    clip,
    hz,
    end,
    span,
    volume,
    { pan = 0, q = 1, attack = 0.005, delay = 0, sustain = 0, send = sum } = {},
  ) {
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      env = ctx.createGain();
    src.buffer = clips[clip];
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(hz, t);
    filter.frequency.exponentialRampToValueAtTime(end, t + span);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + attack);
    if (sustain > attack) env.gain.linearRampToValueAtTime(volume * 0.82, t + sustain);
    env.gain.exponentialRampToValueAtTime(0.00001, t + span);
    src.connect(filter).connect(env);
    if (pan) {
      const loc = ctx.createStereoPanner();
      loc.pan.value = pan;
      env.connect(loc).connect(send);
    } else env.connect(send);
    sources.add(src);
    src.onended = () => sources.delete(src);
    src.start(t, Math.random() * (2 - span) * 0.96, span);
  }
  function latch(pan = 0, k = 1, send = sum) {
    layer('air', 4350, 1300, 0.047, 0.21 * k, { send, pan, attack: 0.001, q: 2 });
    layer('air', 845, 184, 0.11, 0.44 * k, { send, pan, attack: 0.002, delay: 0.007 });
    layer('air', 2930, 2570, 0.18, 0.145 * k, { send, pan: -pan, q: 19, attack: 0.001, delay: 0.012 });
  }
  let mechanism;
  function armour(open, breath) {
    // When the user releases early, mute clicks from the interrupted motion.
    mechanism?.gain.setTargetAtTime(0, ctx.currentTime, 0.018);
    const send = (mechanism = ctx.createGain());
    send.connect(sum);
    latch(-0.28, 0.88, send);
    layer('air', open ? 290 : 1980, open ? 1530 : 193, 0.68, 0.26, {
      send,
      q: 1.75,
      attack: 0.113,
      sustain: 0.27,
      pan: 0.23,
    });
    layer('throat', open ? 94 : 210, open ? 238 : 83, 0.69, 0.32 + 0.1 * breath, {
      send,
      q: 1.1,
      attack: 0.088,
      pan: -0.13,
    });
    for (let i = 0; i < 6; i++) {
      const delay = 0.035 + 0.016 * i + 0.008 * i * i;
      layer('air', 3270, 1580, 0.064, 0.125, {
        send,
        pan: (open ? 1 : -1) * (0.5 - i * 0.2),
        delay,
        q: 3,
        attack: 0.001,
      });
    }
    layer('throat', 166, 65, 0.24, 0.31, { send, attack: 0.007, delay: 0.36 });
    layer('air', 1540, 1280, 0.21, 0.23, { send, q: 16, attack: 0.002, delay: 0.365, pan: 0.4 });
  }
  let jet,
    armed = true,
    jetStart = -10;
  function breathe(energy, breathing) {
    const now = ctx.currentTime;
    // Parking the page halfway through a scroll-driven burst must not loop the roar.
    if (energy < 0.015) armed = true;
    if (armed && energy > 0.025 && !jet && now - jetStart > 0.42) {
      armed = false;
      jetStart = now;
      jet = ctx.createGain();
      jet.gain.value = 0;
      jet.connect(sum);
      // One short ignition shock, followed by a throat, jet and scattered embers.
      layer('throat', 224, 62, 0.44, 0.74, { attack: 0.026, q: 0.92 });
      layer('air', 1840, 260, 0.48, 0.48, { attack: 0.018, pan: -0.15 });
      const fire = { attack: 0.078, sustain: 1.02, send: jet };
      layer('throat', 126 + breathing * 21, 59, 1.76, 0.7, { ...fire, q: 1.42 });
      layer('throat', 548, 187, 1.62, 0.48, { ...fire, pan: 0.15, q: 2.1, delay: 0.008 });
      layer('air', 680, 174, 1.6, 0.47, { ...fire, pan: -0.37, q: 0.65 });
      layer('air', 2050, 650, 1.66, 0.25, { ...fire, pan: 0.51, q: 0.82, delay: 0.032 });
      layer('coals', 4850, 2100, 1.58, 0.33, { ...fire, pan: -0.54, delay: 0.08 });
      layer('coals', 2550, 980, 1.34, 0.33, { ...fire, pan: 0.72, delay: 0.117 });
    }
    if (!jet) return;
    const closed = energy < 0.015;
    jet.gain.setTargetAtTime(closed ? 0 : Math.min(1, energy * 1.14), now, closed ? 0.09 : 0.039);
    if (closed || now - jetStart > 1.92) jet = null;
  }
  return {
    latch,
    armour,
    breathe,
    on() {
      out.gain.cancelScheduledValues(ctx.currentTime);
      out.gain.setTargetAtTime(1, ctx.currentTime, 0.005);
      latch(0, 0.78);
    },
    off() {
      const now = ctx.currentTime;
      out.gain.setTargetAtTime(0, now, 0.008);
      for (const src of sources) src.stop(now + 0.045);
      jet = null;
      jetStart = -10;
      armed = true;
      mechanism = null;
    },
    slide(direction) {
      layer('air', 1350, 146, 0.37, 0.148, { attack: 0.058, pan: direction * 0.42, q: 0.98 });
    },
  };
}

export function foley(control) {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!control || !C) return () => {};
  let ctx,
    fx,
    enabled = false,
    pending = false,
    revision = 0,
    previous = null,
    held = false,
    lastCue = -1;
  control.hidden = false;
  function show(active) {
    enabled = active;
    control.setAttribute('aria-pressed', String(enabled));
    control.title = enabled ? 'Выключить звуковые эффекты' : 'Включить звуковые эффекты';
    control.setAttribute('aria-label', control.title);
  }
  function hush() {
    revision++;
    pending = false;
    fx?.off();
    previous = null;
    held = false;
    lastCue = -1;
    show(false);
  }
  control.onclick = async () => {
    if (enabled || pending) {
      hush();
      return;
    }
    const request = ++revision;
    pending = true;
    try {
      ctx ??= new C();
      await ctx.resume();
      if (request !== revision) return;
      fx ??= engine(ctx);
      pending = false;
      fx.on();
      show(true);
    } catch {
      if (request === revision) hush();
    }
  };
  show(false);
  document.addEventListener('motionchange', hush);
  window.addEventListener('pagehide', hush);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hush();
  });
  return (p, turn, hold, breathing = 0, blast = 0) => {
    if (!enabled) return;
    if (hold !== held) {
      fx.armour(hold, breathing);
      held = hold;
    }
    fx.breathe(blast, breathing);
    const gallery = p >= 2.7;
    const position = gallery ? 6 + Math.round(turn) : Math.round(p * 2);
    if (previous !== null && position !== previous && ctx.currentTime - lastCue > 0.103) {
      const direction = Math.sign(position - previous);
      fx.slide(direction);
      if (gallery || p > 1) fx.latch(direction * 0.22, gallery ? 0.76 : 0.5);
      lastCue = ctx.currentTime;
    }
    previous = position;
  };
}
