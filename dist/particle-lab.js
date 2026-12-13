import * as THREE from './three.module.min.js';

const canvas = document.querySelector('#lab-field');
if (canvas) mountLab(canvas);

function mountLab(field) {
  const forms = [...document.querySelectorAll('button[data-form]')];
  const names = ['Спиральная галактика', 'Тороидальный узел', 'Монограмма V'];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || root.classList.contains('motion-paused');
  const weights = new THREE.Vector3(1, 0, 0);
  const target = weights.clone(), velocity = new THREE.Vector3();
  const finger = new THREE.Vector3(), destination = new THREE.Vector3();
  const extent = new THREE.Vector2();
  let view, width, height, index = 0, manual = false, inView = false;
  let previous, handle, elapsed = 0, sinceChange = 0, resize = true;
  let contextLost = false;

  function choose(i, user) {
    if (user) manual = true;
    sinceChange = 0;
    index = i;
    for (const button of forms) button.setAttribute('aria-pressed', String(+button.dataset.form === i));
    field.setAttribute('aria-label', names[i] + '. Показать следующую форму');
    target.set(0, 0, 0).setComponent(i, 1);
    request();
  }
  for (const button of forms) button.addEventListener('click', () => choose(+button.dataset.form, true));
  field.tabIndex = 0;
  field.setAttribute('role', 'button');
  field.style.cursor = 'pointer';
  const next = () => choose((index + 1) % 3, true);
  field.addEventListener('click', next);
  field.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (!e.repeat) next();
  });
  function point(e) {
    if (!view || still()) return;
    const rect = field.getBoundingClientRect();
    const x = (2 * (e.clientX - rect.left) / rect.width - 1) * extent.x;
    const y = (1 - 2 * (e.clientY - rect.top) / rect.height) * extent.y;
    if (finger.z < .01) finger.set(x, y, 0);
    destination.set(x, y, e.buttons ? 1.65 : 1);
  }
  const leave = () => { destination.z = 0; };
  field.addEventListener('pointermove', point, {passive:true});
  field.addEventListener('pointerdown', point, {passive:true});
  field.addEventListener('pointerleave', leave);
  field.addEventListener('pointercancel', leave);
  field.addEventListener('pointerup', e => e.pointerType === 'touch' ? leave() : point(e));
  field.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    contextLost = true;
    request();
  });
  field.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    resize = true;
    request();
  });
  function request() {
    if (!inView || document.hidden || contextLost) {
      previous = undefined;
      if (handle !== undefined) cancelAnimationFrame(handle);
      handle = undefined;
    } else if (handle === undefined) handle = requestAnimationFrame(draw);
  }
  function draw(now) {
    handle = undefined;
    const paused = still();
    if (resize) {
      width = field.clientWidth;
      height = field.clientHeight;
      if (!width || !height) return;
      resize = false;
      const aspect = width / height;
      extent.set(Math.max(1.19, .96 * aspect), Math.max(.96, 1.19 / aspect));
      if (!view) view = build(field, weights, finger, extent);
      view.resize(width, height);
    }
    const seconds = previous === undefined ? 0 : (now - previous) / 1000;
    if (seconds && seconds < view.minStep && !paused) {
      request();
      return;
    }
    const dt = Math.min(.065, seconds);
    previous = paused ? undefined : now;
    if (paused) {
      weights.copy(target);
      velocity.setScalar(0);
      destination.setScalar(0);
      finger.setScalar(0);
    } else {
      elapsed += dt;
      sinceChange += dt;
      if (!manual && sinceChange >= 8) choose((index + 1) % 3, false);
      finger.lerp(destination, 1 - Math.exp(-dt * 10));
      // Exact critically damped spring, preserving momentum across interrupted morphs.
      const k = 5.2, decay = Math.exp(-k * dt);
      for (let i = 0; i < 3; i++) {
        const d = weights.getComponent(i) - target.getComponent(i);
        const speed = velocity.getComponent(i), c = (speed + d * k) * dt;
        weights.setComponent(i, target.getComponent(i) + (d + c) * decay);
        velocity.setComponent(i, (speed - k * c) * decay);
      }
    }
    const swirl = Math.min(1, 2 * (1 - weights.lengthSq()) + (paused ? 0 : Math.exp(-elapsed * 3.8)));
    view.render(elapsed, swirl);
    if (!paused) request();
  }
  choose(0, false);
  new ResizeObserver(() => { resize = true; request(); }).observe(field);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (!inView) leave();
    request();
  }).observe(field);
  new MutationObserver(request).observe(root, {attributes:true, attributeFilter:['class']});
  reduced.addEventListener('change', request);
  document.addEventListener('visibilitychange', request);
}

