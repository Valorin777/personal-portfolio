// Broad, uneven vocal-fold pulses feed a moving set of chest, throat and
// muzzle resonances. Both the close growl and the full snarl are finite takes.
function catVoice(buffer, open) {
  const hz = buffer.sampleRate,
    samples = buffer.getChannelData(0);
  const modes = new Float64Array(5 * 5);
  function tune(index, centre, width, gain) {
    const radius = Math.exp((-Math.PI * width) / hz),
      j = 5 * index;
    modes[j] = 2 * radius * Math.cos((2 * Math.PI * centre) / hz);
    modes[j + 1] = -radius * radius;
    modes[j + 2] = (1 - radius) * gain;
  }
  let cycle = 1,
    step = 0,
    power = 0,
    split = 0,
    rasp = 0,
    turbulence = 0;
  let harsh = 0,
    prev = 0,
    prev2 = 0,
    jaw = 0,
    pitch = 0,
    vowel = 0;
  for (let i = 0; i < samples.length; i++) {
    if (!(i % 32)) {
      const t = i / hz;
      // The jaw opens sharply, catches on the breath and gradually closes.
      const rise = Math.min(1, t * 7.72);
      jaw = open ? rise * Math.max(0, 1 - Math.max(0, t - 0.284) * 1.027) : 0;
      vowel = jaw * (0.91 + 0.09 * Math.sin(t * 19)) + 0.065 * Math.sin(t * 9.5);
      pitch = (open ? 39 : 28) + 45 * jaw + 4 * Math.sin(t * 13.4) + 2 * Math.sin(t * 28);
      tune(0, 88 + 19 * vowel, 66, 1.28);
      tune(1, 202 + 168 * vowel, 95, 1.63);
      tune(2, 567 + 265 * vowel, 152, 1.68);
      tune(3, 1180 + 573 * vowel, 231, 1.11);
      tune(4, 1950 - 163 * vowel, 387, 0.88);
    }
    const noise = Math.random() * 2 - 1;
    turbulence += (noise - turbulence) * 0.35;
    if (cycle >= 1) {
      cycle -= 1;
      split = 1 - split;
      harsh += 0.24 * (Math.random() - 0.5 - harsh);
      step = ((pitch * (1 + harsh)) / hz) * (0.747 + 0.483 * Math.random() + split * 0.039);
      power = (1 + 1.66 * harsh) * (0.51 + 0.49 * Math.random()) * (1 - split * (0.26 + 0.24 * jaw));
    }
    const a = cycle;
    cycle += step;
    const flow =
      a < 0.36
        ? 0.53 * Math.sin((a * Math.PI) / 0.36)
        : a < 0.47
          ? -1.72 * Math.sin(((a - 0.36) * Math.PI) / 0.11)
          : 0;
    const edge = Math.max(0, 1 - Math.abs(a - 0.405) * 4.9);
    rasp += 0.66 * ((flow + (turbulence + noise * 0.3) * (0.49 + 3.8 * edge)) * power - rasp);
    const pulse = rasp - prev2;
    prev2 = prev;
    prev = rasp;
    let sample = 0;
    for (let j = 0; j < modes.length; j += 5) {
      const y = modes[j] * modes[j + 3] + modes[j + 1] * modes[j + 4] + modes[j + 2] * pulse;
      modes[j + 4] = modes[j + 3];
      modes[j + 3] = y;
      sample += y;
    }
    samples[i] = Math.tanh(sample * (open ? 1.26 : 1.54));
  }
}

