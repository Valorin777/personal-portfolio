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
  const wake = new THREE.Vector3(), wave = new THREE.Vector3(0, 0, 2);
  const scroll = new THREE.Vector3();
  const extent = new THREE.Vector2();
  let view, width, height, index = 0, manual = false, inView = false;
  let previous, handle, elapsed = 0, sinceChange = 0, resize = true;
  let contextLost = false, measure = true, offset = 0, aperture = 0;
  let unfolded = 0;

  function choose(i, user) {
    if (user) {
      manual = true;
      if (!still()) {
        unfolded = 2;
        if (wave.z > .38) wave.set(0, 0, 0);
      }
    }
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
    if (finger.z < .01) {
      finger.set(x, y, 0);
      wake.copy(finger);
    }
    destination.set(x, y, e.buttons ? 1.42 : 1);
    if (e.type === 'pointerdown') wave.set(x, y, 0);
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
      if (!view) view = build(field, weights, finger, extent, wake, wave, scroll);
      view.resize(width, height);
      measure = true;
    }
    const seconds = previous === undefined ? 0 : (now - previous) / 1000;
    if (seconds && seconds < view.minStep && !paused) {
      request();
      return;
    }
    const dt = Math.min(.065, seconds);
    if (measure) {
      measure = false;
      const rect = field.getBoundingClientRect();
      const visible = Math.min(rect.bottom, innerHeight - rect.top) / Math.min(rect.height, innerHeight);
      offset = (rect.top + rect.bottom - innerHeight) / (rect.height + innerHeight);
      // Fold the outer rings only at the two edges of the viewport.
      const exposure = THREE.MathUtils.smoothstep(visible, .11, .83);
      aperture = Math.sign(offset) * (1 - exposure);
      if (previous === undefined) scroll.set(aperture, offset, 0);
    }
    previous = paused ? undefined : now;
    if (paused) {
      weights.copy(target);
      velocity.setScalar(0);
      destination.setScalar(0);
      finger.setScalar(0);
      wake.setScalar(0);
      wave.z = 2;
      scroll.setScalar(0);
      unfolded = 0;
    } else {
      elapsed += dt;
      if (Math.abs(aperture) < .4) sinceChange += dt;
      if (!manual && sinceChange >= 8) choose((index + 1) % 3, false);
      unfolded = Math.max(0, unfolded - dt);
      const follow = 1 - Math.exp(-dt * 13);
      const impulse = THREE.MathUtils.clamp((offset - scroll.y) * 4, -1, 1);
      scroll.x += ((unfolded ? 0 : aperture) - scroll.x) * follow;
      scroll.y += (offset - scroll.y) * follow;
      scroll.z += (impulse - scroll.z) * (1 - Math.exp(-dt * 7));
      finger.lerp(destination, 1 - Math.exp(-dt * 16));
      wake.lerp(finger, 1 - Math.exp(-dt * 5));
      wave.z = Math.min(2, wave.z + dt);
      // Exact critically damped spring, preserving momentum across interrupted morphs.
      const k = 5.9, decay = Math.exp(-k * dt);
      for (let i = 0; i < 3; i++) {
        const d = weights.getComponent(i) - target.getComponent(i);
        const speed = velocity.getComponent(i), c = (speed + d * k) * dt;
        weights.setComponent(i, target.getComponent(i) + (d + c) * decay);
        velocity.setComponent(i, (speed - k * c) * decay);
      }
    }
    const swirl = Math.min(1, 2 * (1 - weights.lengthSq()));
    view.render(elapsed, swirl);
    if (!paused) request();
  }
  choose(0, false);
  const remeasure = () => { measure = true; };
  window.addEventListener('scroll', remeasure, {passive:true});
  window.addEventListener('resize', remeasure, {passive:true});
  new ResizeObserver(() => { resize = true; request(); }).observe(field);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    measure = true;
    if (!inView) {
      leave();
      wake.setScalar(0);
      finger.setScalar(0);
      wave.z = 2;
      unfolded = 0;
    }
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
  const tangent = new THREE.Vector3(), normal = new THREE.Vector3(), binormal = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    const p = i * 4;
    grain[i * 3] = random();
    grain[i * 3 + 1] = random();
    grain[i * 3 + 2] = random();
    // Logarithmic arm ridges with filaments, a spherical nucleus and inter-arm haze.
    const nucleus = random() < .086, haze = random() < .135;
    const radius = nucleus ? .16 * random() : .058 + .99 * Math.sqrt(random());
    const arm = Math.floor(random() * 4);
    const branch = Math.floor(random() * 11) - 5;
    const phase = tau * arm / 4 + 3.7 * Math.log(radius + .22) + .062 * branch
      + .034 * Math.sin(radius * 10 + branch * .36 + arm) + spread() * (haze ? 3.1 : .022);
    const r = radius * (.99 + spread() * (haze ? .105 : .008));
    galaxy[p] = r * Math.cos(phase);
    galaxy[p + 1] = r * Math.sin(phase);
    galaxy[p + 2] = spread() * (nucleus ? .075 : haze ? .12 : .012) + branch * .002;
    galaxy[p + 3] = nucleus ? .92 : (1.27 - .65 * radius) * (haze ? .44 : branch % 4 === 0 ? 1.36 : .84);

    // Dense luminous strands coil around the parametric surface of a trefoil.
    const s = random() * tau, a = Math.cos(2*s), b = Math.sin(2*s);
    const c = Math.cos(3*s), d = Math.sin(3*s), radiusK = .52 + .262*c;
    const strand = Math.floor(random() * 22);
    const w = tau * strand / 22 + s * 3;
    const mist = random() < .12;
    const fuzz = mist ? .035 : .004;
    const u = .146 * Math.cos(w), v = .146 * Math.sin(w);
    tangent.set(-.786*d*a - 2*radiusK*b, -.786*d*b + 2*radiusK*a, .99*c).normalize();
    normal.set(-tangent.y, tangent.x, 0).normalize();
    binormal.crossVectors(tangent, normal);
    knot[p] = radiusK*a + normal.x*u + binormal.x*v + spread()*fuzz;
    knot[p+1] = radiusK*b + normal.y*u + binormal.y*v + spread()*fuzz;
    knot[p+2] = .33*d + binormal.z*v + spread()*fuzz;
    knot[p + 3] = mist ? .32 : (strand % 4 === 0 ? 1.35 : .64);

    // Cross-sections of the two slanting strokes in the 56 × 40 Valorin mark.
    const sign = random() > .5 ? 1 : -1;
    const cap = random();
    const y = cap < .056 ? 2 : cap > .981 ? 40 : 2 + random() * 38;
    const outer = 22 * (y - 2) / 38, inner = Math.min(28, 13 + 15 * (y - 2) / 26);
    const edge = random() < .105;
    const band = random();
    const x = outer + (inner - outer) * (edge ? (y < 28 ? Math.round(band) : 0) : band);
    const z = random() < .28 ? random() - .5 : Math.round(random()) - .5;
    const veil = random() < .027 ? .11 : .003;
    mark[p] = sign * (28 - x) * .035 + spread() * veil;
    mark[p + 1] = (21 - y) * .035 + spread() * veil;
    mark[p + 2] = z * .18 + spread() * veil;
    mark[p + 3] = veil > .1 ? .24 : edge || y === 2 || y === 40 ? 1.26 : .56 + .21*band;
  }
  return {galaxy, knot, mark, grain};
}