// Each dust grain keeps its identity and radiance through all three shapes.
function makeCloud(count) {
  let seed = 0x7d353eca;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const spread = () => (random() + random() + random() - 1.5);
  const tau = Math.PI * 2;
  const galaxy = new Float32Array(count * 4), knot = new Float32Array(count * 4);
  const mark = new Float32Array(count * 4), grain = new Float32Array(count * 3);
  const curve = new THREE.TorusKnotGeometry(.525, .142, 480, 70, 2, 3).getAttribute('position');

  for (let i = 0; i < count; i++) {
    const p = i * 4;
    grain[i * 3] = random();
    grain[i * 3 + 1] = random();
    grain[i * 3 + 2] = random();
    // Logarithmic arm ridges with filaments, a spherical nucleus and inter-arm haze.
    const nucleus = random() < .105, haze = random() < .21;
    const radius = nucleus ? .16 * random() : .058 + .99 * Math.sqrt(random());
    const arm = Math.floor(random() * 4);
    const branch = Math.floor(random() * 7) - 3;
    const phase = tau * arm / 4 + 3.7 * Math.log(radius + .22) + .061 * branch
      + .055 * Math.sin(radius * 19 + branch * .86 + arm) + spread() * (haze ? 3.1 : .15);
    const r = radius * (.99 + spread() * (haze ? .16 : .04));
    galaxy[p] = r * Math.cos(phase);
    galaxy[p + 1] = r * Math.sin(phase);
    galaxy[p + 2] = spread() * (nucleus ? .08 : haze ? .15 : .047);
    galaxy[p + 3] = nucleus ? 1.05 : (1.28 - .65 * radius) * (haze ? .67 : 1);

    // Dense luminous strands coil around the parametric surface of a trefoil.
    const s = random();
    const row = Math.floor(s * 480);
    const strand = Math.floor(random() * 21);
    const w = (1 + strand / 21 + s * 4 + spread() * .009) % 1;
    const v = (row * 71 + Math.floor(w * 70)) * 3;
    const mist = random() < .18;
    const fuzz = mist ? .07 : .009;
    for (let axis = 0; axis < 3; axis++) knot[p + axis] = curve.array[v + axis] + spread() * fuzz;
    knot[p + 3] = mist ? .38 : (strand % 4 === 0 ? 1.75 : .67);

    // Cross-sections of the two slanting strokes in the 56 × 40 Valorin mark.
    const sign = random() > .5 ? 1 : -1;
    const y = 2 + random() * 38;
    const outer = 22 * (y - 2) / 38, inner = Math.min(28, 13 + 15 * (y - 2) / 26);
    const edge = random() < .16;
    const u = random();
    const x = outer + (inner - outer) * (edge ? (y < 28 ? Math.round(u) : 0) : u);
    const z = random() < .44 ? spread() : Math.round(random()) - .5;
    const veil = random() < .065 ? .15 : .006;
    mark[p] = sign * (28 - x) * .035 + spread() * veil;
    mark[p + 1] = (21 - y) * .035 + spread() * veil;
    mark[p + 2] = z * .18 + spread() * veil;
    mark[p + 3] = veil > .1 ? .3 : edge ? 1.35 : .8;
  }
  return {galaxy, knot, mark, grain};
}

