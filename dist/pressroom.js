import * as T from './three.module.min.js';
import { V, tau, clamp, smooth, mix, transfer } from './prints.js';
import { projection } from './projection.js';
import { dial } from './dial.js';
import { sculpture } from './alloy.js';
const { sin, cos, abs, pow, exp, PI } = Math;
const damp = (a, b, k, dt) => mix(a, b, 1 - exp(-k * dt));
const wrap = (k, n) => ((k % n) + n) % n;
export async function mount(canvas, links, page) {
  const front = page === 'home',
    catalog = page === 'work',
    about = page === 'about',
    count = links.length;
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
    mark = catalog ? null : sculpture(scene);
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
  const state = { progress: 0, turn: 0, selected: [] };
  const sound = dial(document.querySelector('.audio'));
  const planes = [];
  const player = projection();
  const g = new T.PlaneGeometry(1.6, 1, 32, 14);
  links.forEach((link, i) => {
    const mat = transfer(null),
      mesh = new T.Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mat.uniforms.type.value = { 'last-wind': 1, rusjet: 2, 'one-zaabeel': 4 }[link.dataset.card] || 0;
    scene.add(mesh);
    planes.push({ mesh, mat, link });
    const source = link.dataset.plate;
    const load = () => {
      if (atlas.has(source)) return;
      const tex = loader.load(source, () => {
        mat.uniforms.ink.value = tex;
        if (mark) mark.leaves[i].material.uniforms.sheet.value = tex;
        wake();
      });
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      atlas.set(source, tex);
    };
    if (i < 3 || catalog || scrollY > 0) load();
    else window.setTimeout(load, 45 + i * 21);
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
  let spin = 0,
    pitch = 0,
    turn = 0,
    tilt = 0,
    drag = null,
    mode = 1,
    selectedAt = -10,
    lastTarget = 0,
    wind = 0,
    notch = 0;
  let entered = false;
  const switches = Array.from(stage.querySelectorAll('[data-finish]'));
  function choose(i) {
    mode = i;
    selectedAt = time;
    switches.forEach((b, k) => b.setAttribute('aria-pressed', String(k === mode)));
    stage.dataset.tone = mode;
    sound.finish(mode);
    wake();
  }
  switches.forEach((b, i) => (b.onclick = () => choose(i)));
  function release(e) {
    if (!drag) return;
    const dx = e ? e.clientX - drag.x : 0;
    stage.removeAttribute('data-dragging');
    if (e && e.type === 'pointerup') {
      if (Math.hypot(dx, e.clientY - drag.y) < 5) choose((mode + 1) % 3);
      else spin += clamp(drag.v, -0.6, 0.6) * 1.6;
    }
    drag = null;
  }
  stage.addEventListener('pointerdown', (e) => {
    if (catalog || state.progress > 0.62 || e.button !== 0 || !e.isPrimary || e.target.closest('a,button'))
      return;
    drag = { x: e.clientX, y: e.clientY, a: spin, b: pitch, v: 0, stamp: e.timeStamp };
    stage.setPointerCapture(e.pointerId);
    stage.setAttribute('data-dragging', '');
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    stage.addEventListener(name, release);
  stage.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') {
        px = (2 * e.clientX) / w - 1;
        py = (2 * e.clientY) / h - 1;
      }
      if (!drag || !e.isPrimary) return;
      let a = drag.a + (tau * (e.clientX - drag.x)) / Math.max(300, 0.8 * w);
      drag.v = ((a - spin) * 17) / Math.max(12, e.timeStamp - drag.stamp);
      drag.stamp = e.timeStamp;
      spin = a;
      pitch = clamp(drag.b + (3.1 * (e.clientY - drag.y)) / h, -1.45, 1.45);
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
    r.setPixelRatio(Math.min(lite ? 0.9 : 2, devicePixelRatio, Math.sqrt((lite ? 420000 : 2750000) / w / h)));
    r.setSize(w, h, false);
    camera.updateProjectionMatrix();
    wake();
  }
  const pos = V(),
    ori = new T.Quaternion(),
    line = new T.Euler(),
    iris = new T.Quaternion(),
    off = V();
  // One continuous path from bound, to fanned edges, to an orbit of prints.
  function pose(i, p, t) {
    const ang = (tau * i) / count - PI / 2 + 1.85 * (2 - p) + t * 0.048;
    const rad = Math.min(spanX, span) * (portrait ? 0.355 : 0.328);
    pos.set(cos(ang) * rad, sin(ang) * rad, 0.24 * sin(2 * ang + t * 0.5) - 0.38);
    ori.setFromEuler(line.set(0.17 + 0.16 * sin(ang), 0.46 * cos(ang), ang + PI * 0.5, 'ZXY'));
    return (Math.min(spanX, span) * 0.239) / 1.6;
  }
  function formation(p, t, dt) {
    const sz = span * (about ? (portrait ? 0.117 : 0.177) : 0.166);
    const phone = w <= 760 && portrait;
    const base = about
      ? Math.min(sz, (portrait ? 0.195 : 0.12) * spanX)
      : Math.min(phone ? span * 0.111 : sz, 0.209 * spanX);
    const expand = front ? smooth(p, 0.095, 1.16) : 0;
    const shutter = front ? smooth(p, 0.48, 1.31) : 0;
    const windup = 1 - smooth(t, 0.01, 1.48);
    const first = 1 - smooth(t, 0.01, 1.04);
    const settle = front ? smooth(p, 0.44, 1.09) : 0;
    const shift = about ? (portrait ? 0 : 0.221 * spanX) : 0;
    const mid = about ? (portrait ? 0.638 : 0.482) : phone ? 0.489 : 0.554;
    const centerY = (0.5 - mid) * span + 0.067 * sin(1.43 * t);
    const power = clamp((t - selectedAt) / 0.76);
    const kick = sin(PI * power) ** 2;
    const floating = 1 - 0.069 * settle + 0.34 * first;
    const lean = -0.076 + 0.067 * cos(t * 0.72) - 0.074 * x;
    let yaw = -0.48 + 0.194 * sin(t * 0.71) - 2.38 * windup + 0.216 * x + 0.116 * kick;
    const angle = mix(yaw + turn, -1.13 + sin(t * 0.42) * 0.12, settle);
    iris.setFromEuler(
      line.set(
        mix(0.154 + 0.109 * sin(t * 0.86) - 0.16 * y + tilt, -0.35, settle) + first * 0.5,
        angle,
        mix(lean + 0.04 + 0.047 * sin(t * 0.97), -0.35, shutter) - 0.136 * kick + 0.71 * first,
        'YXZ',
      ),
    );
    const mover = base * 0.025 * (1 - settle);

    const elapsed = t;
    for (let i = 0; i < mark.leaves.length; i++) {
      const leaf = mark.leaves[i],
        u = i / 8 - 1;
      const travel = front ? smooth(p, 0.99 + 0.32 * (1 - i / 16), 1.69 + 0.31 * (1 - i / 16)) : 0;
      leaf.visible = travel < 1;
      if (!leaf.visible) continue;
      const un = leaf.material.uniforms;
      const open = 1 - smooth(elapsed, 0.029 * (16 - i), 0.82 + 0.032 * (16 - i));
      const wave = sin(PI * clamp((t - selectedAt - 0.012 * (16 - i)) / 0.59));
      const gap = 0.071 * pow(0.5 + 0.5 * sin(t * 0.92 + 0.91 * u), 2) + 0.32 * wave + 1.62 * shutter;
      off.set(0.25 * u * shutter, 0.2 * u * u * shutter, (gap + open * 2.7) * u);
      const bend = shutter * (0.88 * u) + 0.18 * wave + 0.68 * u * open;
      leaf.quaternion.setFromEuler(
        line.set(0.25 * u * shutter + 0.36 * u * open, 0.12 * wave + 0.95 * open, bend),
      );
      leaf.quaternion.premultiply(iris);
      off.applyQuaternion(iris).multiplyScalar(base * floating);
      const z = off.z + 0.12 * kick;
      leaf.position.set(
        mover + off.x + (shift + 0.045 * x) * (1 - z / depth),
        off.y + mix(centerY, 0.025, expand),
        z,
      );
      let size = base * floating * (1 - 0.18 * expand);
      if (travel > 0) {
        size = mix(size, pose(i, p, t), travel);
        leaf.position.lerp(pos, travel);
        leaf.position.z += sin(PI * travel) * 1.82;
        leaf.quaternion.slerp(ori, travel);
      }
      leaf.scale.setScalar(size);
      un.pigment.value.lerp(
        mark.palette[mode],
        t < 0.08 ? 1 : smooth(t - selectedAt, 0.011 * (16 - i), 0.21 + 0.011 * (16 - i)),
      );
      un.gap.value = Math.max(smooth(gap, 0.04, 0.77), open, travel);
      un.time.value = t;
      un.flatten.value = smooth(travel, 0.01, 0.826);
      un.coat.value = un.sheet.value ? smooth(travel, 0.47, 1) : 0;
    }
    const balance = smooth(t, 0.69, 1.52) * (1 - smooth(p, 0.0, 0.7));
    mark.group.position.x = 0;
    if (balance > 0) {
      let lo = Infinity,
        hi = -Infinity;
      for (const leaf of mark.leaves) {
        leaf.updateMatrix();
        for (const v of leaf.geometry.userData.rails) {
          off.copy(v).applyMatrix4(leaf.matrix);
          const cx = (off.x * depth) / (depth - off.z);
          lo = Math.min(lo, cx);
          hi = Math.max(hi, cx);
        }
      }
      mark.group.position.x = (shift - (lo + hi) * 0.5) * balance * (portrait ? 0.97 : 0.76);
    }
  }
  function unfold(p, t, spin, force) {
    const n = state.selected.length;
    let showing = false;
    for (let i = 0; i < planes.length; i++) {
      const { mesh, mat, link } = planes[i];
      const j = state.selected.indexOf(i);
      mesh.visible = (catalog || p >= 1.69 + 0.31 * (1 - i / 16)) && j !== -1 && !!mat.uniforms.ink.value;
      if (!mesh.visible) continue;
      const d = catalog ? wrap(j - spin + n / 2, n) - n / 2 : j - spin;
      const dist = abs(d),
        side = Math.sign(d);
      const ease = 1 - smooth(dist, 0, 1);
      const toward = catalog
        ? smooth(t, 0.06 + dist * 0.025, 0.92 + dist * 0.025)
        : smooth(p, 2.205 + 0.08 * sin(i * 3), 2.96);
      if ((catalog || p > 2.96) && dist > 4.5) {
        mesh.visible = false;
        continue;
      }
      const startSize = pose(i, p, t);
      mesh.position.copy(pos);
      mesh.quaternion.copy(ori);
      const bend = (1 - ease) * side;
      const width = portrait ? Math.min(spanX * 0.894, span * 0.537) : Math.min(spanX * 0.555, span * 1.06);
      const cx = portrait ? 0 : spanX * 0.119;
      const cy = portrait ? (catalog ? 0.873 : 1.02) : 0;
      const stretch = portrait ? 0.67 : 1;
      const past = d < 0 ? smooth(dist, 0, 1.5) : 0;
      pos.set(
        cx +
          width *
            (d < 0 ? -0.128 * sin(3.2 * dist) + 0.58 * past : (1 - exp(-dist * 0.95)) * 0.98 + 0.074 * dist),
        cy + (d < 0 ? -0.33 * past : Math.min(0.48, 0.16 * dist)) + 0.095 * y * ease,
        -dist * 1.14 - past * 3.2 + ease * 0.38,
      );
      if (dist > 4.5) pos.z -= 24;
      mesh.position.lerp(pos, toward);
      ori.setFromEuler(
        line.set(
          -0.09 * ease - 0.13 * bend + 0.09 * y * ease,
          0.19 * ease - 0.98 * bend + 0.09 * x * ease,
          -0.047 - 0.105 * bend + 0.029 * x * ease,
          'ZYX',
        ),
      );
      mesh.quaternion.slerp(ori, toward);
      mesh.scale.setScalar(
        mix(startSize, (width * (0.85 + 0.15 * ease - 0.13 * past)) / 1.6, toward) *
          (dist > 4.5 ? 1 - toward : 1),
      );
      const un = mat.uniforms;
      un.focus.value = toward * ease;
      un.cursor.value.set(x, y);
      un.motion.value = 0;
      if (dist < 0.5 && toward > 0.52) {
        showing = true;
        player.update(link.dataset.card, un, smooth(ease, 0.5, 0.98) * smooth(toward, 0.6, 0.98));
      }
      un.phase.value = t;
      un.warp.value =
        toward *
        ((0.58 - 0.44 * ease + 0.21 * sin(i)) * stretch +
          0.09 * cos(t * 1.82 + i) +
          force * 0.19 +
          2.3 * sin(past * PI));
      un.shear.value = toward * (0.056 * sin(t * 0.71 + i) + 0.22 * force) * (0.24 + 0.76 * (1 - ease));
    }
    if (!showing) player.close();
  }
  state.selected = links.map((_, i) => i);
  function step(now) {
    id = 0;
    if (!running || !visible || document.hidden) {
      last = 0;
      player.close();
      return;
    }
    const dt = last ? clamp((now - last) / 1000, 0.001, 0.09) : 1 / 60;
    last = now;
    time += dt;
    x = damp(x, px, 5, dt);
    y = damp(y, py, 5, dt);
    const p = catalog ? 3 : state.progress;
    if (!entered) {
      if (p > 0.02 || scrollY > 5 || performance.now() > 1900) time = 2.2;
      entered = true;
    }
    if (drag && p > 0.6) release();
    if (!drag) {
      spin = damp(spin, Math.round(spin / tau) * tau, 2.8, dt);
      pitch = damp(pitch, 0, 3.8, dt);
    }
    turn = damp(turn, spin, drag ? 18 : 8, dt);
    tilt = damp(tilt, pitch, 14, dt);
    const tick = Math.round(turn * 4 + p * 5);
    if (tick !== notch) {
      notch = tick;
      if (p < 2.8) sound.tick(tick);
    }
    if (mark) {
      mark.group.visible = p < 2.01;
      if (mark.group.visible) formation(p, time, dt);
    }
    const target = catalog ? state.turn : Math.max(0, p - 3);
    if (Math.round(target) !== Math.round(lastTarget)) sound.slide(target - lastTarget);
    wind = damp(wind, clamp(((target - lastTarget) * 0.12) / dt, -1, 1), 6, dt);
    lastTarget = target;
    if (planes.length) unfold(p, time, target, wind);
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
  addEventListener('pageshow', wake);
  canvas.addEventListener('webglcontextlost', () => {
    running = false;
    stage.classList.remove('rendered');
    stage.dispatchEvent(new Event('unsupported'));
  });
  state.pause = (paused) => {
    running = !paused;
    if (!running) {
      release();
      player.close();
    } else wake();
  };
  resize();
  wake();
  return state;
}
