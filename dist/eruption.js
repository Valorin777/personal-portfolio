import * as T from './three.module.min.js';
import { V, tau, clamp, smooth, mix, transfer } from './lacquer.js';
import { projection } from './projection.js';
import { breath } from './breath.js';
import { foley } from './kinetics.js?v=17.0.0';
import { loadTiger, tiger } from './tiger.js';
import { scoria } from './scoria.js';
import { inferno } from './inferno.js';
const { sin, cos, abs, pow, exp, PI } = Math;
const damp = (a, b, k, dt) => mix(a, b, 1 - exp(-k * dt));
const wrap = (k, n) => ((k % n) + n) % n;
const local = V(),
  rotation = new T.Quaternion(),
  scale = V(),
  q = new T.Quaternion(),
  rot = new T.Euler();
// One kinetic print per project. Its four corners, camber and vane
// markings are deformed on the GPU before the project comes into focus.
export async function mount(canvas, links, mode) {
  const front = mode === 'home',
    catalog = mode === 'work',
    about = mode === 'about',
    count = links.length;
  // The skin shader needs fragment derivatives. On legacy contexts
  // use the recorded jump instead of rendering a half-compiled tiger.
  const options = { alpha: true, antialias: true, powerPreference: 'high-performance' };
  const context = canvas.getContext('webgl2', options);
  if (!context) throw Error('WebGL 2 unavailable');
  const r = new T.WebGLRenderer({ canvas, context, ...options });
  const gl = r.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info');
  const lite =
    !!info && /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(28, 1, 0.05, 110),
    guardian = tiger(scene, lite, catalog, catalog ? null : await loadTiger());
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
  const mast = query('.identity'),
    hint = query('.hands');
  const planes = [];
  const originals = guardian.plates.slice();

  const player = projection();
  // Peel the prints away out of the smoke and lay them out in an arc.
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
    const ratio = Math.min(lite ? 0.8 : 1.52, devicePixelRatio, Math.sqrt((lite ? 355000 : 2050000) / w / h));
    r.setPixelRatio(ratio);
    r.setSize(w, h, false);
    camera.updateProjectionMatrix();
    wake();
  }

  const flip = new T.Quaternion(0, 1, 0, 0),
    dst = V(),
    size3 = V();
  const ash = catalog ? null : scoria(scene, lite);
  const flame = catalog ? null : breath(scene, lite);
  const vortex = catalog ? null : inferno(scene, lite);
  const cinders = catalog ? null : leafGold(scene);
  let arcPower = 0,
    pulse = 0,
    startTime =
      front && window.scrollY < 5 && !location.hash && !document.documentElement.hasAttribute('data-bypass')
        ? 0
        : -20;
  const skip = query('.skip-shot'),
    replay = query('.replay'),
    anchor = V(),
    ray = V();
  function endShot() {
    document.body.style.removeProperty('--curtain');
    startTime = -20;
    document.documentElement.removeAttribute('data-opening');
    if (skip) skip.hidden = true;
  }
  if (skip) {
    skip.onclick = endShot;
    replay.onclick = () => {
      if (state.progress > 0.3) return;
      document.documentElement.setAttribute('data-opening', '');
      document.documentElement.removeAttribute('data-bypass');
      startTime = 0;
      lastFlame = -100;
      time = 0;
      press = 0;
      px = py = x = y = 0;
      manualSpin = manualPitch = targetSpin = targetPitch = 0;
      skip.hidden = false;
      skip.focus({ preventScroll: true });
      wake();
    };
    if (startTime < 0) endShot();
    else document.documentElement.setAttribute('data-opening', '');
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') endShot();
    });
  }
  state.ignite = () => {
    if (time - lastFlame > 1.8) {
      endShot();
      lastFlame = time;
    }
  };
  function formation(p, t, dt) {
    if (
      startTime === 0 &&
      (document.documentElement.hasAttribute('data-bypass') || p > 0.015 || state.hold || lastFlame >= 0)
    )
      endShot();
    const age = t - lastFlame;
    const at = t - startTime;
    const entry = at < 2.48,
      initial = at < 4.96;
    if (at >= 4.96 && startTime === 0) endShot();

    const approach = smooth(at, 0, 2.1);
    const sweep = smooth(at, 3.82, 4.95);
    const flood = smooth(at, 1.924, 2.445),
      clear = smooth(at, 2.72, 3.96);
    const flare = smooth(at, 1.924, 2.05) * (1 - smooth(clear, 0.69, 1));
    const hold = smooth(press, 0.015, 1),
      escape = front ? smooth(p, 0.56, 1.22) : 0,
      exit = front ? smooth(p, 1.26, 2.16) : 0;
    const leap = front ? sin(PI * smooth(p, 0, 0.92)) : 0;
    const shot =
      smooth(age, 0.01, 0.46) * (1 - smooth(age, 1.11, 2.04)) * (1 - smooth(p, 0.1, 0.49)) * (1 - hold);
    const up = Math.max(hold, shot, leap);
    const biteIntro = entry ? smooth(at, 1.17, 1.75) : 0;
    const spark = entry ? smooth(at, 1.65, 1.99) : 0;
    const shotFire = smooth(age, 0.28, 0.479) * (1 - smooth(age, 1.06, 1.47)) * shot;
    const scrollFire = front ? smooth(p, 0.286, 0.428) * (1 - smooth(p, 0.55, 0.849)) : 0;
    arcPower = Math.max(spark, shotFire, scrollFire) * (1 - hold);
    const open = Math.max(biteIntro, shot, leap * 0.87, hold * 0.55 + 0.06 * hold * sin(t * 4.21));
    const kick = smooth(at, 1.08, 1.48);
    const stride = entry ? 1 - kick : 0;
    const jump = entry ? kick : Math.max(leap, shot);
    const runPhase = at * 13.2;
    const breath = 0.5 + 0.5 * sin(t * 2.731);
    const gait = entry ? runPhase : t * 2.68;
    const short = Math.min(1, aspect / 0.894);
    let size = portrait ? 6.9 * Math.pow(short, 0.374) : 7.52;
    let yaw = (portrait ? -0.736 : -0.985) + 0.11 * sin(t * 0.71) + x * 0.078;
    let angle = (portrait ? 0.62 : 0.816) - 0.156 * sin(t * 0.99) + x * 0.183;
    let pitch = -0.034 + 0.058 * cos(t * 1.83) - 0.15 * y;
    let roll = -0.014 + 0.031 * sin(t * 0.83);
    let lean = -0.036;
    let cx = portrait ? 0.478 : 0.476;
    let cy = portrait ? 0.366 : 0.314;
    let z = -0.6;
    let run = 0,
      level = -3.064;
    if (about) {
      size = portrait ? 6.57 * short ** 0.71 : 7.8;
      cx = portrait ? 0.48 : 0.734;
      cy = portrait ? 0.673 : 0.446;
      yaw = -0.66 + 0.132 * sin(t * 0.73);
      angle = 0.422 - 0.151 * sin(t * 1.22) + x * 0.16;
    }
    if (entry) {
      const lock = smooth(at, 0.26, 1.8);
      size = 3.78 * mix(0.83, 1, short);
      const rush = Math.min(at, 2.08);
      z = -10.64 + rush * 10.92 - 13.65 * Math.max(0, rush - 1.68) ** 2;
      run = at * 1.57;
      yaw = 0.23 * (1 - lock) + 0.053 * sin(runPhase - 0.44) * stride;
      angle = -yaw + 0.032 * sin(4.32 * t) * (1 - kick);
      lean = -0.08 * stride - 0.086 * kick;
      pitch = 0.231 * stride + 0.031 * kick - 0.057 * open;
      roll = 0.044 * sin(runPhase) * stride + 0.046 * sin(t * 3) * kick;
      cx = 0.5 - (portrait ? 0.074 : 0.137) * (1 - lock) + 0.012 * sin(runPhase) * stride;
      cy = 0.515 - 0.113 * sin(PI * smooth(at, 1.05, 1.93)) - 0.019 * kick - 0.197 * smooth(at, 1.49, 2.109);
      level -= 3.66 * smooth(at, 1.28, 1.99);
    } else {
      const moving = 1 - sweep;
      size *= 1 - moving * 0.075;
      yaw += moving * 0.52;
      angle -= moving * 0.31;
      cy += moving * 0.16;
      const backView = smooth(1 - cos(manualSpin), 0.36, 1.63) * hold;
      const zoom = mix(10.43 * pow(short, 0.74), 4.5 * short, backView);
      size = mix(size, zoom, up);
      cx = mix(cx, portrait ? 0.496 : 0.516, up);
      cy = mix(cy, 0.452, up);
      yaw = mix(yaw, -0.52, hold);
      angle = mix(angle, 0.43 + x * 0.243, hold);
      yaw = mix(yaw, 0.186, shot);
      yaw = mix(yaw, 0.68, leap);
      angle = mix(angle, -0.268, shot);
      angle = mix(angle, -0.911, leap);
      roll += 0.056 * leap - 0.047 * shot - 0.04 * hold;
      pitch = mix(pitch, -0.122, up);
      size = mix(size, portrait ? 3.57 * short ** 0.49 : 4.09, escape);
      cx = mix(cx, portrait ? 0.59 : 0.492, escape);
      cy = mix(cy, portrait ? 0.345 : 0.366, escape);
      yaw = mix(yaw, 1.317, escape);
      angle = mix(angle, -0.374, escape);
      pitch = mix(pitch, 0.069, escape);
      roll -= 0.153 * escape;
      yaw -= 0.41 * exit;
      lean -= 0.14 * exit;
      z += exit * 8.46;
      cy -= exit * 0.61;
      cx += exit * 1.04;
    }
    const land = smooth(p, 0.72, 1.023) * (1 - smooth(p, 1.32, 1.66));
    if (!entry) level = portrait ? -2.31 : -2.67;
    const distance = (depth - z) / depth;
    const dx = ((cx - 0.5) * spanX + (0.088 * x + 0.087 * sin(t * 1.01)) * (entry ? 0 : 1)) * distance;
    const dy =
      ((0.5 - cy) * span + (0.058 * cos(t * 2.71) + 0.056 * sin(t * 1.45) - 0.104 * y) * (entry ? 0 : 1)) *
      distance;
    const model = guardian.root;
    model.position.set(dx, dy, z);
    model.rotation.set(lean + manualPitch, yaw + manualSpin, roll, 'ZXY');
    model.scale.setScalar(size);
    model.visible = (entry || at > 3.72) && p < 2.16;
    if (model.visible) {
      const lid = entry ? 0 : 1 - smooth(Math.abs(((t + 3.29) % 4.31) - 2.15), 0, 0.136);
      guardian.animate(t, {
        yaw: angle,
        pitch,
        bite: open,
        heat: arcPower + open * 0.29,
        roll: 0.041 * sin(t * 1.91),
        gait,
        leap: Math.max(jump, exit),
        run: stride,
        walk: 0.45 + 0.55 * escape,
        beat: stride * sin(runPhase),
        blink: lid,
        breath,
      });
      if (entry || land > 0) {
        const lowest = Math.min(...guardian.paws.map((p) => p.y));
        const lift = (level - lowest - 0.022) * (entry ? 1 - smooth(at, 1.083, 1.398) : land);
        model.position.y += lift;
        guardian.mouth.y += lift;
        for (const paw of guardian.paws) paw.y += lift;
      }
    }
    const trail = entry || land > 0.6 ? guardian.paws.map((p) => (p.y <= level + 0.14 ? p : null)) : [];
    ash({ t, at, level, run, opacity: entry ? 1 - smooth(at, 1.48, 1.957) : land, contacts: trail });
    stage.style.setProperty('--mist', entry ? 0.22 : 1 - land * 0.68);
    pulse = breath;
    const mouth = guardian.mouth,
      dir = guardian.heading;
    anchor.copy(mouth);
    anchor.z -= depth;
    anchor.applyMatrix4(camera.projectionMatrix);
    const focusX = clamp(0.5 + 0.5 * anchor.x),
      focusY = clamp(0.5 - 0.5 * anchor.y);
    ray.copy(dir);
    if (entry) {
      ray.set(-mouth.x, -mouth.y, depth - mouth.z).normalize();
    }
    flame({
      origin: mouth,
      direction: ray,
      length: entry ? Math.min(3.2, (depth - mouth.z) * 0.84) : portrait ? 2.45 : 5.74,
      energy: arcPower,
      t,
      dt,
      scale: entry ? 0.87 : 1.04,
    });
    const tapTime = age - 0.53,
      tapPower = shotFire * smooth(tapTime, 0, 0.12) * (1 - smooth(tapTime, 0.86, 1.19));
    const pour = Math.max(flare, tapPower);
    vortex({
      t,
      energy: pour,
      fill: initial ? flood : smooth(tapTime, 0, 0.46),
      clear: initial ? clear : smooth(tapTime, 0.5, 1.15),
      x: initial ? mix(focusX, 0.5, flood) : focusX,
      y: initial ? mix(focusY, 0.5, smooth(at, 1.91, 2.11)) : focusY,
      aspect,
    });
    cinders(
      t,
      0,
      0.14,
      Math.max(span * 0.92, spanX * 0.94) / 5.9,
      1,
      p,
      Math.max(arcPower, up),
      portrait,
      about,
    );
    for (let i = 0; i < originals.length; i++) {
      const v = originals[i],
        s = i % 2 ? 1 : -1;
      v.pivot.position.set(
        (portrait ? 0 : -0.14 * spanX) + s * (i * 0.054 + 0.194),
        0.06 - i * 0.024 + 0.38 * cos(i * 0.53),
        -2.21,
      );
      v.pivot.rotation.set(0.5, 0.4 * s, s * 1.73 + i * 0.44);
      v.pivot.scale.setScalar(0.05);
      v.pivot.updateMatrixWorld();
    }
    if (mast) {
      mast.style.setProperty('--etch', smooth(at, 2.695, 3.258));
      mast.style.setProperty('--settle', sweep);
      mast.style.setProperty('--out', smooth(p, 0, 0.38));
      mast.style.setProperty('--press', Math.max(hold, shot));
    }
    const awake = initial ? smooth(at, 3.62, 4.94) : 1;
    stage.style.setProperty('--veil', smooth(at, 3.56, 3.72) * (1 - smooth(at, 3.786, 4.55)));
    stage.style.setProperty('--awake', awake);
    stage.style.setProperty('--focus', up);
    stage.style.setProperty('--flash', Math.max(arcPower, pour));
    stage.style.setProperty('--dusk', smooth(p, 1.76, 2.835));
    stage.style.setProperty('--soot', smooth(at, 2.38, 2.47) * (1 - smooth(at, 3.85, 5.04)));
    stage.style.setProperty(
      '--zoom',
      entry ? 1.06 + 0.263 * approach : 1.082 + 0.017 * sin(t * 0.811) + up * 0.072 + exit * 0.12,
    );
    stage.style.setProperty('--sky-pan', (entry ? (cx - 0.5) * -10 : 1.1 * x) + '%');
    stage.toggleAttribute('data-macro', up > 0.02);
    document.body.classList.toggle('darkroom', up > 0.53);
    if (hint) {
      hint.style.setProperty('--hold', press);
      hint.toggleAttribute('data-tap', !state.hold && press < 0.12 && age > 1.8 && (t - 4.9) % 8 < 3.96);
    }
    if (skip) skip.hidden = at > 2.16;
    stage.style.setProperty(
      '--smoke',
      front ? smooth(at, 4.05, 4.95) * (1 - smooth(p, 0, 0.4)) * (1 - up) : 0,
    );
    if (front && initial)
      document.body.style.setProperty('--curtain', smooth(at, 1.14, 1.76) * (1 - smooth(at, 3.71, 4.84)));
  }

  function unfold(p, t, spin, force) {
    const look = smooth(p, 2.26, 2.99);
    const n = state.selected.length;
    let showing = false;
    for (let i = 0; i < planes.length; i++) {
      const { v, mat, mesh, order } = planes[i];
      const j = state.selected.indexOf(i);
      const offset = v.t * 0.246;
      const travel = catalog ? 1 : smooth(p, 1.23 + offset, 1.79 + offset);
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

  let atGallery = false;
  function step(now) {
    id = 0;
    if (!running || !visible || document.hidden || document.querySelector('dialog[open]')) {
      last = 0;
      player.close();
      return;
    }
    const dt = last ? Math.min(startTime === 0 ? 0.112 : 0.06, (now - last) / 1000) : 1 / 60;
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
    if (!catalog && p < 2.95) formation(p, time, dt);
    else if (!catalog && !atGallery) {
      formation(2.95, time, dt);
      guardian.root.visible = false;
    }
    const target = catalog ? state.turn : Math.max(0, p - 3);
    atGallery = p >= 2.95;
    sound(p, target, state.hold, pulse, arcPower, startTime === 0 && time < 1.24 ? sin(time * 13.2) : null);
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
    if (!catalog) endShot();
    running = false;
    stage.classList.remove('rendered');
    stage.dispatchEvent(new Event('unsupported'));
  });
  state.pause = (stopped) => {
    running = !stopped;
    if (!running && !catalog) endShot();
    if (running) wake();
    else player.close();
  };
  resize();
  wake();
  return state;
}