function textures(ctx) {
  const hz = 32000;
  const make = () => ctx.createBuffer(1, hz * 2.5, hz);
  const air = make(),
    throat = make(),
    bellow = make(),
    coals = make(),
    wind = make();
  const white = air.getChannelData(0),
    sparks = coals.getChannelData(0),
    pressureWave = wind.getChannelData(0);
  let ember = 0,
    depth = 0,
    billow = 0;
  for (let i = 0; i < white.length; i++) {
    const r = Math.random() * 2 - 1;
    white[i] = r;
    depth += (r - depth) * 0.064;
    billow += (depth - billow) * 0.028;
    pressureWave[i] = billow * 4.45;
    if (Math.random() < 0.00155) ember = 0.25 + Math.random() * 0.75;
    sparks[i] = r * ember;
    ember *= 0.986;
  }
  catVoice(throat, false);
  catVoice(bellow, true);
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
  function closeup(hold, breath, energy) {
    const now = ctx.currentTime;
    if (!hold) {
      if (!voice) return;
      voice.gain.setTargetAtTime(0, now, 0.071);
      voice = null;
      if (now - heldAt > 0.22 && energy < 0.015) {
        // A short double chuff through the nose as the muzzle retreats.
        for (const delay of [0, 0.119]) {
          layer('air', 1250, 316, 0.31, 0.178, {
            attack: 0.017,
            delay,
            fade: 0.153,
            pan: delay ? 0.15 : -0.14,
          });
          layer('throat', 228, 87, 0.27, 0.165, { attack: 0.019, delay, fade: 0.143, q: 0.68 });
        }
      }
      return;
    }
    if (!voice) {
      voice = ctx.createGain();
      voice.connect(sum);
      voice.gain.value = 0.52;
      heldAt = now;
      growlAt = now;
      layer('air', 230, 1290, 0.51, 0.223, {
        send: voice,
        attack: 0.18,
        sustain: 0.24,
        fade: 0.201,
        pan: 0.3,
      });
      layer('wind', 78, 186, 0.54, 0.39, { send: voice, attack: 0.149, fade: 0.28, pan: -0.19 });
    }
    voice.gain.setTargetAtTime((0.65 + 0.35 * breath) * (1 - 0.75 * energy), now, 0.075);
    if (now < growlAt) return;
    const roll = 0.95 + 0.1 * Math.random();
    growlAt = now + (1.29 + 0.19 * breath) * roll;
    const low = { send: voice, attack: 0.23, sustain: 1.04, fade: 0.44 };
    layer('throat', 268 * roll, 118, 1.86, 0.55, { ...low, q: 0.37 });
    layer('throat', 490 + 85 * breath, 174, 1.63, 0.28, { ...low, q: 1.31, delay: 0.096, pan: -0.24 });
    layer('air', 711, 257, 1.82, 0.104, { ...low, delay: 0.116, pan: 0.32 });
    layer('air', 1089, 341, 0.59, 0.104, {
      send: voice,
      attack: 0.081,
      sustain: 0.169,
      fade: 0.23,
      delay: 0.913 * roll,
      pan: -0.27,
    });
  }
  let heat,
    armed = true,
    roarAt = -10;
  function breathe(energy, breathing) {
    const now = ctx.currentTime;
    if (energy < 0.015) armed = true;
    if (armed && energy > 0.025 && now - roarAt > 0.47) {
      armed = false;
      roarAt = now;
      heat = ctx.createGain();
      heat.gain.value = 0.31;
      heat.connect(sum);
      // The first rasp cuts through the flash. Growl tails off into the chest.
      layer('bellow', 636, 256, 1.65, 0.81, { attack: 0.116, sustain: 0.704, fade: 0.282, q: 0.155 });
      layer('bellow', 470, 137, 1.67, 0.156, {
        delay: 0.161,
        attack: 0.119,
        sustain: 0.536,
        fade: 0.391,
        q: 0.58,
        pan: -0.54,
      });
      layer('bellow', 540, 151, 1.77, 0.119, {
        delay: 0.222,
        attack: 0.156,
        sustain: 0.618,
        fade: 0.491,
        q: 0.61,
        pan: 0.61,
      });
      layer('throat', 197, 83, 1.64, 0.44, { attack: 0.076, sustain: 0.732, fade: 0.29, q: 0.78 });
      layer('air', 1267, 328, 1.19, 0.145, { attack: 0.154, sustain: 0.432, fade: 0.332, pan: -0.21 });
      layer('throat', 346, 103, 0.714, 0.405, {
        delay: 0.97,
        attack: 0.135,
        sustain: 0.351,
        fade: 0.216,
        q: 0.53,
      });
      // Flash and heat race across the two flanks independently.
      layer('wind', 162, 46, 0.71, 0.63, {
        delay: 0.214,
        attack: 0.021,
        sustain: 0.142,
        fade: 0.263,
        q: 0.89,
      });
      layer('air', 1730, 174, 0.655, 0.239, {
        delay: 0.22,
        attack: 0.043,
        sustain: 0.096,
        fade: 0.268,
        pan: 0.23,
        q: 0.66,
      });
      layer('wind', 134 + 31 * breathing, 62, 1.41, 0.26, {
        send: heat,
        delay: 0.172,
        attack: 0.103,
        sustain: 0.54,
        fade: 0.26,
      });
      layer('air', 668, 215, 1.63, 0.24, {
        send: heat,
        attack: 0.141,
        sustain: 0.671,
        fade: 0.386,
        pan: -0.38,
        q: 0.65,
      });
      layer('air', 862, 241, 1.65, 0.115, {
        delay: 0.794,
        attack: 0.23,
        sustain: 0.52,
        fade: 0.43,
        pan: 0.19,
      });
      layer('coals', 3610, 1640, 1.71, 0.223, {
        delay: 0.85,
        attack: 0.193,
        sustain: 0.624,
        fade: 0.371,
        pan: 0.314,
      });
      layer('coals', 4530, 1690, 1.62, 0.254, {
        delay: 0.06,
        attack: 0.191,
        sustain: 0.741,
        fade: 0.21,
        pan: -0.71,
      });
      layer('coals', 2670, 3670, 1.377, 0.255, {
        delay: 0.31,
        attack: 0.149,
        sustain: 0.786,
        fade: 0.162,
        pan: 0.69,
      });
    }
    if (heat) {
      heat.gain.setTargetAtTime(0.32 + 0.68 * energy, now, 0.051);
      if (now - roarAt > 1.69) heat = null;
    }
  }

  // The sixth argument is sin(stride phase); alternate fore and hind contacts.
  // Leave it null while airborne or stationary. Quietly re-arm after a skip.
  let lastBeat = null,
    stride = 0,
    contactAt = -1;
  function downstroke(beat, hold, energy) {
    const now = ctx.currentTime;
    const hit =
      lastBeat !== null && beat !== null && ((lastBeat > 0 && beat <= 0) || (lastBeat < 0 && beat >= 0));
    lastBeat = beat;
    if (beat === null) {
      stride = 0;
      return;
    }
    if (!hit || hold || now - contactAt < 0.112) return;
    contactAt = now;
    const fore = beat <= 0,
      side = fore ? -0.32 : 0.32;
    const weight = (0.48 + 0.13 * Math.min(4, stride++)) * (fore ? 1 : 0.79) * (1 - 0.53 * energy);
    const pair = 0.052 + 0.026 * Math.random();
    for (const [delay, pan, gain] of [
      [0, side, weight],
      [pair, -side, weight * 0.71],
    ]) {
      const skew = 0.91 + 0.17 * Math.random();
      layer('wind', 133 * skew, 44, 0.42, 0.78 * gain, {
        delay,
        pan: pan * 0.52,
        attack: 0.006,
        sustain: 0.022,
        fade: 0.231,
        q: 1.14,
      });
      layer('wind', 265 * skew, 105, 0.225, 0.41 * gain, { delay, pan, attack: 0.003, fade: 0.141, q: 1.35 });
      layer('air', 1223 * skew, 247, 0.16, 0.342 * gain, { delay, pan, attack: 0.003, fade: 0.108, q: 0.68 });
      layer('air', 640 * skew, 1900, 0.254, 0.129 * gain, {
        delay: delay + 0.036,
        pan,
        attack: 0.046,
        fade: 0.137,
      });
      layer('coals', 2720 * skew, 1470, 0.246, 0.46 * gain, {
        delay: delay + 0.016,
        pan,
        attack: 0.009,
        fade: 0.13,
      });
    }
    if (stride === 5) {
      layer('wind', 86, 164, 0.617, 0.42, { attack: 0.25, fade: 0.207, pan: 0.15 });
      layer('air', 230, 1450, 0.683, 0.223, { attack: 0.416, fade: 0.192, pan: -0.24 });
    }
    return fore ? 'forepaws' : 'hind paws';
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
      heat = null;
      roarAt = -10;
      armed = true;
      voice = null;
      lastBeat = null;
      stride = 0;
      contactAt = -1;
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
