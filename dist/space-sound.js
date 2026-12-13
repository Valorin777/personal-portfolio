/* A little score for the six approaches. Nothing is allocated until the first tap. */
(() => {
  'use strict';
  const toggle = document.querySelector('button[data-sound]');
  const label = toggle?.querySelector('[data-sound-text]');
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!toggle || !label || !Context) return;
  toggle.hidden = false;

  // Voicings share tones so sustained notes can ring across cuts.
  const chords = [
    [35, 42, 50, 57, 64], [38, 45, 54, 59, 64],
    [31, 43, 50, 59, 66], [33, 40, 52, 59, 62],
    [40, 47, 55, 62, 66], [35, 42, 54, 62, 69]
  ];
  const hz = key => 440 * 2 ** ((key - 69) / 12);
  const random = () => Math.random() * 2 - 1;

  function score(ctx) {
    const gain = (to, amount) => {
      const node = ctx.createGain();
      node.gain.value = amount;
      node.connect(to);
      return node;
    };
    const stereo = (to, pan) => {
      const node = ctx.createStereoPanner();
      node.pan.value = pan;
      node.connect(to);
      return node;
    };
    const time = () => ctx.currentTime;
    function hold(param) {
      const now = time();
      const v = param.value;
      param.cancelScheduledValues(now);
      param.setValueAtTime(v, now);
    }
    const master = gain(ctx.destination, 0);
    const mix = gain(master, .72);
    const room = ctx.createConvolver();
    const rate = ctx.sampleRate;
    // Diffuse stereo reflections. The top end falls away faster than the body.
    const impulse = ctx.createBuffer(2, Math.floor(2.7 * rate), rate);
    const noise = ctx.createBuffer(2, rate * 2, rate);
    for (let side = 0; side < 2; side++) {
      const tail = impulse.getChannelData(side);
      const air = noise.getChannelData(side);
      for (let i = 0; i < air.length; i++) air[i] = random();
      let low = 0;
      for (let i = Math.floor(rate * .027); i < tail.length; i++) {
        const t = i / tail.length;
        low += (random() - low) * (.49 - .42 * t);
        tail[i] = low * (1 - t) ** 4;
      }
    }
    room.buffer = impulse;
    mix.connect(room);
    room.connect(gain(master, .31));

    function wave(partials) {
      return ctx.createPeriodicWave(new Float32Array(partials.length), Float32Array.from(partials));
    }
    const velvet = wave([0, 1, .27, .11, .047, .012]);
    const glass = wave([0, 1, .15, .09, .01, .006, .013]);
    const bed = gain(mix, .88);
    function drift(target, frequency, depth) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = frequency;
      lfo.connect(gain(target, depth));
      lfo.start();
    }
    drift(bed.gain, .062, .105);
    const voices = [...new Set(chords.flat())].map((key, index) => {
      const pan = key < 46 ? 0 : .58 * Math.sin(index * 2.4);
      const level = gain(stereo(bed, pan), 0);
      const voice = ctx.createOscillator();
      voice.setPeriodicWave(velvet);
      voice.frequency.value = hz(key);
      if (key >= 46) drift(voice.detune, .058 + .0029 * index, 2.6);
      voice.connect(level);
      voice.start();
      return { key, volume:level.gain };
    });

    // A very quiet stream of air. The envelope decays on the audio clock,
    // including after the last scroll event, with no animation loop.
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const wind = ctx.createBiquadFilter();
    wind.type = 'bandpass';
    wind.frequency.value = 180;
    wind.Q.value = .72;
    const air = gain(mix, .012);
    source.connect(wind);
    wind.connect(air);
    source.start();
    let lastWind = -1;
    function sweep(power, boost = false) {
      const now = time();
      if (!boost && now - lastWind < .034) return;
      lastWind = now + (boost ? .69 : 0);
      for (const [param, peak, rest] of [
        [wind.frequency, 180 + power * 840, 180],
        [air.gain, .012 + power * .138, .012]
      ]) {
        hold(param);
        param.setTargetAtTime(peak, now, boost ? .15 : .045);
        param.setTargetAtTime(rest, now + (boost ? .32 : .085), boost ? .48 : .19);
      }
    }
    function note(key, pan, volume, attack, length, delay = 0) {
      const start = time() + delay;
      const voice = ctx.createOscillator();
      voice.setPeriodicWave(glass);
      voice.frequency.value = hz(key);
      voice.detune.value = random() * 1.8;
      const envelope = gain(stereo(mix, pan), 0);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(volume, start + attack);
      envelope.gain.exponentialRampToValueAtTime(.00001, start + attack + length);
      voice.connect(envelope);
      voice.start(start);
      voice.stop(start + attack + length + .01);
    }
    let lastAccent = -1;
    function chord(index, entering = false) {
      const keys = chords[index];
      const now = time();
      for (const {key, volume} of voices) {
        const level = key < 46 ? .066 : key < 58 ? .047 : .031;
        hold(volume);
        volume.setTargetAtTime(keys.includes(key) ? level : 0, now, entering ? .42 : .67);
      }
      if (now - lastAccent < .42) return;
      note(keys[3] + 12, -.46, .028, .075, 2.8);
      note(keys[4] + 12, .43, .018, .18, 3.5, .21);
      lastAccent = now;
    }
    let lastBoost = -2;
    function boost(index) {
      if (time() - lastBoost < 1.1) return;
      lastBoost = lastAccent = time();
      sweep(1.48, true);
      chords[index].slice(1).forEach((key, i) => {
        note(key + 12, -.68 + i * .45, .046 - i * .006, .12, 3.6, i * .14);
      });
    }
    function tap(index, pan) {
      if (time() - lastAccent < .16) return;
      lastAccent = time();
      note(chords[index][2] + 24, pan, .024, .012, .69);
    }
    function glint(index) {
      const i = Math.random() < .5 ? 3 : 4;
      note(chords[index][i] + 12, .8 * random(), .013, .47, 4.7);
    }
    function fade(on) {
      hold(master.gain);
      master.gain.linearRampToValueAtTime(on ? .8 : 0, time() + (on ? .34 : .12));
    }
    return {ctx, chord, tap, boost, sweep, glint, fade};
  }

  let sound, enabled = false, away = false, index = 0, revision = 0;
  let accentTimer, suspendTimer, previousY, previousTime;
  const active = () => enabled && !away && !document.hidden;
  function paint(value) {
    enabled = value;
    toggle.setAttribute('aria-pressed', String(value));
    label.textContent = value ? 'Звук вкл' : 'Звук выкл';
  }
  function ornament() {
    accentTimer = setTimeout(() => {
      if (!active()) return;
      sound.glint(index);
      ornament();
    }, 7500 + Math.random() * 8000);
  }
  async function sync() {
    const token = ++revision;
    clearTimeout(accentTimer);
    clearTimeout(suspendTimer);
    if (!active()) {
      if (!sound) return;
      sound.fade(false);
      const suspend = () => sound.ctx.suspend().catch(() => {});
      if (away || document.hidden) suspend();
      else suspendTimer = setTimeout(suspend, 155);
      return;
    }
    try {
      if (!sound) {
        const ctx = new Context({latencyHint:'interactive'});
        try { sound = score(ctx); }
        catch (error) { ctx.close().catch(() => {}); throw error; }
      }
      await sound.ctx.resume();
      if (revision !== token || !active()) return;
      previousY = scrollY;
      previousTime = performance.now();
      sound.chord(index, true);
      sound.fade(true);
      ornament();
    } catch {
      if (revision === token) paint(false);
    }
  }

  toggle.addEventListener('click', () => { paint(!enabled); sync(); });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => { away = true; sync(); });
  window.addEventListener('pageshow', () => {
    if (away) { away = false; sync(); }
  });
  document.addEventListener('flight:change', event => {
    const next = event.detail?.index;
    if (!Number.isInteger(next) || !chords[next] || index === next) return;
    index = next;
    if (active()) sound?.chord(index);
  });
  document.addEventListener('flight:boost', () => { if (active()) sound?.boost(index); });
  document.addEventListener('click', event => {
    if (!active() || toggle.contains(event.target) || !event.target.closest('button,a')) return;
    const pan = event.detail ? (event.clientX / innerWidth - .5) * 1.2 : 0;
    sound?.tap(index, pan);
  });
  window.addEventListener('scroll', () => {
    if (!active() || !sound || previousTime === undefined) return;
    const now = performance.now();
    const speed = Math.abs(scrollY - previousY) / Math.max(8, now - previousTime);
    previousTime = now;
    previousY = scrollY;
    sound.sweep(Math.min(1, speed / 2.6));
  }, {passive:true});
})();
