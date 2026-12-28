import * as T from './three.module.min.js';
import { V, tau, clamp, smooth, mix, kit, surface } from './plumage.js';
const { cos, sin, pow, PI } = Math;
export function swift(scene) {
  const mat = surface();
  const { node, put, fuse, ball, ring, bar, pin, tube, patch, bolt } = kit(mat);
  const root = node(scene),
    body = node(root),
    head = node(body, -1.04, 0.105, 0),
    main = node(body),
    breast = node(body),
    bill = node(head),
    crown = node(head);
  const wings = [],
    tail = [],
    vanes = [],
    eyes = [],
    covers = [],
    feet = [];
  // A curved airfoil. Front and back slopes meet at a raised vein.
  function blade(parent, start, end, width, id, curve = 0, flex = 0, skew = 0, detail = 16) {
    const [x, y, z] = start,
      [dx, dy, dz] = end.map((p, i) => p - start[i]);
    const len = Math.hypot(dx, dy),
      nx = -dy / len,
      ny = dx / len;
    const geom = patch(detail, 8, (u, v) => {
      const rib = sin(PI * u);
      const wd = width * (0.13 * (1 - u) + pow(Math.max(0.00005, rib), 0.59) * (0.77 + 0.48 * u));
      const span = (v - 0.5) * wd;
      const offset = span + rib * curve;
      const az = dz * u + rib * (flex + wd * (0.153 - 0.16 * Math.abs(v - 0.43) * 2)) + span * skew;
      return [x + dx * u + nx * offset, y + dy * u + ny * offset, z + az, 0.62 + 0.38 * smooth(v, 0, 0.33)];
    });
    put(parent, geom, id);
    return geom;
  }
  // Sculpted concentric shell plates. Each longitudinal segment has its own lip.
  function armor(parent, rings, id, start = 0, end = tau, n = 62) {
    const curve = new T.CatmullRomCurve3(rings.map((v) => V(...v)));
    const g = patch(rings.length * 3, n, (u, v) => {
      const p = curve.getPoint(u),
        a = mix(start, end, v);
      const d = Math.min(u, 1 - u);
      return [p.x, p.z + p.y * cos(a), p.y * sin(a) * 0.92, 0.59 + 0.41 * smooth(d, 0, 0.095)];
    });
    put(parent, g, id);
  }
  // Floating graphite spine, independent neck gimbal and nested ceramic plates.
  ball(main, [0.09, 0, 0], [1.16, 0.532, 0.487], 9, 43);
  for (let i = 0; i < 11; i++) {
    const x = -0.98 + i * 0.166;
    const r = 0.531 * Math.sqrt(1 - ((x - 0.09) / 1.29) ** 2);
    ring(main, [x, 0.04, 0], r, 0.032, i === 3 || i === 7 ? 4 : 3, 'x');
  }
  armor(
    main,
    [
      [-0.81, 0.32, 0.034],
      [-0.65, 0.503, 0.023],
      [-0.33, 0.616, 0],
      [0.09, 0.608, -0.016],
      [0.4, 0.542, -0.022],
      [0.63, 0.43, 0],
      [0.73, 0.35, 0.01],
    ],
    3,
  );
  armor(
    breast,
    [
      [-0.844, 0.34, 0.026],
      [-0.71, 0.497, 0.02],
      [-0.51, 0.601, 0.015],
      [-0.19, 0.668, 0.021],
      [0.2, 0.631, 0.004],
      [0.425, 0.54, -0.007],
      [0.459, 0.505, 0],
    ],
    2,
    1.42,
    4.87,
  );
  armor(
    breast,
    [
      [-0.84, 0.337, 0.021],
      [-0.65, 0.542, 0.015],
      [-0.51, 0.612, 0],
      [-0.31, 0.662, 0.01],
      [-0.23, 0.631, 0],
    ],
    6,
    2.1,
    4.19,
  );
  armor(
    main,
    [
      [0.436, 0.477, 0.02],
      [0.521, 0.498, 0.009],
      [0.81, 0.391, 0.001],
      [1.13, 0.263, -0.017],
      [1.266, 0.206, -0.016],
    ],
    1,
  );
  armor(
    main,
    [
      [0.56, 0.489, 0.03],
      [0.63, 0.487, 0.018],
      [0.97, 0.384, -0.012],
      [1.41, 0.257, -0.025],
      [1.59, 0.138, -0.021],
    ],
    3,
    -1.52,
    1.52,
  );
  for (let i = 0; i < 4; i++)
    ring(main, [1.12 + i * 0.09, -0.02, 0], 0.246 - 0.021 * i, 0.019, i === 1 ? 4 : 5, 'x');
  for (let s of [-1, 1]) {
    const side = node(main);
    side.scale.z = s;
    for (let i = 0; i < 7; i++) {
      const x = 0.25 + i * 0.081;
      tube(
        side,
        [
          [x, 0.12, 0.593 - 0.26 * (x - 0.25)],
          [x + 0.25, 0.03, 0.49 - 0.36 * (x - 0.25)],
          [x + 0.52, -0.035, 0.371 - 0.29 * (x - 0.25)],
        ],
        0.018,
        i === 2 ? 4 : 3,
      );
    }
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const scale = node(body);
      scale.scale.z = s;
      covers.push({ scale, s, t });
      blade(
        scale,
        [-0.09, 0.46 - 0.76 * t, 0.425 + 0.136 * sin(t * PI)],
        [1.88 - 0.43 * t, 0.29 - 0.74 * t, 0.122],
        0.26,
        10.06 + 0.84 * t,
        0.062 + 0.04 * t,
        0.17,
        0.1,
      );
      blade(
        scale,
        [-0.33, 0.34 - 0.62 * t, 0.469 + 0.13 * sin(t * PI)],
        [0.88 + 0.39 * t, 0.19 - 0.56 * t, 0.44 - 0.15 * t],
        0.188,
        11 + t * 0.65,
        0.042,
        0.084,
        0.2,
      );
    }
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      blade(
        side,
        [-0.68, -0.08 - 0.3 * t, 0.44 - t * 0.1],
        [-0.13 + t * 0.37, -0.35 - 0.285 * t, 0.49 - 0.34 * t],
        0.116,
        13 + 0.66 * t,
        0.022,
        0.07,
        0.28,
      );
    }
    // Body perforations and connections under the shoulder.
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 11 - j * 2; i++) {
        const x = -0.31 + i * 0.041 + j * 0.025,
          y = -0.296 - j * 0.04;
        const r = 0.647 - 0.19 * (x + 0.04) ** 2;
        pin(side, x, y, 0.92 * Math.sqrt(r * r - y * y) + 0.012, 0.012, 0.014, 9, 7);
      }
    const foot = node(body, 0.43, -0.33, 0.196 * s);
    feet.push(foot);
    ball(foot, [0, 0, 0], [0.145, 0.128, 0.16], 3);
    bar(foot, [0.02, 0.01, 0], [0.33, -0.21, 0.06 * s], 0.057, 3, 0.038);
    bar(foot, [0.33, -0.21, 0.06 * s], [0.25, -0.253, 0.04 * s], 0.043, 4, 0.028);
    ball(foot, [0.33, -0.21, 0.06 * s], [0.058, 0.061, 0.061], 1, 14);
    for (let i = 0; i < 3; i++)
      tube(
        foot,
        [
          [0.25, -0.253, 0.04 * s],
          [0.16, -0.287, 0.092 * (i - 1)],
          [0.108, -0.265, 0.096 * (i - 1)],
          [0.134, -0.239, 0.071 * (i - 1)],
        ],
        0.013,
        5,
      );
  }
  // Independent optical barrels. Each has a dark rubber spacer under the lens.
  ball(head, [0, 0, 0], [0.521, 0.5, 0.477], 3, 48);
  armor(
    crown,
    [
      [-0.541, 0.061, -0.016],
      [-0.499, 0.234, 0.021],
      [-0.363, 0.421, 0.037],
      [-0.127, 0.534, 0.03],
      [0.135, 0.529, 0.014],
      [0.31, 0.454, 0.014],
      [0.433, 0.312, 0.04],
    ],
    2,
    -1.53,
    1.53,
  );
  armor(
    head,
    [
      [-0.52, 0.149, -0.038],
      [-0.401, 0.326, -0.053],
      [-0.12, 0.461, -0.041],
      [0.158, 0.477, -0.01],
      [0.355, 0.357, 0.014],
    ],
    3,
    1.58,
    4.708,
  );
  armor(
    head,
    [
      [0.298, 0.403, 0.025],
      [0.354, 0.405, 0.022],
      [0.509, 0.324, 0],
      [0.596, 0.304, -0.009],
    ],
    5,
  );
  for (let i = 0; i < 6; i++)
    ring(head, [0.36 + i * 0.035, 0, 0], 0.379 - i * 0.014, 0.013, i === 2 ? 4 : i === 3 ? 8 : 3, 'x');
  for (let s of [-1, 1]) {
    const side = node(head);
    side.scale.z = s;
    const eye = node(side, -0.115, 0.086, 0.402);
    eye.rotation.y = -0.22;
    eye.rotation.x = -0.14;
    pin(eye, 0, 0, 0.038, 0.264, 0.098, 9, 64);
    for (const [radius, depth, width, id] of [
      [0.256, 0.08, 0.019, 3],
      [0.238, 0.09, 0.014, 1],
      [0.216, 0.099, 0.009, 4],
      [0.188, 0.106, 0.019, 5],
      [0.173, 0.116, 0.005, 1],
      [0.154, 0.121, 0.009, 6],
    ])
      ring(eye, [0, 0, depth], radius, width, id);
    for (let j = 0; j < 48; j++) {
      const a = (j * tau) / 48;
      bar(
        eye,
        [0.225 * cos(a), 0.225 * sin(a), 0.1],
        [(0.225 + (j % 4 ? 0.005 : 0.012)) * cos(a), (0.225 + (j % 4 ? 0.005 : 0.012)) * sin(a), 0.102],
        0.0024,
        j % 4 ? 9 : 2,
        0.0023,
        5,
      );
    }
    const bearing = node(eye, 0, 0, 0.122),
      lens = node(eye, 0, 0, 0.122);
    eyes.push({ eye, lens, bearing, s });
    ring(bearing, [0, 0, 0], 0.147, 0.009, 3);
    ring(bearing, [0, 0, 0.006], 0.135, 0.0023, 8);
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12;
      pin(bearing, 0.151 * cos(a), 0.151 * sin(a), 0.001, 0.008, 0.017, 4, 8);
    }
    ball(lens, [0, 0, 0], [0.161, 0.161, 0.079], 7, 42);
    ring(lens, [0, 0, 0.061], 0.107, 0.005, 6);
    ring(lens, [0, 0, 0.068], 0.092, 0.002, 8);
    ball(lens, [-0.038, 0.052, 0.072], [0.024, 0.012, 0.005], 2, 10);
    for (let i = 0; i < 4; i++) {
      const k = i / 3;
      blade(
        side,
        [-0.36, -0.09 - 0.048 * i, 0.32 - 0.037 * i],
        [0.58 - 0.18 * k, -0.015 - 0.42 * k, 0.277 - 0.082 * i],
        0.154,
        10.24 + 0.52 * k,
        -0.04,
        0.143 - i * 0.004,
        0.12,
      );
    }
    tube(
      side,
      [
        [0.014, 0.297, 0.396],
        [0.2, 0.233, 0.42],
        [0.4, 0.13, 0.338],
        [0.482, 0.066, 0.288],
      ],
      0.016,
      3,
    );
    for (let i = 0; i < 3; i++) bolt(side, 0.209 + i * 0.046, 0.159 - 0.04 * i, 0.415 - 0.014 * i, 0.015);
    for (let i = 0; i < 7; i++)
      pin(side, 0.107 + i * 0.026, 0.37 - i * 0.021, 0.357 + i * 0.004, 0.008, 0.012, 9, 9);
  }
  const jaw = node(bill);
  for (let s of [-1, 1]) {
    const g = patch(44, 18, (u, v) => {
      const a = PI * v,
        rad = 0.002 + 0.112 * (1 - u) ** 2 + 0.048 * Math.exp(-12 * u);
      return [
        -0.446 - 1.742 * u,
        -0.019 + 0.061 * u - 0.111 * u ** 2 + s * rad * sin(a) * 0.78,
        rad * cos(a) * 0.725,
        0.59 + 0.41 * sin(PI * v),
      ];
    });
    put(s === 1 ? bill : jaw, g, s === 1 ? 5 : 3);
  }
  for (let i = 0; i < 4; i++)
    ring(bill, [-0.503 - 0.038 * i, -0.023, 0], 0.105 - i * 0.009, 0.011, i === 1 ? 4 : 3, 'x');
  tube(
    bill,
    [
      [-0.562, 0.069, 0],
      [-0.97, 0.034, 0],
      [-1.45, 0.0, 0],
      [-2.157, -0.061, 0],
    ],
    0.004,
    3,
  );
  // Tapered steering fan, each vane has an independent hinge.
  for (let i = -5; i <= 5; i++) {
    const g = node(body, 1.031, -0.04, 0.037 * i),
      a = Math.abs(i) / 5;
    blade(
      g,
      [0, 0, 0],
      [1.89 + 0.44 * a * a, 0.165, -0.062 * a],
      0.323,
      10.08 + (0.46 + 0.079 * i),
      0.071,
      0.11,
      0.44,
      22,
    );
    blade(g, [0, 0, 0.021], [1.16 + 0.2 * a, 0.15, 0.082], 0.29, 12.12, 0.04, 0.055, 0.25, 17);
    tail.push({ g, i });
  }
  for (const s of [-1, 1]) {
    const shoulder = node(body, -0.283, 0.208, s * 0.421);
    const swing = node(shoulder);
    swing.scale.z = s;
    const arm = node(swing),
      wrist = node(arm, 0.209, 0.942, 0.087);
    wings.push({ shoulder, swing, arm, wrist, s });
    ball(arm, [0.017, 0.047, 0], [0.255, 0.27, 0.25], 5);
    for (const [r, h, z, id] of [
      [0.257, 0.064, 0.148, 1],
      [0.238, 0.05, 0.191, 3],
      [0.212, 0.041, 0.219, 9],
      [0.141, 0.053, 0.245, 4],
      [0.118, 0.05, 0.265, 1],
      [0.087, 0.053, 0.277, 5],
    ]) {
      pin(arm, 0, 0.043, z, r, h, id);
    }
    for (let i = 0; i < 14; i++) {
      const a = (i * tau) / 14;
      bolt(arm, 0.178 * cos(a), 0.043 + 0.178 * sin(a), 0.244, 0.018);
    }
    ring(arm, [0, 0.043, 0.305], 0.058, 0.009, 8);
    bar(arm, [0, 0.164, 0], [0.187, 0.949, 0.08], 0.113, 3, 0.088);
    bar(arm, [0.146, 0.21, 0.057], [0.324, 0.833, 0.099], 0.038, 1, 0.061);
    tube(
      arm,
      [
        [-0.127, 0.182, 0.06],
        [-0.112, 0.543, 0.098],
        [0.054, 0.912, 0.113],
        [0.16, 0.956, 0.118],
      ],
      0.022,
      4,
    );
    ball(arm, [0.21, 0.931, 0.07], [0.16, 0.17, 0.161], 3);
    ring(arm, [0.21, 0.931, 0.19], 0.104, 0.013, 1);
    bolt(arm, 0.21, 0.931, 0.216, 0.074);
    const count = s === 1 ? 9 : 8;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1),
        pivot = node(wrist, 0.28 * t, -0.267 * t, 0.102 * t);
      const x = 0.17 + 2.01 * sin(t * 1.39),
        y = 2.864 - 2.27 * pow(t, 1.43);
      const feather = blade(
        pivot,
        [0, 0, 0],
        [x, y, -0.066 + 0.24 * t],
        0.456 - 0.169 * t,
        10.02 + 0.93 * t,
        -0.205 + 0.158 * t,
        0.122 + sin(t * PI) * 0.04,
        -0.218 - 0.12 * t,
        32,
      );
      // A mechanical collar and a narrow, bright stiffener at each root.
      const along = V(x, y, 0).normalize(),
        q = V(-along.y, along.x, 0);
      bar(pivot, [0, 0, 0.035], [along.x * 0.44, along.y * 0.44, 0.119], 0.038, 3, 0.023, 10);
      bar(
        pivot,
        [along.x * 0.15, along.y * 0.15, 0.097],
        [along.x * 0.34, along.y * 0.34, 0.122],
        0.034,
        i % 3 === 0 ? 4 : 1,
        0.03,
        10,
      );
      pivot.userData.batch.shift();
      const m = new T.Mesh(feather, mat);
      pivot.add(m);
      const hinge = fuse(pivot);
      vanes.push({ pivot, t, s, i, m, hinge });
    }
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 10; i++) {
        const k = i / 9,
          f = row / 3;
        const start = [0.03 + 0.08 * k + 0.08 * f, 0.753 - 0.5 * k - 0.08 * f, 0.125 + f * 0.096 + 0.076 * k];
        const end = [
          0.09 + 0.13 * f + (1.84 - f * 0.64) * sin(k * 1.69),
          2.27 - 1.73 * k ** 1.45 - 1.23 * f * (1 - k * 0.7),
          0.134 + 0.088 * k + 0.14 * f,
        ];
        blade(
          arm,
          start,
          end,
          0.39 - 0.12 * f,
          row === 2 ? 11 + 0.74 * k : 10.1 + 0.73 * k,
          -0.099,
          0.104,
          0.33,
          19,
        );
      }
    }
  }
  const pieces = [];
  root.traverse((g) => {
    if (g.userData.batch) pieces.push(g);
  });
  pieces.forEach((g) => fuse(g));
  let phase = 1;
  function beat(t, dt, { x = 0, y = 0, open = 0, hold = 0, tempo = 1, fan = 0 } = {}) {
    phase += dt * (7.95 + 1.65 * sin(t * 1.79)) * tempo;
    mat.uniforms.phase.value = t;
    const a = phase,
      f = 1 - hold,
      bob = sin(a * 2);
    head.rotation.set(
      0.132 * clamp(y, -1, 1),
      x * 0.38 + 0.088 * sin(t * 1.75),
      0.36 + 0.116 * sin(t * 2.7) + 0.032 * bob * f - y * 0.25,
      'ZXY',
    );
    head.position.x = -1.04 - 0.044 * sin(t * 2.7) - open * 0.56;
    crown.position.y = 0.43 * open;
    bill.position.x = -0.47 * open;
    jaw.rotation.z = 0.014 * Math.max(0, cos(t * 3.13)) ** 22;
    jaw.position.y = 0.446 * jaw.rotation.z;
    breast.position.y = -open * 0.52;
    for (const { eye, lens, bearing, s } of eyes) {
      eye.position.z = 0.402 + 0.412 * open;
      eye.rotation.z = 0.31 * t + 0.72 * open;
      bearing.position.z = 0.122 + 0.23 * open;
      bearing.rotation.z = -3.6 * open - 1.6 * t;
      lens.position.z = 0.122 + 0.477 * open + 0.017 * sin(t * 2.64);
      lens.rotation.set(y * 0.12, -x * 0.17 * s, 0.06 * sin(2 * t));
    }
    for (const { scale, t: k } of covers) {
      scale.position.z = scale.scale.z * open * (0.25 + 0.42 * k);
      scale.position.y = open * (0.2 - 0.56 * k);
    }
    for (const [index, foot] of feet.entries())
      foot.rotation.z = 0.095 * cos(t * 4.82 + index * 0.8) - open * 0.61;
    for (const { s, shoulder, swing, arm, wrist } of wings) {
      const beat = sin(a + 0.09 * s),
        w = cos(a - 0.19);
      shoulder.position.z = s * (0.421 + open * 0.46);
      shoulder.position.y = 0.208 + 0.56 * open;
      swing.rotation.set(
        s * (0.29 + (0.63 - 0.61 * beat) * f + 0.12 * open),
        s * (-0.26 + 0.26 * w * f + 0.054 * s),
        -0.065 + 0.173 * beat * f + 0.14 * open,
        'ZXY',
      );
      arm.rotation.z = -0.024 - 0.13 * w * f;
      wrist.rotation.x = -0.15 * cos(a - 0.3) * f;
      wrist.rotation.z = 0.18 * cos(a - 0.11) * f;
    }
    for (const { t: k, pivot } of vanes) {
      pivot.rotation.x = 0.175 * sin(a - 0.8 - k * 0.88) * f + 0.063 * k;
      pivot.rotation.y = -0.23 + 0.45 * cos(a - 0.25 - k * 0.87) * f - 0.25 * open;
      pivot.rotation.z = 0.09 * cos(a - k * 0.47) * f + (0.53 - k) * (0.29 * open + 0.22 * fan);
      pivot.position.y = -0.267 * k + 0.5 * open * (1 - k);
    }
    for (const { g, i } of tail) {
      g.rotation.set(
        0.14 + 0.083 * i,
        -0.055 * i * (1 + 0.35 * sin(t * 2.5) + 0.72 * open),
        -0.17 + 0.062 * i + 0.043 * bob * f + 0.074 * cos(2 * t + i * 0.082),
        'ZXY',
      );
      g.position.x = 1.031 + 0.578 * open;
    }
  }
  return {
    root,
    body,
    head,
    eyes,
    vanes,
    beat,
    mat,
    wings,
    get stroke() {
      return Math.floor((phase + PI * 0.5) / tau);
    },
  };
}