function build(field, weights, finger, extent) {
  const gl = field.getContext('webgl2', {alpha:true, depth:false, antialias:false, powerPreference:'low-power'});
  if (!gl) return buildFlat(field, weights, finger, extent);
  const small = field.clientWidth < 520 || matchMedia('(pointer:coarse)').matches;
  const count = small ? 32000 : 64000;
  const cloud = makeCloud(count);
  const renderer = new THREE.WebGLRenderer({canvas:field, context:gl, alpha:true, depth:false, antialias:false});
  renderer.setClearColor(0, 0);
  const viewport = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
  const scene = new THREE.Scene();
  const buffers = new THREE.BufferGeometry();
  buffers.setAttribute('position', new THREE.BufferAttribute(cloud.grain, 3));
  for (const name of ['galaxy', 'knot', 'mark']) buffers.setAttribute(name, new THREE.BufferAttribute(cloud[name], 4));
  const uniforms = {
    weights:{value:weights}, finger:{value:finger}, extent:{value:extent},
    seconds:{value:0}, swirl:{value:0}, size:{value:1}
  };
  const shader = new THREE.ShaderMaterial({
    uniforms, transparent:true, depthTest:false, depthWrite:false,
    blending:THREE.AdditiveBlending, premultipliedAlpha:true,
    vertexShader:`
      attribute vec4 galaxy, knot, mark;
      uniform vec3 weights, finger;
      uniform vec2 extent;
      uniform float seconds, swirl, size;
      varying vec3 tint;
      varying float flux, style;
      mat2 turn(float a) { float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
      void main() {
        vec3 rand = position;
        float t = seconds, phase = rand.x * 6.2831853;
        vec3 g=galaxy.xyz, k=knot.xyz, m=mark.xyz;
        float r=length(g.xy);
        g.xy=turn(.105*t+.34*sin(t*.4-r*2.7)+.4)*g.xy;
        g.yz=turn(.98+.09*sin(.31*t))*g.yz;
        g.xy=turn(.31)*g.xy;
        k.xy=turn(t*.22+.39)*k.xy;
        k.xz=turn(.66*sin(t*.47))*k.xz;
        k.yz=turn(.34*cos(t*.27))*k.yz;
        m.xz=turn(.24*sin(.84*t))*m.xz;
        m.yz=turn(.13*cos(.77*t))*m.yz;
        vec3 p = g*weights.x + k*weights.y + m*weights.z;
        p.xy = turn(swirl*(.9+rand.x*.55))*(p.xy*(1.+.21*swirl)) +
               vec2(cos(phase+t),sin(phase+t)) * swirl * (.11+.29*rand.y);
        p.z += swirl * (rand.y-.5) * 1.4;
        p.xz=turn(finger.x*finger.z*.2)*p.xz;
        p.yz=turn(finger.y*finger.z*.24)*p.yz;
        float depth = 4.6 / (4.6-p.z);
        vec2 uv = p.xy*depth;
        vec2 delta = uv-finger.xy;
        float pull = finger.z * exp(-dot(delta,delta)*13.);
        uv += (delta*1.07 + vec2(-delta.y,delta.x)*.83) * pull;
        gl_Position = vec4(uv/extent,0.,1.);
        style = rand.z;
        float bright = pow(rand.y,5.);
        float pulse = .9 + .15*cos(t*(1.15+rand.y)+phase);
        float light = dot(vec3(galaxy.w,knot.w,mark.w),weights);
        light *= (1. + 1.4*pull) * (.79 + p.z*.52) * pulse;
        float diameter=3.0+2.9*bright;
        flux=(.46+.47*bright)*light;
        if(style>.965) {
          diameter=16.+22.*rand.y;
          flux=light*.064;
        }
        if(style>.9982) {
          diameter=13.+18.*bright;
          flux=light*1.4;
        }
        tint=mix(vec3(.12,.37,1.),vec3(.69,.94,1.),rand.x*.82+bright*.15);
        tint=mix(tint,vec3(.91,.97,1.),smoothstep(.76,1.,rand.y)*.87);
        gl_PointSize=max(1.,diameter*size*depth);
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying float flux, style;
      void main(){
        vec2 xy=gl_PointCoord*2.-1.;
        float r=dot(xy,xy);
        float light=exp(-r*13.)+.035*exp(-r*4.);
        if(style>.965) light=exp(-r*5.);
        if(style>.9982) {
          float glint=exp(-min(abs(xy.x),abs(xy.y))*55.);
          light=exp(-r*120.)+.14*exp(-r*5.)+.52*glint*exp(-r*3.);
        }
        gl_FragColor=vec4(tint,1.)*flux*light;
      }`
  });
  const points = new THREE.Points(buffers, shader);
  points.frustumCulled = false;
  scene.add(points);
  return {
    minStep: 1/65,
    resize(w, h) {
      const dpr = Math.min(devicePixelRatio, 1.8, Math.sqrt(1360000 / (w*h)));
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      uniforms.size.value = dpr * w / (540 * extent.x) * Math.sqrt(64000/count);
    },
    render(time, swirl) {
      uniforms.seconds.value = time;
      uniforms.swirl.value = swirl;
      renderer.render(scene, viewport);
    }
  };
}

// A smaller point cloud keeps the same controls functional without a GPU context.
function buildFlat(field, weights, finger, extent) {
  const ctx = field.getContext('2d');
  const count = 5200;
  const {galaxy:g, knot:k, mark:m, grain} = makeCloud(count);
  return {
    minStep: 1 / 28,
    resize(w,h) {
      const dpr = Math.min(devicePixelRatio, 1.5, 960 / w);
      field.width = Math.round(w*dpr);
      field.height = Math.round(h*dpr);
    },
    render(t, swirl) {
      if (!ctx) return;
      const {width:w, height:h} = field;
      const scale = w / (2*extent.x);
      ctx.clearRect(0,0,w,h);
      ctx.globalCompositeOperation = 'lighter';
      const c = Math.cos(t*.17), s = Math.sin(t*.17);
      ctx.fillStyle = 'rgba(107,188,255,.62)';
      for (let i = 0; i < count; i++) {
        const n = i*4, phase = grain[3*i]*Math.PI*2;
        const gx = g[n]*c - g[n+1]*s, gy = (g[n]*s + g[n+1]*c)*.55 + g[n+2];
        let x = weights.x*(gx - .25*gy) + weights.y*(k[n]*c - k[n+1]*s) + weights.z*m[n];
        let y = weights.x*(gy + .25*gx) + weights.y*(k[n]*s + k[n+1]*c) + weights.z*m[n+1];
        x += .4*swirl*Math.cos(phase+t);
        y += .4*swirl*Math.sin(phase+t);
        const dx = x - finger.x, dy = y - finger.y, pull = finger.z * Math.exp(-13*(dx*dx+dy*dy));
        const size = (.004+.005*grain[3*i+1])*scale;
        ctx.fillRect(.5*w+(x+(dx-dy)*pull)*scale,.5*h-(y+(dy+dx)*pull)*scale,size,size);
      }
    }
  };
}
