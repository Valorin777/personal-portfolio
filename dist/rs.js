import { studioLight, crest, axleY, dressPart, finishes } from './finish.js?v=7';
import * as T from './three.module.min.js';
import { MeshoptDecoder } from './meshopt_decoder.module.js';

const clamp = (v, l = 0, h = 1) => Math.min(h, Math.max(l, v)),
  mix = (a, b, x) => a + (b - a) * x;
const rad = Math.PI / 180,
  V = (x, y, z) => new T.Vector3(x, y, z);

// Decode the single, static, meshopt-packed geometry into a set of independently
// transformable parts. The normalized attributes stay in GPU-friendly integer form.
export async function decodeCar(buffer) {
  await MeshoptDecoder.ready;
  const header = new DataView(buffer);
  if (header.getUint32(0, true) !== 0x46546c67) throw Error('Not GLB');
  const jsonLength = header.getUint32(12, true),
    offset = 28 + jsonLength;
  const def = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength)));
  const buffers = def.bufferViews.map((view) => {
    const c = view.extensions?.EXT_meshopt_compression;
    if (!c) return new Uint8Array(buffer, offset + view.byteOffset, view.byteLength);
    const out = new Uint8Array(c.count * c.byteStride);
    MeshoptDecoder.decodeGltfBuffer(
      out,
      c.count,
      c.byteStride,
      new Uint8Array(buffer, offset + c.byteOffset, c.byteLength),
      c.mode,
      c.filter,
    );
    return out;
  });
  const attr = (id) => {
    const a = def.accessors[id],
      view = def.bufferViews[a.bufferView],
      b = buffers[a.bufferView];
    const ArrayType = { 5120: Int8Array, 5122: Int16Array, 5123: Uint16Array }[a.componentType];
    const length = { VEC2: 2, VEC3: 3, SCALAR: 1 }[a.type],
      stride = (view.byteStride || length * ArrayType.BYTES_PER_ELEMENT) / ArrayType.BYTES_PER_ELEMENT;
    const array = new ArrayType(b.buffer, b.byteOffset + (a.byteOffset || 0), stride * a.count);
    return stride === length
      ? new T.BufferAttribute(array, length, a.normalized)
      : new T.InterleavedBufferAttribute(new T.InterleavedBuffer(array, stride), length, 0, a.normalized);
  };
  return def.nodes
    .filter((n) => n.mesh !== undefined)
    .map((node) => {
      const p = def.meshes[node.mesh].primitives[0],
        g = new T.BufferGeometry();
      g.setIndex(attr(p.indices));
      g.setAttribute('position', attr(p.attributes.POSITION));
      g.setAttribute('normal', attr(p.attributes.NORMAL));
      if (p.attributes.TEXCOORD_0 !== undefined) g.setAttribute('uv', attr(p.attributes.TEXCOORD_0));
      const pos = g.getAttribute('position'),
        coords = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        coords[i * 3] = pos.getX(i) * node.scale[0] + node.translation[0];
        coords[i * 3 + 1] = pos.getY(i) * node.scale[1] + node.translation[1];
        coords[i * 3 + 2] = pos.getZ(i) * node.scale[2] + node.translation[2];
      }
      g.setAttribute('position', new T.BufferAttribute(coords, 3));
      return { node, kind: def.materials[p.material].name, geometry: g };
    });
}