// Embers spin in the updraft. Generate a folded
// kite once per leaf, then drive the tumbling motion in one draw call.
function leafGold(scene) {
  const geometry = new T.BufferGeometry(),
    ids = [],
    positions = [];
  for (let i = 0; i < 341; i++) {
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
    float size=(.006+.025*h*h)*(.5+u*.69)*(1.+m*.55);
    float radius=(1.74+1.91*u+.23*sin(t*.71+r*39.))*(1.+.42*m+.24*life.w);
    vec3 loc=vec3(cos(a)*radius*.64,sin(a)*radius*.53-.19,(h-.51)*5.+.44*cos(t+seed)+life.z*3.);
    vec2 major=vec2(-sin(a+.45*flutter),cos(a+.45*flutter));
    loc.xy+=size*(position.x*major*(1.+life.w*1.6)+position.y*vec2(major.y,-major.x)*flutter);
    loc.xy+=vec2(.17*flutter,.11*cos(t*1.9+seed));
    float flash=pow(abs(cos(twirl*.92-position.z*.52)),6.);
    vec3 pigment=mix(vec3(.69,.15,.035), vec3(.87,.64,.27),step(.28,r));
    pigment=mix(pigment,vec3(1.,.43,.04),.77*m);
    vec4 clip=projectionMatrix*modelViewMatrix*vec4(loc,1.);
    vec2 xy=clip.xy/clip.w;
    float safe=max(m, smoothstep(field.x,field.x+.14,xy.x)*(1.-smoothstep(field.y-.13,field.y,xy.y)));
    float alpha=(.46+.56*flash)*sin(3.141592*u)*field.z*safe;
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