function build(field, weights, finger, extent, wake, wave, scroll) {
  const gl = field.getContext('webgl2', {alpha:true, depth:false, antialias:false, powerPreference:'low-power'});
  if (!gl) return buildFlat(field, weights, finger, extent, wake, wave, scroll);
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
    wake:{value:wake}, wave:{value:wave}, drift:{value:scroll},
    seconds:{value:0}, swirl:{value:0}, size:{value:1}
  };
  const shader = new THREE.ShaderMaterial({
    uniforms, transparent:true, depthTest:false, depthWrite:false,
    blending:THREE.AdditiveBlending, premultipliedAlpha:true,
    vertexShader:`
      attribute vec4 galaxy, knot, mark;
      uniform vec3 weights, finger, wake, wave, drift;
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
        g.xy=turn(.125*t+.29*sin(t*.4-r*2.7)+.4)*g.xy;
        g.yz=turn(.92+.085*sin(.31*t))*g.yz;
        g.xy=turn(.31)*g.xy;
        k.xy=turn(t*.22+.39)*k.xy;
        k.xz=turn(.5*sin(t*.47))*k.xz;
        k.yz=turn(.27*cos(t*.27))*k.yz;
        m.xz=turn(.21*sin(.79*t))*m.xz;
        m.yz=turn(.09*cos(.71*t))*m.yz;

        vec3 p = g*weights.x + k*weights.y + m*weights.z;
        // Sweep across the shape in staggered layers, carrying the grains
        // through a series of coaxial helices as the user turns the page.
        float peel = smoothstep(0.,1.,abs(drift.x)*1.55 - .55*(.65-.58*p.y*sign(drift.x)));
        float fold = max(peel, swirl);
        float rail = floor(rand.y*9.)/8.;
        float a = phase + .34*t + rail*.76 + drift.x*3.2;
        float rad = .6 + .4*rail + .027*cos(3.*a+2.*rail);
        vec3 helix = vec3(cos(a)*rad, sin(a)*rad*.53, .58*sin(a) + .21*rail);
        helix.xy = turn(.26 + .32*drift.x)*helix.xy;
        p.xy = turn(fold*(.51+rand.x*.54)+drift.y*.22+drift.z*.2)*p.xy;
        p = mix(p, helix, fold*fold*(.91+.079*peel));
        p.z += .4*fold*(rand.y-.5);
        p.xz=turn(wake.x*wake.z*.22+drift.y*.28)*p.xz;
        p.yz=turn(wake.y*wake.z*.23+drift.z*.25)*p.yz;
        float depth = 4.2 / (4.2-p.z);
        vec2 uv = p.xy*depth;

        // Travelling pressure front, then a smaller vortex in the wake.
        vec2 delta = uv-finger.xy, behind = uv-wake.xy;
        float pull = finger.z * exp(-dot(delta,delta)*15.);
        float trail = wake.z * exp(-dot(behind,behind)*9.);
        vec2 impact = uv-wave.xy;
        float distanceFromHit = length(impact);
        float front = distanceFromHit - wave.z * 1.79;
        float ripple = exp(-front*front*36.) * max(0.,1.-wave.z*.78);
        uv += (delta*1.19 + vec2(-delta.y,delta.x)*.78) * pull;
        uv += (.22*(finger.xy-wake.xy) - .42*vec2(-behind.y,behind.x))*trail;
        uv += impact * (.098*ripple/(distanceFromHit+.06));
        gl_Position = vec4(uv/extent,0.,1.);
        style = rand.z;
        float bright = pow(rand.y,5.);
        float pulse = .92 + .12*cos(t*(1.15+rand.y)+phase);
        float light = dot(vec3(galaxy.w,knot.w,mark.w),weights);
        float reflection = dot(p,vec3(.85,.32,.6)) - 1.3*sin(.72*t);
        float sheen = exp(-reflection*reflection*59.);
        light *= (1. + .8*pull + .35*trail + 1.25*ripple + 1.35*sheen);
        light *= max(.1,.77 + p.z*.78) * pulse * (1.-.41*fold);
        float diameter=3.0+2.15*bright;
        flux=(.46+.47*bright)*light;
        if(style>.965) {
          diameter=13.+18.*rand.y;
          flux=light*.057;
        }
        if(style>.9982) {
          diameter=8.+9.*bright;
          flux=light*1.25;
        }
        tint=mix(vec3(.50,.57,.67),vec3(.97,.98,1.),clamp(.19+.58*rand.x+.38*bright+.32*sheen,0.,1.));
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
          light=exp(-r*46.)+.20*exp(-r*6.);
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
function buildFlat(field, weights, finger, extent, wake, wave, scroll) {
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
      const fold = Math.max(swirl, Math.abs(scroll.x));
      ctx.fillStyle = 'rgba(223,231,242,.62)';
      for (let i = 0; i < count; i++) {
        const n = i*4, phase = grain[3*i]*Math.PI*2;
        const gx = g[n]*c - g[n+1]*s, gy = (g[n]*s + g[n+1]*c)*.55 + g[n+2];
        let x = weights.x*(gx - .25*gy) + weights.y*(k[n]*c - k[n+1]*s) + weights.z*m[n];
        let y = weights.x*(gy + .25*gx) + weights.y*(k[n]*s + k[n+1]*c) + weights.z*m[n+1];
        const rail = Math.floor(grain[3*i+1]*9)/8;
        const theta = phase + .34*t + rail*.76 + scroll.x*3.2;
        const rad = .6 + .4*rail;
        x += (rad*Math.cos(theta)-x)*fold;
        y += (rad*(.53*Math.sin(theta)+.19*Math.cos(theta))-y)*fold;
        const dx = x - finger.x, dy = y - finger.y, pull = finger.z * Math.exp(-13*(dx*dx+dy*dy));
        const distance = Math.hypot(x-wave.x,y-wave.y), front = distance - wave.z*1.79;
        const ripple = .098*Math.exp(-front*front*36)*Math.max(0,1-wave.z*.78)/(distance+.06);
        x += (x-wave.x)*ripple + wake.x*wake.z*k[n+2]*.15;
        y += (y-wave.y)*ripple + wake.y*wake.z*k[n+2]*.15;
        const size = (.004+.005*grain[3*i+1])*scale;
        ctx.fillRect(.5*w+(x+(dx-dy)*pull)*scale,.5*h-(y+(dy+dx)*pull)*scale,size,size);
      }
    }
  };
}
