// Short, non-looping excitations. A valve closing at slightly irregular intervals
// makes a rough throat sound when filtered by the moving jaw and chest cavities.
function textures(ctx) {
  const hz = 32000;
  const make = () => ctx.createBuffer(1, hz * 2.5, hz);
  const air = make(),
    throat = make(),
    bellow = make(),
    coals = make(),
    wind = make();
  const white = air.getChannelData(0),
    voice = throat.getChannelData(0),
    roar = bellow.getChannelData(0),
    sparks = coals.getChannelData(0),
    pressureWave = wind.getChannelData(0);
  let age = 0,
    period = 0,
    width = 0,
    pressure = 0,
    ember = 0,
    mean = 0,
    depth = 0,
    billow = 0,
    cycle = 0,
    glottis = 0,
    strength = 0,
    rumble = 0,
    turbulence = 0;
  for (let i = 0; i < white.length; i++) {
    const r = Math.random() * 2 - 1;
    white[i] = r;
    depth += (r - depth) * 0.064;
    billow += (depth - billow) * 0.028;
    pressureWave[i] = billow * 4.45;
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
    // A rougher, asymmetric glottal pulse train for the open-mouth roar.
    // Rising pressure speeds the first few hundred milliseconds, then falls away.
    if (++cycle >= glottis) {
      const seconds = i / hz;
      const stretch = Math.max(0, 1 - Math.abs(seconds - 0.218) / 0.54);
      glottis = hz * (0.0192 - 0.0097 * stretch) * (0.913 + Math.random() * 0.174);
      strength = 0.61 + 0.37 * Math.random();
      cycle = 0;
    }
    const phase = cycle / glottis;
    const flow =
      phase < 0.26
        ? Math.sin((Math.PI * phase) / 0.26) * 0.48
        : phase < 0.386
          ? -Math.sin((Math.PI * (phase - 0.26)) / 0.126)
          : 0;
    rumble += 0.36 * (strength * flow - rumble);
    roar[i] = rumble * (1 + turbulence * 0.75);
    if (Math.random() < 0.00155) ember = 0.25 + Math.random() * 0.75;
    sparks[i] = r * ember;
    ember *= 0.986;
  }
  return { air, throat, coals, wind, bellow };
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
    { pan = 0, q = 1, attack = 0.005, delay = 0, sustain = 0, fade = 0, send = sum } = {},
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
    if (fade > 0) env.gain.linearRampToValueAtTime(volume * 0.14, t + span - fade);
    env.gain.exponentialRampToValueAtTime(0.00001, t + span);
    src.connect(filter).connect(env);
    if (pan) {
      const loc = ctx.createStereoPanner();
      loc.pan.value = pan;
      env.connect(loc).connect(send);
    } else env.connect(send);
    sources.add(src);
    src.onended = () => sources.delete(src);
    src.start(t, clip === 'bellow' ? 0 : Math.random() * (src.buffer.duration - span) * 0.96, span);
  }
  function latch(pan = 0, k = 1, send = sum) {
    layer('air', 4350, 1300, 0.047, 0.21 * k, { send, pan, attack: 0.001, q: 2 });
    layer('air', 845, 184, 0.11, 0.44 * k, { send, pan, attack: 0.002, delay: 0.007 });
    layer('air', 2930, 2570, 0.18, 0.145 * k, { send, pan: -pan, q: 19, attack: 0.001, delay: 0.012 });
  }

  let voice,
    growlAt = 0,
    heldAt = 0;
  // A low inhalation when the face moves close. Extend the growl in overlapping
  // short breaths only while the renderer is active and the pointer stays down.
  function closeup(hold, breath, energy) {
    const now = ctx.currentTime;
    if (!hold) {
      if (!voice) return;
      voice.gain.setTargetAtTime(0, now, 0.046);
      voice = null;
      if (now - heldAt > 0.2 && energy < 0.015) {
        layer('air', 1150, 260, 0.48, 0.175, { attack: 0.032, sustain: 0.12, pan: -0.22, fade: 0.16 });
        layer('throat', 145, 73, 0.53, 0.215, { attack: 0.034, fade: 0.23 });
      }
      return;
    }
    if (!voice) {
      voice = ctx.createGain();
      voice.connect(sum);
      voice.gain.value = 0.5;
      heldAt = now;
      growlAt = now;
      layer('air', 225, 1320, 0.58, 0.245, {
        send: voice,
        attack: 0.16,
        sustain: 0.24,
        fade: 0.21,
        pan: 0.29,
      });
      layer('wind', 95, 213, 0.62, 0.44, { send: voice, attack: 0.1, fade: 0.26, pan: -0.21 });
    }
    voice.gain.setTargetAtTime((0.62 + 0.37 * breath) * (1 - 0.75 * energy), now, 0.075);
    if (now < growlAt) return;
    const roll = 0.97 + 0.06 * Math.random();
    growlAt = now + (1.17 + breath * 0.18) * roll;
    const low = { send: voice, attack: 0.26, sustain: 0.94, fade: 0.4 };
    layer('throat', 107 * roll, 72, 1.87, 0.39, { ...low, q: 1.75 });
    layer('throat', 312 + 113 * breath, 204, 1.56, 0.2, { ...low, q: 2.33, delay: 0.074, pan: -0.15 });
    layer('bellow', 177, 112, 1.63, 0.31, { ...low, delay: 0.08, q: 1.55 });
    layer('bellow', 408 + 63 * breath, 189, 1.37, 0.226, {
      send: voice,
      attack: 0.19,
      sustain: 0.64,
      fade: 0.33,
      delay: 0.023,
      q: 1.97,
      pan: 0.23,
    });
    layer('air', 615, 267, 1.74, 0.14, { ...low, delay: 0.1, pan: 0.3 });
    layer('air', 1433, 287, 0.66, 0.113, {
      send: voice,
      attack: 0.072,
      sustain: 0.14,
      fade: 0.23,
      delay: (0.82 + 0.114 * breath) * roll,
      pan: -0.27,
    });
  }
  let jet,
    armed = true,
    jetStart = -10;
  function breathe(energy, breathing) {
    const now = ctx.currentTime;
    // The full roar only fires on a new attack, even if a scroll holds the mouth open.
    if (energy < 0.015) armed = true;
    if (armed && energy > 0.025 && now - jetStart > 0.47) {
      armed = false;
      jetStart = now;
      jet = ctx.createGain();
      jet.gain.value = 0.28;
      jet.connect(sum);
      // Mouth opens, the chest catches, then the jet breaks up into hot eddies.
      layer('wind', 170, 54, 0.54, 0.56, { attack: 0.038, q: 0.88, fade: 0.27 });
      layer('throat', 176, 61, 1.23, 0.43, { attack: 0.075, sustain: 0.49, fade: 0.27, q: 1.04 });
      layer('bellow', 365, 178, 1.15, 0.86, { attack: 0.089, sustain: 0.36, fade: 0.39, pan: 0.17, q: 1.94 });
      layer('bellow', 863, 421, 0.91, 0.54, {
        attack: 0.19,
        sustain: 0.28,
        fade: 0.32,
        pan: -0.1,
        q: 1.56,
        delay: 0.025,
      });
      const fire = { attack: 0.131, sustain: 0.84, fade: 0.32, send: jet };
      layer('throat', 139 + 24 * breathing, 68, 1.48, 0.46, { ...fire, q: 1.63, delay: 0.06 });
      layer('air', 562, 176, 1.63, 0.55, { ...fire, q: 0.64, pan: -0.33, delay: 0.06 });
      layer('air', 1860, 441, 1.56, 0.22, { ...fire, pan: 0.38, q: 0.72, delay: 0.077 });
      // Let the dying flame decay independently of the closed jaw.
      layer('wind', 106, 53, 1.47, 0.34, { attack: 0.26, sustain: 0.79, fade: 0.21, delay: 0.22 });
      layer('air', 735, 307, 1.31, 0.27, { attack: 0.24, sustain: 0.68, fade: 0.19, delay: 0.38, pan: 0.24 });
      layer('coals', 4390, 1950, 1.54, 0.35, {
        attack: 0.22,
        sustain: 0.98,
        fade: 0.17,
        delay: 0.16,
        pan: -0.65,
      });
      layer('coals', 1910, 3600, 1.31, 0.34, {
        attack: 0.17,
        sustain: 0.83,
        fade: 0.12,
        delay: 0.39,
        pan: 0.72,
      });
    }
    if (jet) {
      jet.gain.setTargetAtTime(0.32 + 0.68 * energy, now, 0.055);
      if (now - jetStart > 1.69) jet = null;
    }
  }
  let lastWing = null,
    lastWingTime = 0,
    strokeAt = -1;
  function downstroke(wing, hold, energy) {
    const now = ctx.currentTime;
    if (lastWing !== null && wing !== null && lastWing > 0 && wing <= 0 && now - strokeAt > 0.265) {
      const speed = (lastWing - wing) / Math.max(0.006, now - lastWingTime);
      const power = (0.49 + 0.51 * Math.min(1, speed / 5)) * (hold ? 0.55 : 1) * (1 - 0.74 * energy);
      const skew = 0.86 + 0.16 * Math.random();
      strokeAt = now;
      // The leading edge pushes a packet of air. The two wingtips pass at
      // slightly different times, followed by turbulent air off the membrane.
      layer('wind', 169 * skew, 52, 0.71, 0.45 * power, {
        attack: 0.098,
        sustain: 0.143,
        fade: 0.29,
        q: 1.04,
      });
      layer('air', 715 * skew, 132, 0.48, 0.28 * power, { attack: 0.105, fade: 0.18, pan: -0.61, q: 0.78 });
      layer('air', 779 * skew, 118, 0.57, 0.29 * power, {
        attack: 0.076,
        delay: 0.038,
        fade: 0.22,
        pan: 0.61,
        q: 0.85,
      });
      layer('air', 1480, 342, 0.46, 0.115 * power, { attack: 0.032, delay: 0.102, fade: 0.19, pan: 0.21 });
    }
    lastWing = wing;
    lastWingTime = now;
  }
  return {
    latch,
    closeup,
    downstroke,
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
      voice = null;
      lastWing = null;
      strokeAt = -1;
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
  return (p, turn, hold, breathing = 0, blast = 0, wing = null) => {
    if (!enabled) return;
    fx.closeup(hold, breathing, blast);
    fx.downstroke(wing, hold, blast);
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