function gradientTex(values, rect = false) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  if (rect) {
    ctx.shadowColor = 'black';
    ctx.shadowBlur = 38;
    ctx.fillStyle = '#000';
    ctx.fillRect(41, 40, 174, 176);
    ctx.globalCompositeOperation = 'destination-in';
    const soft = ctx.createRadialGradient(128, 128, 50, 128, 128, 128);
    soft.addColorStop(0, '#000');
    soft.addColorStop(1, '#0000');
    ctx.fillStyle = soft;
    ctx.fillRect(0, 0, 256, 256);
  } else {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (const [p, a] of values) g.addColorStop(p, 'rgba(255,255,255,' + a + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  return new T.CanvasTexture(c);
}
// The flap is a separate connected island in the optimized wing geometry.
// Keep the two swan-neck supports and end plates fixed in all three modes.
function extractFlap(g) {
  const pos = g.attributes.position,
    indices = g.index.array;
  const parent = Int32Array.from({ length: pos.count }, (_, i) => i);
  function root(i) {
    while (parent[i] !== i) i = parent[i];
    return i;
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = root(indices[i]);
    parent[root(indices[i + 1])] = a;
    parent[root(indices[i + 2])] = a;
  }
  const ids = new Set();
  for (let i = 0; i < pos.count; i++)
    if (Math.abs(pos.getX(i)) < 0.2 && pos.getZ(i) < -2.14 && pos.getY(i) > 1.23) ids.add(root(i));
  const split = [],
    rest = [];
  for (let i = 0; i < indices.length; i += 3) {
    const group = ids.has(root(indices[i])) ? split : rest;
    group.push(indices[i], indices[i + 1], indices[i + 2]);
  }
  if (!split.length) return null;
  const flap = new T.BufferGeometry();
  flap.setAttribute('position', g.attributes.position);
  flap.setAttribute('normal', g.attributes.normal);
  flap.setAttribute('uv', g.attributes.uv);
  flap.setAttribute('cavity', g.attributes.cavity);
  flap.setIndex(split);
  g.setIndex(rest);
  return flap;
}
function makeFinish(rotor) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = rotor ? 1024 : 512;
  const x = c.getContext('2d');
  x.fillStyle = 'white';
  x.fillRect(0, 0, c.width, c.height);
  if (rotor) {
    x.translate(512, 512);
    for (let i = 0; i < 512; i++) {
      const v =
        149 + Math.round(52 * (0.5 + 0.5 * Math.sin(i * 18.123))) + Math.round(22 * Math.cos(i * 0.083));
      x.strokeStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      x.lineWidth = 1.6;
      x.beginPath();
      x.arc(0, 0, i, 0, Math.PI * 2);
      x.stroke();
    }
    for (let j = 0; j < 28; j++) {
      x.rotate((Math.PI * 2) / 28);
      for (let k = 0; k < 5; k++) {
        const a = 0.008 * k * k,
          r = 298 + 35 * k;
        x.beginPath();
        x.arc(r * Math.cos(a), r * Math.sin(a), 7, 0, Math.PI * 2);
        x.fillStyle = '#131416';
        x.fill();
        x.strokeStyle = '#eee';
        x.lineWidth = 1.2;
        x.stroke();
      }
    }
    x.beginPath();
    x.arc(0, 0, 246, 0, Math.PI * 2);
    x.fillStyle = '#666';
    x.fill();
    x.lineWidth = 3;
    x.strokeStyle = '#f0f0f0';
    x.stroke();
  } else {
    x.translate(185, 376);
    x.transform(0.73, 0, -0.19, 0.52, 0, 0);
    x.fillStyle = '#141414';
    document.querySelectorAll('#letters path').forEach((el, i) => {
      const p = new Path2D(el.getAttribute('d'));
      if (i < 3) x.fill(p, 'evenodd');
      else {
        x.lineWidth = 14;
        x.strokeStyle = '#141414';
        x.stroke(p);
      }
    });
  }
  const m = new T.CanvasTexture(c);
  m.anisotropy = 4;
  m.colorSpace = T.SRGBColorSpace;
  return m;
}
function mapFinish(g, node, rotor) {
  const p = g.attributes.position,
    coords = new Float32Array(p.count * 2),
    side = Math.sign(node.translation[0]);
  for (let i = 0; i < p.count; i++) {
    coords[2 * i] =
      0.5 -
      ((p.getZ(i) - (rotor ? (node.translation[2] < 0 ? -1.289 : 1.1665) : 0)) * side) /
        (rotor ? 0.465 : 1.3);
    coords[2 * i + 1] = rotor ? 0.5 + (p.getY(i) - 0.304) / 0.465 : (p.getY(i) - 0.225) / 0.665;
  }
  g.setAttribute('uv', new T.BufferAttribute(coords, 2));
}

