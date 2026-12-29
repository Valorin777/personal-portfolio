import * as T from './three.module.min.js';
import { V, tau, clamp, smooth, mix, transfer } from './lacquer.js';
import { projection } from './projection.js';
import { breath } from './breath.js';
import { foley } from './kinetics.js?v=15.0.2';
import { dragon } from './dragon.js';
const { sin, cos, abs, exp, PI } = Math;
const damp = (a, b, k, dt) => mix(a, b, 1 - exp(-k * dt));
const wrap = (k, n) => ((k % n) + n) % n;
const local = V(),
  rotation = new T.Quaternion(),
  scale = V(),
  q = new T.Quaternion(),
  rot = new T.Euler();
// One kinetic print per armoured scale. Its four corners, camber and vane
// markings are deformed on the GPU before the project comes into focus.
export function mount(canvas, links, mode) {
  const front = mode === 'home',
    catalog = mode === 'work',
    about = mode === 'about',
    count = links.length;
  const r = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  const gl = r.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info');
  const lite =
    !!info && /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(28, 1, 0.05, 110),
    guardian = dragon(scene, lite, catalog);
  const loader = new T.TextureLoader(),
    atlas = new Map();
  let visible = true,
    running = true,
    id = 0,
    time = 0,
    last = 0,
    px = 0,
    py = 0,
    x = 0,
    y = 0;
  let w,
    h,
    aspect,
    portrait,
    depth = 14,
    span = 0,
    spanX = 0;
  const stage = canvas.parentElement;
  const state = { progress: 0, turn: 0, hold: false, selected: [] };
  const query = (s) => stage.querySelector(s);
  const ground = query('.ground'),
    mast = query('.identity'),
    hint = query('.hands');
  const planes = [];
  const originals = guardian.plates.slice();

  const player = projection();
  // Rotate the planes from their own vertebrae to an array of variable radii.
  links.forEach((link, i) => {
    const v = originals[i],
      mat = transfer(null),
      mesh = new T.Mesh(v.m.geometry, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mat.uniforms.type.value = i;
    scene.add(mesh);
    planes.push({ mesh, v, mat, link, order: i });
    const source = link.dataset.plate;
    const load = () => {
      if (atlas.has(source)) return;
      const tex = loader.load(source, () => {
        mat.uniforms.ink.value = tex;
        wake();
      });
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      atlas.set(source, tex);
    };
    if (i < 3 || catalog) load();
    else window.setTimeout(load, 130 + i * 48);
  });
  const stageObserver = new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (visible) wake();
      else player.close();
    },
    { rootMargin: '150px' },
  );
  stageObserver.observe(canvas);
  let targetPitch = 0,
    targetSpin = 0,
    manualSpin = 0,
    manualPitch = 0,
    press = 0,
    wind = 0,
    previous = 0;
  let drag = null,
    lastFlame = -100;
  const sound = foley(document.querySelector('.audio'));
  function start(e) {
    if (
      e.target.closest('a,button:not(.brake),summary') ||
      catalog ||
      state.progress > 0.92 ||
      e.button !== 0
    )
      return;
    stage.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, a: targetSpin, b: targetPitch, at: performance.now() };
  }
  function release(event) {
    if (!drag) return;
    if (
      event?.type === 'pointerup' &&
      performance.now() - drag.at < 250 &&
      Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8 &&
      time - lastFlame > 1.8
    )
      lastFlame = time;

    drag = null;
    state.hold = false;
    targetSpin = Math.round(targetSpin / tau) * tau;
    targetPitch = 0;
  }
  stage.addEventListener('pointerdown', start);
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('lostpointercapture', release);
  window.addEventListener('blur', release);
  stage.addEventListener(
    'pointermove',
    (e) => {
      const rect = stage.getBoundingClientRect();
      px = clamp((2 * (e.clientX - rect.left)) / w - 1, -1, 1);
      py = clamp((2 * (e.clientY - rect.top)) / h - 1, -1, 1);
      if (drag) {
        targetSpin = drag.a + ((e.clientX - drag.x) * tau) / Math.max(300, w * 0.72);
        targetPitch = clamp(drag.b + (1.4 * (e.clientY - drag.y)) / h, -0.78, 0.78);
      }
    },
    { passive: true },
  );
  stage.addEventListener('pointerleave', () => {
    px = py = 0;
  });
  function resize() {
    w = stage.clientWidth;
    h = stage.clientHeight;
    if (!w || !h) return;
    aspect = w / h;
    portrait = aspect < 1.04;
    camera.aspect = aspect;
    camera.position.z = depth;
    span = 2 * depth * Math.tan((14 * PI) / 180);
    spanX = span * aspect;
    const ratio = Math.min(lite ? 0.8 : 1.75, devicePixelRatio, Math.sqrt((lite ? 345000 : 3200000) / w / h));
    r.setPixelRatio(ratio);
    r.setSize(w, h, false);
    camera.updateProjectionMatrix();
    wake();
  }

  const flip = new T.Quaternion(0, 1, 0, 0),
    origin = V(),
    dst = V(),
    size3 = V();
  const mouth = V(),
    heading = V(),
    pivot = V(),
    clearance = V();
  const flame = catalog ? null : breath(scene, lite);
  const leaves = catalog ? null : leafGold(scene);
  let arcPower = 0,
    pulse = 0,
    displayed = false;
  state.ignite = () => {
    if (time - lastFlame > 1.8) lastFlame = time;
  };
  const solar = query('.eclipse');
  function formation(p, t, dt) {
    if (front && p < 0.01 && time > 7.3 && !drag && !state.hold && !displayed) lastFlame = t;
    if (lastFlame >= 0 || p > 0.13 || state.hold) displayed = true;
    const age = time - lastFlame;
    const hold = smooth(press, 0.02, 1);
    const rise = 1 - smooth(t, -0.4, 1.76);
    const escape = front ? smooth(p, 0.06, 0.69) : 0;
    const crown = front ? smooth(p, 0.52, 1.13) : 0;
    const coil = front ? smooth(p, 0.89, 1.64) : 0;
    const exit = smooth(p, 1.72, 2.39);
    const rush = (1 - smooth(front ? p : 0, 0.09, 0.46)) * (1 - smooth(press, 0.02, 0.56));
    const lunge = smooth(age, 0, 0.42) * (1 - smooth(age, 0.92, 1.85)) * rush;
    const taste = smooth(age, 0.04, 0.32) * (1 - smooth(age, 1.01, 1.65)) * rush;
    const blaze = smooth(age, 0.276, 0.457) * (1 - smooth(age, 0.97, 1.417)) * rush;
    const scrollBurst = front ? smooth(p, 0.269, 0.44) * (1 - smooth(p, 0.513, 0.692)) : 0;
    const snap = front ? smooth(p, 0.207, 0.406) * (1 - smooth(p, 0.506, 0.883)) : 0;
    const close = front ? sin(PI * smooth(p, 0.1, 0.888)) : 0;
    arcPower = Math.max(blaze, scrollBurst) * (1 - hold);
    const bite = Math.max(taste, snap, hold * 0.55 + 0.08 * hold * sin(t * 2.7));
    const shade = Math.max(hold, lunge * 0.98, close * 0.92);
    const around = smooth(-sin(manualSpin), 0.37, 0.99) * hold;
    const cameraLocked = Math.max(hold, close * 0.57, lunge * 0.57);
    const eyeX = x * (1 - cameraLocked),
      eyeY = y * (1 - cameraLocked);
    const gaze = 0.612 + 0.192 * sin(t * 1.72) - eyeX * 0.51;
    const roarAngle = portrait ? 1.13 : 0.56;
    pulse = guardian.animate(t, { x: eyeX, y: eyeY, shot: arcPower, bite, open: hold, coil, arrival: rise });
    guardian.head.rotation.y = mix(mix(gaze, roarAngle, lunge), 1.06, close) + 0.286 * coil;
    guardian.head.rotation.x += 0.108 * hold;
    guardian.head.rotation.z += 0.07 + 0.24 * lunge + 0.08 * close;
    const base = portrait
      ? Math.min(spanX / 8.14, span / 13.32)
      : Math.min(span / (h < 530 ? 9.14 : 7.76), spanX / 13.25);
    const target = portrait ? (w <= 680 ? 0.601 : 0.578) : 0.51;
    const initialX = portrait ? 0.496 : 0.69;
    const scale = base * (1 - 0.18 * rise);
    const wide = portrait ? Math.min(spanX / 7.98, span / 9.93) : span / 8.14;
    const center = about ? (portrait ? 0.46 : 0.738) : initialX;
    const ax = mix(mix(center, portrait ? 0.516 : 0.391, escape), 0.5, smooth(p, 1.19, 1.69));
    const ay = mix(about && portrait ? 0.643 : target, 0.53, escape);
    origin.set(
      (ax - 0.5) * spanX + (0.088 * sin(t * 1.7) + 0.164 * x) * scale,
      (0.5 - ay) * span + (0.067 * cos(t * 2.56) - 0.142 * y) * scale,
      0.25 * sin(0.987 * t),
    );
    const zMove = 1.19 * close + 0.656 * lunge;
    const size = mix(scale, wide, coil) * (1 + exit ** 3 * 3.65);
    const normalZoom = about ? (portrait ? 0.85 : 1.51) : 1;
    const inspectZoom = (portrait ? 1.51 : 1.66) - around * 0.635;
    const power = Math.max(hold, close * 0.65);
    const zoom = mix(normalZoom, inspectZoom, power) + lunge * 0.072;
    guardian.root.scale.setScalar(size * zoom);
    guardian.root.rotation.set(
      -0.031 + 0.134 * sin(t * 0.959) - 0.093 * y + manualPitch + 0.275 * close + 0.112 * coil,
      0.034 + 0.112 * cos(t * 1.17) + manualSpin + 0.347 * close - 0.39 * rise + 0.154 * coil,
      -0.039 + 0.04 * sin(t * 1.353) + 0.025 * y + 0.77 * crown - 1.42 * coil - 0.21 * rise + 1.93 * exit,
      'ZXY',
    );
    // Rotate about the skull in close-up, then fly the camera through the coil.
    pivot
      .copy(guardian.head.position)
      .multiplyScalar(size * zoom)
      .applyQuaternion(guardian.root.quaternion);
    const lock = (about ? Math.max(0.84, hold) : cameraLocked) * (1 - 0.74 * around);
    const hx = about ? (portrait ? 0.479 : 0.751) : mix(0.5, portrait ? 0.566 : 0.634, lunge);
    const hy = about ? (portrait ? 0.642 : 0.506) : mix(0.49, portrait ? 0.512 : 0.409, lunge);
    origin.x = mix(origin.x, 0, around);
    origin.y = mix(origin.y, 0, around);
    origin.x = mix(origin.x, (mix(hx, 0.5, hold) - 0.5) * spanX - pivot.x, lock);
    origin.y = mix(origin.y, (0.5 - mix(hy, 0.48, hold)) * span - pivot.y, lock);
    origin.z = mix(origin.z, 1.68 - pivot.z, lock) + zMove * 0.29 - 2.43 * rise;
    // Keep the outside edge of each whisker clear of the type in perspective.
    if (!portrait && p < 0.45 && shade < 0.85) {
      const left = ((about ? 0.445 : 0.409) - 0.5) * spanX;
      const stay = (1 - smooth(shade, 0.05, 0.85)) * (1 - smooth(p, 0, 0.26));
      let lift = 0;
      for (let side = -1; side <= 1; side += 2) {
        clearance
          .set(-1.79, -0.32, 0.66 * side)
          .multiplyScalar(guardian.head.scale.x)
          .applyQuaternion(guardian.head.quaternion)
          .add(guardian.head.position)
          .multiplyScalar(size * zoom)
          .applyQuaternion(guardian.root.quaternion)
          .add(origin);
        lift = Math.max(lift, left * (1 - clearance.z / depth) - clearance.x);
      }
      origin.x += lift * stay;
    }
    guardian.root.position.copy(origin);
    guardian.root.visible = !catalog && p < 2.39;
    guardian.root.updateMatrixWorld(true);
    mouth.set(-0.94, -0.148 - 0.29 * bite, 0).applyMatrix4(guardian.head.matrixWorld);
    heading.set(-1, -0.314, 0).transformDirection(guardian.head.matrixWorld);
    guardian.mat.uniforms.forge.value.copy(mouth);
    guardian.mat.uniforms.forge.value.z -= depth;
    flame({
      origin: mouth,
      direction: heading,
      length: (portrait ? 3.89 : 5.27) * scale,
      energy: arcPower,
      t,
      dt,
      scale: Math.min(size, 1.4) * zoom,
    });
    leaves(
      t,
      (ax - 0.5) * spanX,
      (0.5 - ay) * span,
      mix(scale, wide, coil),
      shade,
      p,
      arcPower,
      portrait,
      about,
    );
    if (ground) {
      ground.style.opacity = (about && !portrait ? 0 : 0.68) * (1 - escape) * (1 - shade);
      ground.style.transform =
        'translate3d(' +
        ((ax - 0.5) * w + scale * w * 0.011 * x) +
        'px,0,0) scale(' +
        (1 - 0.071 * sin(t * 2.11)) +
        ')';
    }
    if (mast) {
      mast.style.setProperty('--out', smooth(p, 0, 0.434));
      mast.style.setProperty('--in', smooth(t, -0.783, 0.84));
      mast.style.setProperty('--press', Math.max(press, lunge));
    }
    stage.style.setProperty('--focus', shade);
    stage.style.setProperty('--flash', arcPower);
    stage.toggleAttribute('data-macro', shade > 0.001);
    document.body.classList.toggle('darkroom', shade > 0.53);
    if (hint) {
      hint.style.setProperty('--hold', press);
      hint.toggleAttribute('data-tap', !state.hold && press < 0.12 && age > 1.8 && t % 8 < 3.96);
    }
    if (solar) {
      const shift = about && portrait ? 0.661 : ay;
      solar.style.transform =
        'translate3d(' +
        ((ax - 0.5) * w + scale * w * 0.007 * x) +
        'px,' +
        ((shift - 0.5) * h - 0.042 * h) +
        'px,0) scale(' +
        (1 + 0.038 * sin(0.7 * t)) * (0.96 + coil * 0.3 - 0.37 * rise) +
        ')';
      solar.style.opacity = (1 - smooth(p, 1.49, 2.395)) * (1 - 0.68 * shade);
    }
  }

  function unfold(p, t, spin, force) {
    const look = smooth(p, 2.26, 2.99);
    const n = state.selected.length;
    let showing = false;
    for (let i = 0; i < planes.length; i++) {
      const { v, mat, mesh, order } = planes[i];
      const j = state.selected.indexOf(i);
      const offset = v.t * 0.246;
      const travel = catalog ? 1 : smooth(p, 1.122 + offset, 1.777 + offset);
      const arrange = catalog ? 1 : smooth(p, 2.025 + offset, 2.435 + offset);
      v.m.visible = travel <= 0;
      mesh.visible = travel > 0 && j !== -1;
      if (!mesh.visible) continue;
      const d = catalog ? wrap(j - spin + n / 2, n) - n / 2 : j - spin;
      const dist = abs(d),
        side = Math.sign(d);
      const ease = 1 - smooth(dist, 0, 1);
      if (look > 0.999 && dist > 4.5) {
        mesh.visible = false;
        continue;
      }
      const b = (i / count) * tau - 0.88 + 2.44 * (1 - smooth(p, 1.43, 2.82)) + 0.085 * sin(t);
      const radius = (portrait ? spanX : span) * (0.135 + 0.161 * smooth(p, 1.68, 2.38) + 0.015 * sin(2 * b));
      const orbit = cos(b) * 0.53;
      const oa = V(radius * cos(b), radius * sin(b) + 0.15, orbit - 0.7);
      const bend = (1 - ease) * side;
      const distance = portrait
        ? Math.min(spanX * 0.894, span * 0.537)
        : Math.min(spanX * 0.555, span * 1.06);
      const cx = portrait ? 0 : spanX * 0.119;
      const cy = portrait ? (catalog ? 0.873 : 1.02) : 0;
      const fadeIn = catalog ? smooth(t, 0.05 + dist * 0.055, 1.04 + dist * 0.04) : 1;
      const stretch = portrait ? 0.67 : 1;
      const incoming = 1 - exp(-dist * 0.95);
      const past = d < 0 ? smooth(dist, 0, 1.5) : 0;
      const stationX =
        cx + distance * (d < 0 ? -0.128 * sin(3.2 * dist) + 0.58 * past : incoming * 0.98 + 0.074 * dist);
      const stationY = cy + (d < 0 ? -0.33 * past : Math.min(0.48, 0.16 * dist)) + 0.095 * y * ease;
      const stationZ = -dist * 1.14 - past * 3.2 + ease * 0.38 + (1 - fadeIn) * -3;
      const drift = smooth(p, 2.31, 3);
      const toward = catalog ? fadeIn : drift;
      if (catalog) oa.z -= 4.2;
      dst.set(mix(oa.x, stationX, toward), mix(oa.y, stationY, toward), mix(oa.z, stationZ, toward));
      const f = clamp(travel);
      const arc = 4 * f * (1 - f);
      v.pivot.matrixWorld.decompose(local, rotation, scale);
      // A reflection is carried on local z instead of crossing zero width.
      if (scale.x < 0) {
        rotation.multiply(flip);
        scale.x *= -1;
        scale.z *= -1;
      }

      mesh.position.copy(local).lerp(dst, f);
      mesh.position.z += arc * (2.5 + 0.65 * sin(i * 7));
      mesh.position.x += arc * (0.92 * cos(b));
      mesh.position.y += arc * (0.74 * sin(b) + 0.03);
      const ry = mix(0.41 * sin(b), 0.19 * ease - 0.98 * bend + 0.09 * x * ease, toward);
      const rz = mix(b + 0.84, -0.047 - 0.105 * bend + 0.029 * x * ease, toward);
      q.setFromEuler(
        rot.set(
          mix(0.52 + 0.06 * sin(b), -0.09 * ease - 0.13 * bend + 0.09 * y * ease, toward) + arc * 0.58,
          ry,
          rz,
          'ZYX',
        ),
      );
      mesh.quaternion.copy(rotation).slerp(q, f);
      const width = mix(
        (portrait ? spanX : span) * (0.192 + 0.191 * smooth(p, 1.75, 2.31)),
        distance * (0.85 + 0.15 * ease - 0.13 * past),
        toward,
      );
      size3.setScalar(width / 1.6);
      mesh.scale.copy(scale).lerp(size3, f);
      const un = mat.uniforms;
      un.focus.value = toward * ease;
      un.cursor.value.set(x, y);
      un.motion.value = 0;
      if (dist < 0.5 && toward > 0.52) {
        showing = true;
        player.update(planes[i].link.dataset.card, un, smooth(ease, 0.5, 0.98) * smooth(toward, 0.6, 0.98));
      }
      un.phase.value = t;
      un.forge.value.set(0, 0, -12.1);
      un.heat.value = smooth(p, 1.1, 1.76) * (1 - smooth(p, 1.87, 2.34));
      un.flatness.value = travel;
      un.reveal.value = mat.uniforms.ink.value ? arrange : 0;
      un.warp.value =
        (0.58 - 0.44 * ease + 0.21 * sin(b)) * stretch +
        0.09 * cos(t * 1.82 + i) +
        force * 0.19 +
        2.3 * sin(past * PI);
      un.shear.value = (0.056 * sin(t * 0.71 + i) + 0.22 * force) * (0.24 + 0.76 * (1 - ease));
    }
    if (!showing) player.close();
  }
  state.selected = links.map((_, i) => i);

  function step(now) {
    id = 0;
    if (!running || !visible || document.hidden || document.querySelector('dialog[open]')) {
      last = 0;
      player.close();
      return;
    }
    const dt = last ? Math.min(0.06, (now - last) / 1000) : 1 / 60;
    last = now;
    time += dt;
    x = damp(x, px, 5, dt);
    y = damp(y, py, 5, dt);
    if (state.progress > 0.92 && drag) release();
    if (drag && (performance.now() - drag.at > 112 || Math.abs(targetSpin - drag.a) > 0.05))
      state.hold = true;
    press = damp(press, state.hold ? 1 : 0, state.hold ? 3.5 : 5.7, dt);
    manualSpin = damp(manualSpin, targetSpin, 7.2, dt);
    manualPitch = damp(manualPitch, targetPitch, 7.2, dt);
    const p = catalog ? 3 : state.progress;
    if (!catalog && p < 2.39) formation(p, time, dt);
    else if (guardian.root.visible) {
      if (!catalog) formation(2.39, time, dt);
      guardian.root.visible = false;
    }
    const target = catalog ? state.turn : Math.max(0, p - 3);
    sound(p, target, state.hold, pulse, arcPower);
    const velocity = (target - previous) / Math.max(0.001, dt);
    previous = target;
    wind = damp(wind, clamp(velocity * 0.12, -1, 1), 6, dt);

    if (planes.length) unfold(p, time, target, wind);

    if (front && time < 0.1 && p < 1 && planes[0]) {
      const warm = planes[0].mesh;
      warm.position.x = 100;
      warm.visible = true;
    }
    r.render(scene, camera);
    stage.classList.add('rendered');
    wake();
  }
  function wake() {
    if (!id && running && visible) id = requestAnimationFrame(step);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  document.addEventListener('visibilitychange', wake);
  document.addEventListener('reelstate', wake);
  addEventListener('pageshow', wake);
  canvas.addEventListener('webglcontextlost', () => {
    running = false;
    stage.classList.remove('rendered');
    stage.dispatchEvent(new Event('unsupported'));
  });
  state.pause = (stopped) => {
    running = !stopped;
    if (running) wake();
    else player.close();
  };
  resize();
  wake();
  return state;
}

