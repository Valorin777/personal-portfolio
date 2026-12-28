import * as T from './three.module.min.js';
import { V, clamp, smooth } from './plumage.js';
// Short exposures trace the last 160 ms of actual wingtip motion in world space.
// Index the whole set as one translucent strip batch.
export function penumbra(scene, vanes) {
  const steps = 17,
    attributes = [],
    indices = [],
    histories = [];
  for (const vane of vanes) {
    const { position, uv } = vane.m.geometry.attributes;
    let end = 0;
    for (let j = 0; j < position.count; j++) if (uv.getX(j) === 1 && uv.getY(j) === 0.5) end = j;
    const tip = V().fromBufferAttribute(position, end);
    const base = attributes.length / 3,
      history = Array.from({ length: steps }, () => V());
    histories.push({ tip, vane, history });
    for (let i = 0; i < steps; i++) {
      for (const side of [-1, 1]) attributes.push(side, i / (steps - 1), vane.t);
      if (i === steps - 1) continue;
      const a = base + 2 * i;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new T.BufferGeometry(),
    buf = new T.BufferAttribute(new Float32Array(attributes.length), 3);
  buf.setUsage(T.DynamicDrawUsage);
  geo.setIndex(indices);
  geo.setAttribute('position', buf);
  geo.setAttribute('rim', new T.Float32BufferAttribute(attributes, 3));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { amount: { value: 0 } },
    vertexShader: `attribute vec3 rim; varying vec3 v;
   void main(){v=rim;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float amount;varying vec3 v;
   void main(){
    float a=abs(v.x);
    vec3 col=mix(vec3(.12,.77,.99),vec3(.11,.2,.96),v.z);
    float bright=pow(1.-a,11.);
    gl_FragColor=vec4(mix(col,vec3(.65,.97,1.),bright),(.22*(1.-a)+.55*bright)*amount*pow(1.-v.y,2.1));
   }`,
  });
  mat.forceSinglePass = true;
  const trail = new T.Mesh(geo, mat);
  trail.frustumCulled = false;
  scene.add(trail);
  let primed = false;
  const point = V(),
    normal = V(),
    tangent = V();
  return (p, dt, hold, zoom) => {
    const a = (1 - smooth(p, 0.94, 1.36)) * (1 - hold);
    trail.visible = a > 0.03;
    if (!trail.visible) {
      primed = false;
      return;
    }
    mat.uniforms.amount.value = a * 0.79;
    let k = 0;
    for (const { tip, vane, history } of histories) {
      point.copy(tip).applyMatrix4(vane.pivot.matrixWorld);
      if (!primed) for (const v of history) v.copy(point);
      const gap = clamp(dt * 98, 0, steps - 2),
        cut = Math.floor(gap);
      for (let j = steps - 1; j > cut; j--)
        history[j].copy(history[j - cut]).lerp(history[j - cut - 1], gap - cut);
      for (let j = cut; j >= 0; j--) history[j].copy(point).lerp(history[cut + 1], j / (cut + 1));
      for (let j = 0; j < steps; j++) {
        const v = history[j];
        tangent.subVectors(history[Math.max(0, j - 1)], history[Math.min(steps - 1, j + 1)]);
        const size = Math.min(0.056 * zoom, 0.27 * tangent.length()) * (1 - j / steps);
        normal.set(tangent.y, -tangent.x, 0).normalize().multiplyScalar(size);
        buf.setXYZ(k++, v.x - normal.x, v.y - normal.y, v.z);
        buf.setXYZ(k++, v.x + normal.x, v.y + normal.y, v.z);
      }
    }
    buf.needsUpdate = true;
    primed = true;
  };
}

// A clip only decodes while its page is facing the viewer.
export function projection() {
  let current,
    active = false;
  const films = new Map(),
    skip = navigator.connection?.saveData;
  function close() {
    if (!current) return;
    current.video.pause();
    current = null;
    active = false;
  }
  function play(item) {
    if (current === item) return;
    close();
    current = item;
    active = true;
    item.video.play().catch(() => {
      if (current === item) active = false;
    });
  }
  function update(key, un, amount) {
    const url =
      key === 'porsche-911-gt3-rs'
        ? 'assets/plates/gt3.mp4'
        : key === 'rusjet'
          ? 'assets/v5/rusjet-taxi.mp4'
          : null;
    if (!url || !amount || skip) {
      close();
      return;
    }
    if (!films.has(url)) {
      const video = document.createElement('video');
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.src = url;
      const texture = new T.VideoTexture(video);
      texture.colorSpace = T.SRGBColorSpace;
      films.set(url, { video, texture });
    }
    const item = films.get(url);
    play(item);
    if (active && item.video.readyState >= 2) {
      un.movie.value = item.texture;
      un.motion.value = amount;
    }
  }
  return { close, update };
}