// A turned centre-lock bell closes the hollow centre in the source rotor.
// Both the mating lip and the recessed socket are visible with a wheel off.
function hubParts() {
  const profile = [
    [0.118, 0.007],
    [0.118, 0.019],
    [0.114, 0.024],
    [0.105, 0.024],
    [0.101, 0.022],
    [0.099, 0.022],
    [0.093, 0.04],
    [0.087, 0.045],
    [0.075, 0.045],
    [0.074, 0.042],
    [0.064, 0.042],
    [0.063, 0.045],
    [0.051, 0.045],
    [0.049, 0.051],
    [0.038, 0.052],
    [0.035, 0.055],
    [0.035, 0.09],
    [0.033, 0.093],
    [0.025, 0.093],
    [0.022, 0.09],
    [0.022, 0.03],
    [0, 0.03],
  ];
  const bell = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    64,
  );
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#484a4e';
  x.fillRect(0, 0, 1024, 256);
  x.fillStyle = '#96999f';
  x.fillRect(0, 64, 1024, 110);
  x.fillRect(0, 185, 1024, 46);
  x.fillStyle = '#090a0b';
  x.fillRect(0, 0, 1024, 26);
  for (let i = 0; i < 12; i++) {
    const u = ((i + 0.5) * 1024) / 12;
    x.fillStyle = '#151515';
    x.beginPath();
    x.ellipse(u, 216, 12, 8, 0, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = '#c9cace';
    x.beginPath();
    x.ellipse(u, 215, 8, 5, 0, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = '#444';
    x.beginPath();
    x.ellipse(u, 215, 4, 3, 0, 0, Math.PI * 2);
    x.fill();
  }
  for (let i = 0; i < 5; i++) {
    const u = ((i + 0.5) * 1024) / 5;
    x.fillStyle = '#1f2021';
    x.beginPath();
    x.ellipse(u, 132, 22, 10, 0, 0, Math.PI * 2);
    x.fill();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const alloy = new T.MeshStandardMaterial({
    map,
    metalness: 0.71,
    roughness: 0.37,
    emissive: 0x656565,
    emissiveMap: map,
    side: T.DoubleSide,
  });
  const label = document.createElement('canvas');
  label.width = label.height = 256;
  const ctx = label.getContext('2d');
  ctx.fillStyle = '#141518';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#7d8184';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(128, 128, 121, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#d3d5d8';
  ctx.textAlign = 'center';
  ctx.font = 'italic 900 117px Arial';
  ctx.fillText('RS', 124, 169);
  const tag = new T.CanvasTexture(label);
  tag.colorSpace = T.SRGBColorSpace;
  const cap = new T.CircleGeometry(0.0228, 40);
  const capMaterial = new T.MeshStandardMaterial({
    map: tag,
    metalness: 0.5,
    roughness: 0.36,
    emissive: 0x525252,
    emissiveMap: tag,
  });
  return { bell, alloy, cap, capMaterial };
}

function plateTag() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 220;
  const x = c.getContext('2d');
  x.fillStyle = '#0c0d0f';
  x.fillRect(0, 0, 1024, 220);
  x.strokeStyle = '#4a4b4d';
  x.lineWidth = 5;
  x.strokeRect(6, 6, 1012, 208);
  x.fillStyle = '#ddd';
  x.font = 'italic 700 133px Arial';
  x.textAlign = 'center';
  x.fillText('911 GT3 RS', 512, 158, 830);
  for (const u of [42, 982]) {
    x.fillStyle = '#737578';
    x.beginPath();
    x.arc(u, 110, 7, 0, Math.PI * 2);
    x.fill();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const plate = new T.Mesh(
    new T.PlaneGeometry(0.505, 0.108),
    new T.MeshStandardMaterial({
      map,
      metalness: 0.12,
      roughness: 0.53,
      emissive: 0x979797,
      emissiveMap: map,
    }),
  );
  plate.position.set(0, 0.468, -2.324);
  plate.rotation.y = Math.PI;
  plate.rotateX(-0.18);
  return plate;
}

export async function showroom(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  const gl = renderer.getContext();
  const driver = gl.getExtension('WEBGL_debug_renderer_info');
  const software =
    !!driver &&
    /SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(driver.UNMASKED_RENDERER_WEBGL));
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.985;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(21, 1, 0.04, 90);
  const download = async (path) => {
    const response = await fetch(new URL(path, import.meta.url));
    if (!response.ok) throw Error('Missing ' + path);
    return response.arrayBuffer();
  };
  const [buffer, field] = await Promise.all([
    download('./assets/rs.glb'),
    download('./assets/occlusion.bin').catch(() => null),
  ]);
  const [parts, emblem] = await Promise.all([decodeCar(buffer), crest(buffer).catch(() => null)]);
  const total = parts.reduce((n, part) => n + part.geometry.attributes.position.count, 0);
  const occlusion = field?.byteLength === total ? new Uint8Array(field) : new Uint8Array(total).fill(255);
  const open = { value: 0 },
    surface = finishes(emblem, open);
  let byte = 0;
  scene.environment = studioLight(renderer);
  const sun = new T.DirectionalLight(0xfffefd, 1.04);
  sun.position.set(1.7, 6, 3.8);
  scene.add(sun);
  const edge = new T.DirectionalLight(0xff8858, 2.1);
  edge.position.set(-5.3, 3, -3);
  scene.add(edge);
  scene.add(new T.HemisphereLight(0xf4f5ff, 0x16181d, 0.18));
  const mats = {},
    base = new T.Group();
  scene.add(base);
  const wheels = [],
    moves = [],
    spots = [];
  const badge = surface('paint'),
    disc = surface('disc');
  badge.map = makeFinish(false);
  disc.map = makeFinish(true);
  disc.color.setHex(0xb2b4b6);
  disc.metalness = 0.59;
  const hardware = hubParts();
  let activeFlap;
  const flare = gradientTex([
    [0, 1],
    [0.08, 0.64],
    [0.25, 0.18],
    [0.65, 0.026],
    [1, 0],
  ]);
  const contact = gradientTex([
    [0, 1],
    [0.37, 0.96],
    [0.58, 0.65],
    [0.8, 0.14],
    [1, 0],
  ]);
  const plate = gradientTex([], true);
  function shadow(x, z, width, depth, opacity, map = contact) {
    const sh = new T.Mesh(
      new T.PlaneGeometry(width, depth),
      new T.MeshBasicMaterial({ map, color: 0, transparent: true, depthWrite: false, opacity }),
    );
    sh.rotation.x = -Math.PI * 0.5;
    sh.position.set(x, -0.025, z);
    base.add(sh);
    return sh;
  }
  // Broad penumbra, a dense contact core and individual tyre patches.
  shadow(0, 0, 3.64, 6.97, 0.78);
  shadow(0, 0.01, 2.65, 5.99, 0.96, plate);
  shadow(0, 1.46, 2.51, 2.43, 0.85);
  shadow(0, -1.62, 2.42, 2.24, 0.86);
  const footprint = [];
  for (const { node, geometry, kind } of parts) {
    const name = node.name.split('__')[0];
    const decorated = kind === 'paint' && name.startsWith('door_');
    if (decorated || kind === 'disc') mapFinish(geometry, node, kind === 'disc');
    const m = decorated ? badge : kind === 'disc' ? disc : (mats[kind] ??= surface(kind));
    dressPart(name, kind, geometry, node, m);
    const count = geometry.attributes.position.count;
    geometry.setAttribute('cavity', new T.BufferAttribute(occlusion.subarray(byte, byte + count), 1, true));
    byte += count;
    const group = new T.Group(),
      mesh = new T.Mesh(geometry, m);
    base.add(group);
    group.add(mesh);
    const side = Math.sign(node.translation[0]),
      rear = node.translation[2] < 0;
    let offset = [0, 0, 0],
      pivot,
      angle = 0;
    // The compressed disc includes a thin overlapping decal carrier.
    // Place the painted caliper just proud of that plate on both axles.
    if (kind === 'caliper') mesh.position.x = side * 0.0045;
    if (name === 'bumper_rear' && kind === 'trim') group.add(plateTag());
    if (kind === 'disc') {
      const bell = new T.Mesh(hardware.bell, hardware.alloy);
      bell.position.set(side * (rear ? 0.77 : 0.788), axleY(rear), rear ? -1.289 : 1.1665);
      bell.rotation.z = (-side * Math.PI) / 2;
      if (rear) bell.scale.y = 1.1;
      group.add(bell);
    }
    if (name.startsWith('wheel_')) {
      pivot = [side * (rear ? 0.77 : 0.788), axleY(rear), rear ? -1.289 : 1.1665];
      wheels.push(group);
      offset = [side * 0.92, 0.17, 0];
      if (kind === 'rim') {
        const cap = new T.Mesh(hardware.cap, hardware.capMaterial);
        cap.rotation.y = (side * Math.PI) / 2;
        cap.position.x = side * ((rear ? 0.971 : 0.846) * 0.148);
        group.add(cap);
      }
      if (kind === 'tire') {
        footprint.push(
          shadow(pivot[0], pivot[2], 0.72, 1.17, 0.92),
          shadow(pivot[0], pivot[2], 0.49, 0.42, 1),
        );
      }
    } else if (name.startsWith('brake')) offset = [side * 0.45, 0.17, 0];
    else if (name === 'hood') offset = [0, 0.73, 0.32];
    else if (name === 'roof') offset = [0, 0.91, -0.06];
    else if (name === 'wing') {
      offset = [0, 0.73, -0.59];
      if (kind === 'carbon') {
        const flapGeometry = extractFlap(geometry);
        if (flapGeometry) {
          activeFlap = new T.Group();
          activeFlap.position.set(0, 1.234, -2.137);
          group.add(activeFlap);
          const flapMesh = new T.Mesh(flapGeometry, m);
          flapMesh.position.copy(activeFlap.position).negate();
          activeFlap.add(flapMesh);
        }
      }
    } else if (/door_|mirror_|glass_side/.test(name)) {
      offset = [side * 0.61, 0.21, 0];
      pivot = [side * 0.83, 0.52, 0.76];
      angle = -side * 0.76;
    } else if (name === 'glass_rear' || name === 'decklid') offset = [0, 0.52, -0.24];
    else if (name === 'glass_windshield') offset = [0, 0.48, 0.12];
    else if (name.startsWith('skirt')) offset = [side * 0.65, -0.08, 0];
    else if (/headlight|bumper_front|radiator/.test(name))
      offset = [0, name.startsWith('headlight') ? 0.38 : 0.04, 0.75];
    else if (name.startsWith('fender')) offset = [side * 0.42, 0.36, 0.19];
    else if (/taillight|bumper_rear|diffuser|exhaust/.test(name)) offset = [0, 0.06, -0.73];
    if (pivot) {
      group.position.set(...pivot);
      mesh.position.copy(group.position).negate();
    }
    if (offset.some(Boolean))
      moves.push({
        group,
        name,
        angle,
        offset: V(...offset),
        start: group.position.clone(),
        wheel: name.startsWith('wheel'),
      });
    if (name.startsWith('headlight') && kind === 'light_emissive_front') {
      for (const [x, y, z, w, h, alpha] of [
        [0.698, 0.68, 1.598, 0.34, 0.34, 0.12],
        [0.698, 0.68, 1.598, 0.72, 0.036, 0.1],
        [0.641, 0.712, 1.577, 0.108, 0.092, 0.68],
        [0.755, 0.712, 1.577, 0.108, 0.092, 0.68],
        [0.641, 0.647, 1.575, 0.108, 0.092, 0.68],
        [0.755, 0.647, 1.575, 0.108, 0.092, 0.68],
      ]) {
        const spot = new T.Sprite(
          new T.SpriteMaterial({
            map: flare,
            color: 0xe0ecff,
            blending: T.AdditiveBlending,
            transparent: true,
            depthWrite: false,
            depthTest: false,
          }),
        );
        spot.position.set(side * x, y, z);
        spot.scale.set(w, h, 1);
        spot.userData.alpha = alpha;
        spot.userData.side = side;
        group.add(spot);
        spots.push(spot);
      }
    }
  }
  let rw = 0,
    rh = 0,
    spin = 0,
    last = '',
    lastAt = 0,
    load = 0,
    quality = 1,
    frames = 0;
  function paint(s) {
    const { w, h, px, py, angle, stretch, dt, time, energy, axle, anchor } = s;
    const brake = 0,
      flap = stretch,
      still = false,
      aspect = w / h,
      mobile = aspect <= 1;
    // The projected axle stays at the same focal point as the visor flare.
    const az = mix(angle, 90, axle),
      el = mix(8.7 + py * 3 + stretch * 20, 0, axle);
    const focus = mix(
      Math.max(mobile ? 5.36 : 6.14, aspect * 3.67),
      Math.max(mobile ? 6.74 : 7.56, aspect * 5.56),
      stretch,
    );
    const fw = mix(focus, Math.min(0.94, aspect * 1.04), axle);
    const tx = axle * 0.794,
      ty = mix(0.638 + stretch * 0.29, 0.3225, axle),
      tz = 1.1665 * axle;
    const sx = 0.5,
      sy = mix(anchor, 0.5 - 0.07 * s.exit, axle),
      fov = mix(21, 27, axle);
    const room = energy,
      q = axle;
    camera.fov = fov;
    const distance = fw / (2 * Math.tan(0.5 * fov * rad) * aspect);
    const eye = (s) => Math.sin(s * rad),
      cs = (s) => Math.cos(s * rad);
    const signature = [
      q.toFixed(5),
      w,
      h,
      az.toFixed(3),
      el.toFixed(3),
      sy,
      stretch.toFixed(4),
      brake.toFixed(4),
      flap.toFixed(4),
      energy.toFixed(2),
      quality,
    ].join('/');
    const rolling = room > 0.03;
    const finishing = last === signature && !rolling && quality < 1 && time - lastAt > 0.15;
    if (last === signature && !rolling && !finishing) return;
    if (finishing) quality = 1;
    const gap = time - lastAt;
    if (!still && !finishing && gap > 0 && gap < 0.15) {
      frames++;
      load += gap;
      if (frames === 30) {
        if (load > 1.16) quality = Math.max(0.65, quality - 0.15);
        else if (load < 0.59) quality = Math.min(1, quality + 0.05);
        frames = 0;
        load = 0;
      }
    }
    last = signature;
    lastAt = time;
    const pixelRatio = software
      ? Math.min(0.86, Math.sqrt(235000 / (w * h)))
      : Math.min(Math.max(w <= 700 ? 1.55 : 1, devicePixelRatio), 1.75, Math.sqrt(3000000 / (w * h))) *
        Math.max(w <= 700 ? 0.88 : 0.65, quality);
    const ww = Math.round(w * pixelRatio),
      hh = Math.round(h * pixelRatio);
    if (ww !== rw || hh !== rh) {
      renderer.setSize(ww, hh, false);
      rw = ww;
      rh = hh;
    }
    camera.aspect = aspect;
    camera.setViewOffset(w, h, (0.5 - sx) * w, (0.5 - sy) * h, w, h);
    camera.position.set(
      tx + distance * eye(az) * cs(el),
      ty + distance * eye(el),
      tz + distance * cs(az) * cs(el),
    );
    camera.lookAt(tx, ty, tz);
    sun.position.x = 1.7 + px * 0.47;
    edge.intensity = 2.15 + energy * 0.25;
    open.value = clamp(Math.max(stretch, brake) * 2.1);
    footprint.forEach((s, i) => (s.material.opacity = (i % 2 ? 1 : 0.92) * (1 - open.value)));
    const visibility = clamp((cs(az) - 0.15) * 2.1) * clamp((24 - el) * 0.1);
    spots.forEach((spot) => {
      spot.material.opacity =
        spot.userData.alpha *
        visibility *
        clamp((cs(az) + spot.userData.side * eye(az) * 0.52) * 1.6) *
        (0.9 + energy * 0.5);
    });
    spin = energy * 3.5;
    for (const wheel of wheels) wheel.rotation.x = spin;
    for (const m of moves) {
      m.group.position
        .copy(m.start)
        .addScaledVector(m.offset, m.wheel ? Math.max(stretch, brake * 0.77) : stretch);
      if (m.wheel) m.group.position.z -= brake * 1.12;
      if (m.angle) m.group.rotation.y = stretch * m.angle;
    }
    if (activeFlap) activeFlap.rotation.x = -flap * (flap < 0 ? 0.77 : 0.165);
    renderer.render(scene, camera);
  }
  return { paint, software };
}