// Slivers of gold leaf travel in a vortex around the sun. Generate a folded
// kite once per leaf, then drive the tumbling motion in one draw call.
function leafGold(scene) {
  const geometry = new T.BufferGeometry(),
    ids = [],
    positions = [];
  for (let i = 0; i < 148; i++) {
    const a = [-1, 0, 0],
      b = [1, 0, 0],
      c = [0.15, 0.42, 1],
      d = [0.1, -0.38, -1];
    positions.push(...a, ...b, ...c, ...a, ...b, ...d);
    for (let n = 0; n < 6; n++) ids.push(i);
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('seed', new T.Float32BufferAttribute(ids, 1));
  const uniforms = { life: { value: new T.Vector4() }, field: { value: new T.Vector4() } };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms,
    vertexShader: `
  uniform vec4 life,field;attribute float seed;
  varying vec4 tone;
  float noise1D(float n){return fract(sin(n*43.1452)*3622.5412);}
  void main(){
    float t=life.x, m=life.y;
    float r=noise1D(seed),s=noise1D(123.+seed),h=noise1D(seed+7.86);
    float t0=t*(.032+.046*h);
    float u=fract(t0+r);
    float a=6.283185*(s+.38*u-.74*life.z)-.25*t0;
    float twirl=t*(1.9+r)+r*130.;
    float flutter=sin(twirl+cos(a*3.));
    float size=(.009+.047*h*h)*(.5+u*.69)*(1.+m*.55);
    float radius=(1.74+1.91*u+.23*sin(t*.71+r*39.))*(1.+.42*m+.24*life.w);
    vec3 loc=vec3(cos(a)*radius,sin(a)*radius*.87-.07,(h-.51)*5.+.44*cos(t+seed)+life.z*3.);
    vec2 major=vec2(-sin(a+.45*flutter),cos(a+.45*flutter));
    loc.xy+=size*(position.x*major*(1.+life.w*1.6)+position.y*vec2(major.y,-major.x)*flutter);
    loc.xy+=vec2(.17*flutter,.11*cos(t*1.9+seed));
    float flash=pow(abs(cos(twirl*.92-position.z*.52)),6.);
    vec3 pigment=mix(vec3(.69,.15,.035), vec3(.87,.64,.27),step(.28,r));
    pigment=mix(pigment,vec3(1.,.43,.04),.77*m);
    vec4 clip=projectionMatrix*modelViewMatrix*vec4(loc,1.);
    vec2 xy=clip.xy/clip.w;
    float safe=max(m, smoothstep(field.x,field.x+.14,xy.x)*(1.-smoothstep(field.y-.13,field.y,xy.y)));
    float alpha=(.36+.59*flash)*sin(3.141592*u)*field.z*safe;
    tone=vec4(mix(pigment,vec3(1.,.97,.78),flash*.89),alpha);
    gl_Position=clip;
  }`,
    fragmentShader: `varying vec4 tone; void main(){gl_FragColor=tone;}`,
  });
  const leaf = new T.Mesh(geometry, material);
  leaf.frustumCulled = false;
  leaf.renderOrder = 1;
  scene.add(leaf);
  return (time, ax, ay, z, shade, p, arc, portrait, about) => {
    leaf.visible = p < 2.39;
    leaf.position.set(ax, ay, 0.21);
    leaf.scale.setScalar(z);
    uniforms.life.value.set(time, shade, smooth(p, 1.04, 2.38), arc);
    uniforms.field.value.set(
      portrait || p > 0.4 ? -1.4 : about ? -0.129 : -0.22,
      portrait && p < 0.4 ? 0.356 : 0.88,
      (1 - smooth(p, 2.03, 2.39)) * (0.69 + 0.31 * shade),
      0,
    );
  };
}
