import * as T from './three.module.min.js';
import { V, tau, clamp, smooth, mix, transfer } from './plumage.js';
import { penumbra, projection } from './stream.js';
import { foley } from './kinetics.js';
import { swift } from './swift.js';
const { sin, cos, abs, exp, PI } = Math;
const damp = (a, b, k, dt) => mix(a, b, 1 - exp(-k * dt));
const wrap = (k, n) => ((k % n) + n) % n;
const local = V(),
  rotation = new T.Quaternion(),
  scale = V(),
  q = new T.Quaternion(),
  rot = new T.Euler();
// One touchable sheet per primary feather. Its four corners, camber and vane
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
    bird = swift(scene);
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
  const originals = bird.vanes.slice();
  const light = catalog || lite ? null : penumbra(scene, originals);
  const player = projection();
  // Rotate the planes from their own wrist positions to an array of variable radii.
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
    lastRoll = -11.2;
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
      time - lastRoll > 1.8
    )
      lastRoll = time;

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
  function formation(p, t, dt) {
    if (front && p < 0.01 && time - lastRoll > 18.6 && !drag && !state.hold) lastRoll = time;
    const loop = clamp((time - lastRoll) / 1.69);
    const roll = smooth(loop, 0.08, 0.91);
    const lift = sin(PI * loop) ** 2;
    const rush = lift * (1 - smooth(p, 0.02, 0.7)) * (1 - press);
    const leave = smooth(p, 0.07, 0.87),
      turn = smooth(p, 0.02, 1.14);
    const still = smooth(p, 0.39, 1.02),
      depart = smooth(p, 1.27, 1.94),
      sweep = smooth(p, 0.98, 1.71);
    const focus = smooth(press, 0.02, 1);
    const pose = clamp(smooth(press, 0.08, 1) + 0.77 * still * (1 - sweep));
    const grip = Math.max(press, still * (1 - depart));
    const entrance = smooth(t, -0.06, 1.4);
    const homeScale = portrait
      ? Math.min(spanX / 7.78, span / 12.88)
      : Math.min(span / (h < 530 ? 9.15 : 7.92), spanX / 12.14);
    const zoom = 1 + 0.16 * turn + 0.33 * Math.sin(depart * PI);
    const bob = 0.14 * sin(t * 2.52) + 0.07 * sin(t * 4.06);
    const aim = portrait ? 0.51 : 0.674;
    const ax = mix(aim, portrait ? 0.51 : 0.355, leave);
    const ay = mix(
      portrait ? (w <= 680 ? 0.61 : 0.579) : h < 530 ? 0.52 : 0.545,
      portrait ? 0.48 : 0.568,
      leave,
    );
    bird.beat(t, dt, {
      x: x * (1 - 0.82 * press),
      y: y * (1 - press),
      open: pose,
      hold: grip,
      tempo:
        (1 - 0.91 * press) * (1 - 0.88 * still * (1 - sweep)) +
        2.1 * (1 - entrance) +
        0.54 * depart +
        0.48 * rush,
      fan: leave,
    });
    const bank = 1 - entrance;
    origin.set(
      (ax - 0.5) * spanX + (-0.14 + 0.27 * x + 0.17 * sin(t * 1.79) + 1.14 * bank) * homeScale,
      (0.5 - ay) * span + (0.11 - 0.21 * y + bob - 1.02 * bank) * homeScale,
      (-1.3 * bank + 0.58 * sin(0.98 * t) - 0.5 * pose) * homeScale,
    );
    if (about) {
      origin.x = (portrait ? 0.03 : 0.335) * spanX;
      origin.y = (portrait ? -0.187 : -0.049) * span;
      origin.z = portrait ? 0.45 : 2.13;
    }
    origin.x = mix(origin.x, 0.055 * spanX, focus);
    origin.y = mix(origin.y, -0.034 * span, focus);
    origin.z = mix(origin.z, portrait ? 1.27 : 2.6, focus);
    origin.x += depart * depart * spanX * 1.48;
    origin.y += span * (0.32 * sin(depart * PI) - 0.18 * depart);
    origin.z += span * 0.12 * sin(depart * PI);
    origin.x += homeScale * rush * (portrait ? 0.42 : 1.04) * sin(tau * loop);
    origin.y -= homeScale * rush * 0.77 * cos(tau * loop);
    origin.z += rush * (portrait ? 0.62 : 1.44);
    bird.root.position.copy(origin);
    bird.root.rotation.set(
      -0.105 +
        tau * roll +
        0.148 * sin(t * 1.56) -
        0.16 * y +
        manualPitch +
        0.29 * sin(leave * PI) +
        0.9 * depart,
      0.48 +
        0.177 * cos(t * 1.45) +
        0.28 * x * (1 - focus) +
        (about ? -0.58 : 0) * (1 - focus) +
        manualSpin +
        0.27 * focus +
        0.95 * rush +
        turn * 2.52 +
        0.63 * depart -
        0.71 * bank,
      (about ? -0.28 : -0.49) +
        0.053 * sin(t * 2.7) +
        0.033 * y +
        0.81 * turn -
        0.13 * bank -
        0.47 * rush +
        0.48 * sin(depart * PI),
      'ZXY',
    );
    bird.root.scale.setScalar(
      homeScale *
        zoom *
        (1 - 0.18 * rush) *
        mix(about ? (portrait ? (w < 370 ? 0.782 : 0.999) : 1.55) : 1, portrait ? 0.99 : 1.28, focus) *
        (1 - 0.12 * bank) *
        (1 - 0.46 * depart),
    );
    bird.root.visible = p < 2.24 && !catalog;
    bird.root.updateMatrixWorld(true);
    if (ground) {
      ground.style.opacity = (about && !portrait ? 0 : 0.71 + 0.28 * sin(0.5 * t)) * (1 - sweep);
      ground.style.transform =
        'translate3d(' +
        ((ax - 0.5) * w + homeScale * w * 0.012 * x) +
        'px,0,0) scale(' +
        (1 - 0.16 * bob) +
        ')';
    }
    if (mast) {
      mast.style.setProperty('--out', smooth(p, 0, 0.62));
      mast.style.setProperty('--in', smooth(t, -0.69, 0.99));
      mast.style.setProperty('--press', press);
    }
    if (hint) {
      hint.style.setProperty('--hold', press);
      if (press > 0.001 || stage.hasAttribute('data-macro')) {
        stage.style.setProperty('--focus', focus);
        stage.toggleAttribute('data-macro', press > 0.002);
        document.body.classList.toggle('darkroom', focus > 0.57);
      }
    }
  }
  function unfold(p, t, spin, force) {
    const look = smooth(p, 2.26, 2.99);
    const n = state.selected.length;
    let showing = false;
    for (let i = 0; i < planes.length; i++) {
      const { v, mat, mesh, order } = planes[i];
      const j = state.selected.indexOf(i);
      const offset = (v.s > 0 ? v.t : 1 - v.t) * 0.24 + (v.s > 0 ? 0 : 0.065);
      const travel = catalog ? 1 : smooth(p, 1.055 + offset, 1.865 + offset);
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
      const radius = (portrait ? spanX : span) * (0.296 + 0.015 * sin(2 * b));
      const orbit = cos(b) * 0.6;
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
      local.x = mix(local.x, 0, smooth(p, 1.39, 1.94));
      local.y = mix(local.y, 0, smooth(p, 1.39, 1.94));
      mesh.position.copy(local).lerp(dst, f);
      mesh.position.z += arc * (2.5 + 0.65 * sin(i * 7));
      mesh.position.x += arc * (1.3 * cos(b) - 0.4);
      mesh.position.y += arc * (1.85 * sin(b) + 0.51);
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
        (portrait ? spanX : span) * 0.382,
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
    if (!catalog && p < 2.32) formation(p, time, dt);
    else if (bird.root.visible) {
      if (!catalog) formation(2.32, time, dt);
      bird.root.visible = false;
    }
    const target = catalog ? state.turn : Math.max(0, p - 3);
    sound(p, target, state.hold, bird.stroke, time - lastRoll < 1.64);
    const velocity = (target - previous) / Math.max(0.001, dt);
    previous = target;
    wind = damp(wind, clamp(velocity * 0.12, -1, 1), 6, dt);
    if (light) light(p, dt, press, bird.root.scale.x);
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
