// Filtered noise, transient clicks and a short rotor rush. All envelopes take
// their intensity and timing from the physical interaction. No autoplay.
export function foley(control) {
  let ctx,
    noise,
    gain,
    enabled = false,
    prior = 0,
    previous = 0,
    previousHold = false,
    previousBeat = 0;
  const C = window.AudioContext || window.webkitAudioContext;
  if (!control || !C) return () => {};
  control.hidden = false;
  function air(hz, end, span, volume, attack = 0.07, q = 0.75, delay = 0) {
    const t = ctx.currentTime + delay;
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      env = ctx.createGain();
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(hz, t);
    filter.frequency.exponentialRampToValueAtTime(end, t + span);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + span * attack);
    env.gain.exponentialRampToValueAtTime(0.00001, t + span);
    source.connect(filter).connect(env).connect(gain);
    source.start(t, Math.random() * 0.55, span);
  }
  function click() {
    air(3750, 660, 0.043, 0.115, 0.015, 2);
    air(332, 96, 0.099, 0.31, 0.05, 1.3, 0.008);
    air(6800, 2670, 0.045, 0.059, 0.03, 3, 0.017);
  }
  function hush() {
    enabled = false;
    if (ctx) gain.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    control.setAttribute('aria-pressed', 'false');
    control.title = 'Включить звуковые эффекты';
    control.setAttribute('aria-label', control.title);
  }
  control.onclick = async () => {
    if (enabled) {
      hush();
      return;
    }
    try {
      if (!ctx) {
        ctx = new C();
        gain = ctx.createGain();
        gain.connect(ctx.destination);
        noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      await ctx.resume();
      enabled = true;
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.value = 0.67;
      control.setAttribute('aria-pressed', 'true');
      control.title = 'Выключить звуковые эффекты';
      control.setAttribute('aria-label', control.title);
      click();
    } catch {
      hush();
    }
  };
  hush();
  document.addEventListener('motionchange', hush);
  window.addEventListener('pagehide', hush);
  return (p, turn, hold, beat, roll) => {
    if (!enabled) return;
    if (hold !== previousHold) {
      click();
      air(hold ? 240 : 1620, hold ? 1910 : 165, 0.59, 0.19, 0.28);
      for (let i = 1; i <= 5; i++) air(3700, 1020, 0.023, 0.082, 0.04, 1.6, 0.02 * i * i);
      previousHold = hold;
    }
    if (beat !== previousBeat && !hold && p < 1.6) {
      air(roll ? 1740 : 910, 140, roll ? 0.43 : 0.275, roll ? 0.145 : 0.065, 0.23, 1.15);
      previousBeat = beat;
    }
    if (Math.floor(turn + 0.5) !== previous && p > 2.65) click();
    previous = Math.floor(turn + 0.5);
    if (prior !== Math.floor(p * 2) && p > 0 && p < 3) {
      air(2170, 194, 0.37, 0.13, 0.22);
      if (p > 1 && p < 2.6) air(4600, 2380, 0.046, 0.09, 0.04, 1.51);
    }
    prior = Math.floor(p * 2);
  };
}
