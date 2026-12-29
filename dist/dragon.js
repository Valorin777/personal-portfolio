import * as T from './three.module.min.js';
import { V, tau, clamp, smooth, mix, kit, surface } from './lacquer.js';
const { sin, cos, pow, PI, abs } = Math;
const axis = V(0, 0, 1);
const spline = (values) =>
  new T.CatmullRomCurve3(
    values.map((p) => V(...p)),
    false,
    'catmullrom',
    0.46,
  );
const squared = (x, n) => Math.sign(x) * pow(abs(x), n);
export function dragon(scene, low = false, archive = false) {
  const mat = surface();
  const { node, put, fuse, ball, ring, bar, pin, tube, patch, bolt } = kit(mat);
  const root = node(scene),
    head = node(root),
    jaw = node(head, -0.12, -0.16, 0),
    throat = node(head, -0.73, -0.17, 0);
  const hinges = [],
    tendrils = [],
    parts = [],
    pupils = [],
    scutes = [],
    legs = [],
    plates = [];
  const thickness = (i) => (low ? Math.max(4, Math.round(i * 0.68)) : i);
  // Tapered cross-sections sampled along a curved horn, fang or claw.
  function tooth(parent, path, id, detail = 15, radial = 10, flatten = 1) {
    const curve = spline(path.map(([x, y, z]) => [x, y, z]));
    const rad = spline(path.map((a) => [a[3], 0, 0]));
    const n = thickness(detail),
      m = thickness(radial),
      rings = [];
    let cross = V(0, 0, 1);
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        origin = curve.getPoint(u),
        tan = curve.getTangent(u);
      if (abs(cross.dot(tan)) > 0.998) cross = V(1, 0, 0);
      const a = V().crossVectors(cross, tan).normalize(),
        b = V().crossVectors(tan, a).normalize();
      cross = b.clone();
      const r = Math.max(0.0007, rad.getPoint(u).x);
      rings.push({ origin, a: a.multiplyScalar(r), b: b.multiplyScalar(r * flatten) });
    }
    const geo = patch(n, m, (u, v) => {
      const { origin, a, b } = rings[Math.round(u * n)],
        p = origin
          .clone()
          .addScaledVector(a, cos(v * tau))
          .addScaledVector(b, sin(v * tau));
      return [...p.toArray(), 0.64 + 0.36 * smooth(u, 0.01, 0.28)];
    });
    put(parent, geo, id);
    return geo;
  }
  // A repoussé plate with a raised keel spanning three independently curved rails.
  function shell(parent, l, c, r, id, detail = 11, steps = 6) {
    const rails = [l, c, r].map(spline),
      n = thickness(detail);
    const bands = Array.from({ length: n + 1 }, (_, i) => rails.map((curve) => curve.getPoint(i / n)));
    const geo = patch(n, steps, (u, v) => {
      const [left, crest, right] = bands[Math.round(u * n)],
        s = 2 * v - 1,
        f = abs(s);
      const p = crest.clone().lerp(s < 0 ? left : right, 0.45 * f + 0.55 * f * f);
      return [...p.toArray(), 0.65 + 0.35 * smooth(u, 0, 0.32)];
    });
    if (parent) put(parent, geo, id);
    return geo;
  }
  function skull(parent, sections, id, detail = 4) {
    const line = spline(sections.map(([x, y, z]) => [x, y, z])),
      rad = spline(sections.map((a) => [a[3], 0, 0]));
    const g = patch(thickness((sections.length - 1) * detail), thickness(32), (u, v) => {
      const p = line.getPoint(u),
        r = rad.getPoint(u).x;
      return [
        p.x,
        p.y + p.z * squared(cos(tau * v), 0.73),
        r * squared(sin(tau * v), 0.71),
        0.76 + 0.24 * smooth(u, 0, 0.21),
      ];
    });
    put(parent, g, id);
  }
  function mirror(host, side) {
    const g = node(host);
    g.scale.z = side;
    return g;
  }
  function lock(g, x, y, z, r) {
    for (const [k, d, h, id] of [
      [1, 0, 0.09, 9],
      [0.925, 0.038, 0.045, 4],
      [0.8, 0.073, 0.043, 3],
      [0.58, 0.1, 0.041, 5],
      [0.45, 0.12, 0.026, 1],
      [0.33, 0.14, 0.026, 9],
      [0.226, 0.15, 0.021, 8],
    ])
      pin(g, x, y, z + d * r, r * k, h * r, id, 20);
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8;
      pin(g, x + r * 0.677 * cos(a), y + r * 0.677 * sin(a), z + 0.109 * r, r * 0.054, 0.019, 4, 6);
    }
  }
  // The central ridge of the skull flows forward into a flared muzzle.
  if (!archive) {
    skull(
      head,
      [
        [0.68, 0.016, 0.028, 0.03],
        [0.46, 0.057, 0.395, 0.362],
        [0.13, 0.052, 0.538, 0.474],
        [-0.19, 0.102, 0.541, 0.477],
        [-0.432, 0.064, 0.451, 0.417],
        [-0.78, 0.036, 0.254, 0.306],
        [-1.11, 0.03, 0.175, 0.273],
        [-1.41, 0.044, 0.213, 0.331],
        [-1.617, 0.058, 0.191, 0.295],
        [-1.718, 0.013, 0.105, 0.197],
        [-1.73, 0.014, 0.025, 0.02],
      ],
      3,
    );
    skull(
      head,
      [
        [-0.27, -0.153, 0.235, 0.32],
        [-0.81, -0.133, 0.118, 0.313],
        [-1.165, -0.118, 0.069, 0.294],
        [-1.49, -0.104, 0.094, 0.341],
        [-1.694, -0.065, 0.08, 0.23],
        [-1.718, -0.07, 0.011, 0.036],
      ],
      7,
    );
    skull(
      jaw,
      [
        [0.336, 0.0, 0.061, 0.099],
        [0.085, -0.04, 0.253, 0.34],
        [-0.3, -0.094, 0.25, 0.329],
        [-0.686, -0.141, 0.156, 0.264],
        [-1.02, -0.121, 0.102, 0.245],
        [-1.29, -0.093, 0.138, 0.3],
        [-1.494, -0.039, 0.109, 0.212],
        [-1.536, 0.005, 0.034, 0.044],
      ],
      5,
    );
    skull(
      jaw,
      [
        [-0.23, 0.037, 0.086, 0.32],
        [-0.672, -0.026, 0.066, 0.247],
        [-1.072, -0.056, 0.058, 0.219],
        [-1.371, -0.022, 0.074, 0.27],
        [-1.464, -0.016, 0.031, 0.196],
      ],
      7,
    );
    ball(throat, [0.04, 0, 0], [0.26, 0.158, 0.225], 19);
    const tongue = node(jaw);
    tooth(
      tongue,
      [
        [-0.23, 0.05, 0, 0.14],
        [-0.72, 0.026, 0, 0.128],
        [-1.11, 0.031, 0, 0.099],
        [-1.31, 0.068, 0, 0.014],
      ],
      7,
      14,
      9,
      1.42,
    );
    for (const side of [-1, 1]) {
      const face = mirror(head, side),
        lower = mirror(jaw, side);
      const cheek = node(face),
        brow = node(face),
        rack = node(face),
        chin = node(lower);
      parts.push({ cheek, brow, rack, chin, side });
      // Split ceramic nose, gold curled lip, stepped bridge and nostril.
      shell(
        face,
        [
          [-1.724, -0.068, 0.011],
          [-1.601, -0.077, 0.232],
          [-1.416, -0.086, 0.352],
          [-1.038, -0.121, 0.294],
          [-0.83, -0.102, 0.324],
        ],
        [
          [-1.752, 0.062, 0.032],
          [-1.66, 0.137, 0.274],
          [-1.449, 0.145, 0.372],
          [-1.077, 0.085, 0.306],
          [-0.83, -0.102, 0.324],
        ],
        [
          [-1.71, 0.123, 0.002],
          [-1.55, 0.272, 0.09],
          [-1.358, 0.24, 0.21],
          [-1.12, 0.162, 0.213],
          [-0.83, -0.102, 0.324],
        ],
        11.4,
        16,
      );
      tooth(
        face,
        [
          [-1.738, -0.082, 0.008, 0.021],
          [-1.626, -0.094, 0.261, 0.033],
          [-1.43, -0.103, 0.354, 0.034],
          [-1.087, -0.137, 0.302, 0.027],
          [-0.733, -0.123, 0.337, 0.028],
          [-0.438, -0.071, 0.426, 0.001],
        ],
        4,
        21,
      );
      const nostril = node(face, -1.521, 0.178, 0.296);
      nostril.rotation.set(-0.56, -0.39, 0.42, 'YXZ');
      nostril.scale.set(1, 0.52, 1);
      ball(nostril, [0, 0, 0.006], [0.137, 0.133, 0.035], 9, 16);
      ring(nostril, [0, 0, 0.027], 0.119, 0.022, 4, 'z', 22);
      ring(nostril, [0, 0, 0.034], 0.084, 0.008, 19, 'z', 22);
      tooth(
        face,
        [
          [-1.334, 0.16, 0.22, 0.076],
          [-1.28, 0.302, 0.231, 0.068],
          [-1.17, 0.394, 0.174, 0.001],
        ],
        15,
        10,
        9,
      );
      for (let j = 0; j < 4; j++) {
        const q = -1.263 + j * 0.177,
          level = 0.194 + 0.049 * j + 0.014 * j * j;
        shell(
          face,
          [
            [q, level - 0.052, 0.135],
            [q + 0.06, level - 0.119, 0.29],
            [q + 0.31, level - 0.113, 0.337],
          ],
          [
            [q, level + 0.038, 0.036],
            [q + 0.139, level + 0.038, 0.139],
            [q + 0.31, level - 0.113, 0.337],
          ],
          [
            [q - 0.059, level + 0.013, 0],
            [q + 0.154, level + 0.114, 0.005],
            [q + 0.31, level - 0.113, 0.337],
          ],
          j === 1 ? 10 : 11,
          8,
        );
      }
      // An inset, faceted eye with an actual moving pupil and a separate upper lid.
      const orbit = node(face, -0.438, 0.225, 0.408);
      orbit.rotation.set(-0.194, -0.439, 0.22, 'YXZ');
      ball(orbit, [0, 0, 0.008], [0.263, 0.173, 0.077], 9);
      const eye = node(orbit);
      pupils.push({ eye, side });
      shell(
        eye,
        [
          [-0.214, -0.017, 0.021],
          [-0.07, -0.078, 0.097],
          [0.073, -0.052, 0.09],
          [0.217, 0.071, 0],
        ],
        [
          [-0.214, -0.017, 0.023],
          [-0.079, 0.012, 0.135],
          [0.062, 0.037, 0.125],
          [0.217, 0.071, 0],
        ],
        [
          [-0.214, -0.017, 0.021],
          [-0.068, 0.086, 0.11],
          [0.071, 0.118, 0.082],
          [0.217, 0.071, 0],
        ],
        8,
        18,
      );
      ball(eye, [-0.052, 0.009, 0.138], [0.068, 0.084, 0.013], 17, 21);
      ball(eye, [-0.054, 0.012, 0.152], [0.015, 0.084, 0.008], 18, 19);
      ball(eye, [-0.081, 0.046, 0.16], [0.016, 0.013, 0.005], 2, 10);
      tooth(
        face,
        [
          [-0.694, 0.113, 0.304, 0.015],
          [-0.531, 0.069, 0.442, 0.048],
          [-0.328, 0.097, 0.526, 0.041],
          [-0.094, 0.23, 0.53, 0.002],
        ],
        4,
        13,
        9,
      );
      shell(
        brow,
        [
          [-0.746, 0.164, 0.311],
          [-0.554, 0.256, 0.492],
          [-0.38, 0.338, 0.573],
          [-0.118, 0.45, 0.569],
          [0.316, 0.711, 0.516],
        ],
        [
          [-0.778, 0.249, 0.23],
          [-0.526, 0.405, 0.498],
          [-0.304, 0.537, 0.562],
          [-0.086, 0.571, 0.624],
          [0.316, 0.711, 0.516],
        ],
        [
          [-0.627, 0.377, 0.051],
          [-0.43, 0.555, 0.178],
          [-0.1, 0.635, 0.343],
          [0.094, 0.659, 0.389],
          [0.316, 0.711, 0.516],
        ],
        10.7,
        21,
      );
      tooth(
        brow,
        [
          [-0.762, 0.163, 0.326, 0.003],
          [-0.571, 0.25, 0.498, 0.027],
          [-0.404, 0.326, 0.58, 0.033],
          [-0.132, 0.438, 0.589, 0.041],
          [0.317, 0.711, 0.517, 0.001],
        ],
        4,
        18,
        8,
      );
      tooth(
        brow,
        [
          [-0.63, 0.346, 0.247, 0.037],
          [-0.48, 0.481, 0.328, 0.045],
          [-0.179, 0.61, 0.406, 0.043],
          [0.223, 0.724, 0.512, 0.001],
        ],
        6,
        14,
      );
      shell(
        face,
        [
          [-0.645, 0.33, 0],
          [-0.434, 0.49, 0.263],
          [0.01, 0.621, 0.24],
          [0.411, 0.817, 0.009],
        ],
        [
          [-0.74, 0.366, 0],
          [-0.34, 0.645, 0.138],
          [0.047, 0.745, 0.112],
          [0.411, 0.817, 0.009],
        ],
        [
          [-0.65, 0.36, 0],
          [-0.38, 0.64, 0],
          [0.14, 0.826, 0],
          [0.411, 0.817, 0.009],
        ],
        13,
        12,
      );
      tooth(
        face,
        [
          [-0.748, 0.348, 0.001, 0.012],
          [-0.431, 0.627, 0.014, 0.022],
          [0.18, 0.815, 0.017, 0.024],
          [0.485, 0.911, 0.008, 0.002],
        ],
        4,
        12,
        8,
      );
      // Exposed rotary cheek joint, overlapping armour and gill blades.
      lock(face, 0.058, 0.009, 0.465, 0.213);
      shell(
        cheek,
        [
          [-0.663, -0.046, 0.381],
          [-0.37, -0.154, 0.5],
          [0.121, -0.271, 0.598],
          [0.715, -0.137, 0.757],
        ],
        [
          [-0.663, -0.046, 0.381],
          [-0.343, 0.004, 0.565],
          [0.19, -0.135, 0.662],
          [0.715, -0.137, 0.757],
        ],
        [
          [-0.663, -0.046, 0.381],
          [-0.313, 0.075, 0.476],
          [-0.087, -0.059, 0.515],
          [0.715, -0.137, 0.757],
        ],
        11.4,
        16,
      );
      for (let i = 0; i < 5; i++) {
        let h = 0.25 - 0.172 * i;
        const k = sin((i / 4) * PI),
          tip = [0.87 + k * 0.416, h + 0.48 - 0.094 * i, 0.52 + 0.2 * k];
        shell(
          cheek,
          [[-0.03, h - 0.09, 0.4], [0.277, h - 0.207, 0.501], [0.615, h - 0.198, 0.555], tip],
          [[-0.083, h + 0.033, 0.511], [0.271, h + 0.016, 0.69], [0.758, h + 0.077, 0.73], tip],
          [[-0.05, h + 0.11, 0.39], [0.344, h + 0.162, 0.476], [0.62, h + 0.179, 0.481], tip],
          i === 0 ? 10.3 : i === 3 ? 12.3 : 13.6,
          14,
        );
        tooth(
          cheek,
          [
            [0.19, h, 0.61, 0.017],
            [0.43, h + 0.012, 0.69, 0.018],
            [0.75, h + 0.079, 0.737, 0.011],
            [...tip, 0.001],
          ],
          i % 2 === 0 ? 4 : 6,
          10,
          6,
        );
      }
      // Branching antlers, turned cuffs and smaller secondary horns.
      const antler = node(rack, 0.041, 0.413, 0.363);
      antler.rotation.set(0.16, 0.08, -0.14);
      tooth(
        antler,
        [
          [0, 0, 0, 0.194],
          [0.064, 0.327, 0.055, 0.162],
          [0.288, 0.631, 0.117, 0.127],
          [0.716, 0.92, 0.19, 0.087],
          [1.019, 1.18, 0.223, 0.037],
          [1.162, 1.448, 0.185, 0.002],
        ],
        15,
        32,
        14,
      );
      tooth(
        antler,
        [
          [0.216, 0.588, 0.11, 0.094],
          [0.244, 0.883, 0.169, 0.074],
          [0.172, 1.102, 0.185, 0.041],
          [0.288, 1.379, 0.143, 0.001],
        ],
        15,
        16,
        11,
      );
      tooth(
        antler,
        [
          [0.638, 0.858, 0.172, 0.07],
          [0.89, 0.899, 0.341, 0.047],
          [1.286, 1.114, 0.362, 0.002],
        ],
        15,
        14,
        9,
      );
      tooth(
        antler,
        [
          [0.026, 0.24, 0.044, 0.103],
          [-0.12, 0.442, 0.107, 0.081],
          [-0.132, 0.749, 0.131, 0.002],
        ],
        15,
        11,
        10,
      );
      for (let i = 0; i < 6; i++)
        ring(
          antler,
          [0.008 + i * 0.005, 0.046 * i + 0.047, 0.01 * i],
          0.192 - 0.004 * i,
          i === 4 ? 0.009 : 0.027,
          [5, 3, 4, 3, 8, 4][i],
          'y',
          25,
        );
      tooth(
        rack,
        [
          [0.073, 0.361, 0.324, 0.15],
          [0.438, 0.527, 0.49, 0.148],
          [0.818, 0.695, 0.557, 0.069],
          [1.37, 0.761, 0.693, 0.001],
        ],
        10,
        18,
        10,
      );
      // Articulated lower jaw, canine teeth and tusks curling back up.
      shell(
        chin,
        [
          [-1.48, -0.09, 0.147],
          [-1.317, -0.238, 0.22],
          [-0.739, -0.287, 0.193],
          [-0.316, -0.342, 0.221],
          [0.258, -0.377, 0.415],
        ],
        [
          [-1.534, -0.013, 0.167],
          [-1.278, -0.126, 0.31],
          [-0.741, -0.157, 0.299],
          [-0.243, -0.236, 0.473],
          [0.258, -0.377, 0.415],
        ],
        [
          [-1.498, 0.021, 0.143],
          [-1.302, -0.003, 0.279],
          [-0.661, -0.034, 0.261],
          [-0.207, 0.128, 0.344],
          [0.258, -0.377, 0.415],
        ],
        10,
        17,
      );
      tooth(
        chin,
        [
          [-1.498, 0.023, 0.163, 0.021],
          [-1.31, -0.004, 0.296, 0.026],
          [-0.646, -0.027, 0.276, 0.021],
          [-0.21, 0.11, 0.386, 0.017],
          [-0.076, 0.152, 0.398, 0.001],
        ],
        4,
        17,
      );
      tooth(
        chin,
        [
          [-1.27, -0.193, 0.251, 0.086],
          [-1.411, -0.166, 0.344, 0.076],
          [-1.558, -0.018, 0.407, 0.04],
          [-1.577, 0.14, 0.448, 0.002],
        ],
        16,
        14,
        10,
      );
      for (let i = 0; i < 8; i++) {
        const x = -1.501 + 0.113 * i,
          large = i === 2 || i === 0;
        const d = i === 2 ? 0.362 : i === 0 ? 0.211 : i === 6 ? 0.184 : 0.109 + 0.041 * sin(i * 3),
          r = large ? 0.068 : 0.049;
        const z = 0.279 + 0.026 * cos(i * 0.91);
        tooth(
          face,
          [
            [x, -0.114, z, r],
            [x - 0.027, -0.13 - 0.45 * d, z + 0.019, r * 0.72],
            [x + 0.013, -0.13 - 0.79 * d, z + 0.035, r * 0.41],
            [x + 0.093, -0.126 - d, z + 0.051, 0.001],
          ],
          16,
          9,
          8,
        );
        const l = -1.378 + 0.126 * i;
        tooth(
          lower,
          [
            [l, -0.049, z - 0.023, 0.045],
            [l - 0.006, 0.018, z - 0.015, 0.04],
            [l + 0.054, 0.11 + 0.028 * cos(i), z, 0.001],
          ],
          16,
          7,
          7,
        );
      }
      // Flexible flowing whiskers driven separately from the face.
      for (let branch = 0; branch < 2; branch++) {
        const stand = branch === 0 ? face : lower;
        const base = branch === 0 ? [-1.338, -0.007, 0.337] : [-1.32, -0.181, 0.19];
        const g = node(stand, ...base);
        tooth(
          g,
          branch === 0
            ? [
                [0, 0, 0, 0.042],
                [-0.238, -0.07, 0.174, 0.032],
                [-0.418, -0.288, 0.282, 0.024],
                [-0.329, -0.603, 0.515, 0.021],
                [0.242, -0.849, 0.697, 0.017],
                [0.97, -0.648, 0.8, 0.013],
                [1.462, -0.671, 1.067, 0.01],
                [1.92, -0.844, 1.018, 0.006],
                [2.217, -0.801, 0.961, 0.001],
              ]
            : [
                [0, 0, 0, 0.044],
                [-0.051, -0.213, 0.097, 0.037],
                [0.18, -0.482, 0.218, 0.028],
                [0.577, -0.538, 0.372, 0.014],
                [0.938, -0.365, 0.424, 0.001],
              ],
          4,
          branch ? 24 : 48,
          7,
        );
        const m = fuse(g);
        tendrils.push({ geo: m.geometry, base: m.geometry.attributes.position.array.slice(), side, branch });
        ball(stand, base, [0.052, 0.052, 0.043], 4, 12);
      }
    }
    for (let i = -3; i <= 3; i++) {
      const z = 0.066 * i,
        a = abs(i) / 3;
      tooth(
        jaw,
        [
          [-1.257, -0.162, z, 0.073],
          [-1.21, -0.477 + 0.214 * a, z * 1.17, 0.065],
          [-0.94, -0.734 + 0.181 * a, z * 1.32, 0.052],
          [-0.512, -0.748 + 0.246 * a, z * 1.5, 0.001],
        ],
        i % 2 === 0 ? 6 : 5,
        12,
        8,
      );
    }
  }
  // Overlapping vertebrae. The 17 display scales share their physical
  // geometry and the exact joint frame with the sheets used in the gallery.
  const count = 46,
    pitch = 0.422;
  const wearable = (i) => i >= 2 && i <= 34 && i % 2 === 0;
  for (let i = 0; i < count; i++) {
    const link = node(root),
      g = node(link);
    hinges.push(link);
    const a = i / count;
    const proto = node(g);
    if (!archive) {
      const core = patch(5, low ? 12 : 18, (u, v) => {
        const r = 0.39 + 0.041 * sin(u * PI);
        return [(u - 0.5) * pitch * 1.72, cos(v * tau) * r, sin(v * tau) * r, 0.47 + 0.41 * sin(PI * u)];
      });
      put(proto, core, 5);
      const band = patch(2, low ? 12 : 18, (u, v) => [
        u * 0.106 - 0.213,
        0.433 * cos(v * tau),
        0.433 * sin(v * tau),
      ]);
      put(proto, band, 4);
      const edge = patch(2, low ? 12 : 18, (u, v) => [
        u * 0.033 - 0.152,
        0.436 * cos(v * tau),
        0.436 * sin(v * tau),
      ]);
      put(proto, edge, 8);
    }
    for (let j = 0; j < 8; j++) {
      const hero = j === 2 && wearable(i),
        angle = (j * tau) / 8 + (hero ? 0 : 0.018 * sin(i));
      if (archive && !hero) continue;
      const r = 0.49 + 0.037 * (j === 0 || j === 2 || j === 6);
      const o = j % 2 === 0 ? 0.054 : -0.092,
        peak = j === 0 ? 0.356 : 0.316;
      const lift = (x, f, rad) => [x + o, rad * cos(angle + f), rad * sin(angle + f)];
      const p0 = lift(-0.287, 0, r * 0.79),
        tip = lift(peak + 0.127, 0, r * 1.018);
      const l = [p0, lift(-0.13, -0.41, r * 0.95), lift(0.163, -0.424, r * 0.994), tip];
      const c = [p0, lift(-0.109, 0, r * 1.072), lift(0.19, 0, r * 1.136), tip];
      const e = [p0, lift(-0.13, 0.41, r * 0.95), lift(0.163, 0.424, r * 0.994), tip];
      const id =
        j === 4
          ? 11.33
          : j === 3 || j === 5
            ? i % 4 === 0
              ? 14.23
              : 10.33
            : j === 0
              ? i % 3 === 0
                ? 12.14
                : 10.13
              : j === 1 || j === 7
                ? i % 5 === 1
                  ? 12.31
                  : 13.12
                : 10.14;
      const host = hero ? node(g) : proto;
      const tile = shell(host, l, c, e, id, hero ? 18 : 6, hero ? 10 : 4);
      if (hero) {
        delete host.userData.batch;
        const m = new T.Mesh(tile, mat);
        host.add(m);
        plates.push({ pivot: host, t: (i - 2) / 32, s: 1, m, index: i });
      }
    }
    if (!archive) {
      const fade = 1 - 0.58 * smooth(a, 0.56, 1),
        h = (0.39 + 0.22 * sin(i * 0.57) ** 2) * fade;
      tooth(
        proto,
        [
          [-0.07, 0.445, 0, 0.097],
          [0.01, 0.57, 0, 0.119],
          [0.131, 0.51 + h * 0.66, 0.014, 0.078],
          [0.436, 0.513 + h, 0.013, 0.003],
        ],
        i % 4 ? 12 : 14,
        10,
        7,
        0.54,
      );
      for (const side of [1, -1]) {
        tooth(
          proto,
          [
            [0, 0.326, 0.221 * side, 0.066],
            [0.105, 0.478, 0.303 * side, 0.089],
            [0.336, 0.626, 0.386 * side, 0.042],
            [0.565, 0.705, 0.454 * side, 0.001],
          ],
          i % 3 ? 10 : 6,
          7,
          6,
          0.58,
        );
      }
      if (i % 3 === 0) {
        for (let side of [-1, 1]) {
          const pinion = mirror(proto, side);
          pin(pinion, -0.155, 0.044, 0.52, 0.057, 0.044, 4, 10);
          pin(pinion, -0.155, 0.044, 0.542, 0.031, 0.012, 9, 7);
        }
      }
      if (i === count - 1) {
        for (let k = -2; k <= 2; k++)
          tooth(
            proto,
            [
              [0.09, 0.096 * k, 0, 0.198],
              [0.33, k * 0.33, 0.079, 0.158],
              [0.65, 0.24 + 0.35 * k, 0.102, 0.107],
              [1.38 - 0.23 * abs(k), 0.19 + 0.44 * k, 0.07, 0.001],
            ],
            k % 2 ? 14 : 12,
            10,
            8,
          );
      }
    }
    // Bake static scales into one mesh per vertebra.
    const sub = [];
    g.traverse((n) => {
      if (n.userData.batch) sub.push(n);
    });
    for (const z of sub) {
      z.updateMatrix();
      for (const shape of z.userData.batch) {
        if (z !== proto) shape.applyMatrix4(z.matrix);
        (g.userData.batch ??= []).push(shape);
      }
      delete z.userData.batch;
    }
    fuse(g);
    scutes.push(g);
  }
  if (!archive) {
    // Articulated four-toed forelimbs and hind feet, with knuckle guards.
    for (const i of [5, 23])
      for (const side of [1, -1]) {
        const hind = i === 23;
        const joint = node(hinges[i]),
          parent = mirror(joint, side),
          upper = node(parent, 0, -0.076, 0.27),
          elbow = node(upper, 0.388, -0.53, 0.302),
          wrist = node(elbow, -0.49, -0.498, 0.159);
        const toes = [];
        ball(upper, [0, 0, 0.01], [0.212, 0.241, 0.237], 3, 16);
        lock(upper, -0.02, 0, 0.227, 0.157);
        bar(upper, [0, 0, 0.03], [0.388, -0.53, 0.301], 0.207, 5, 0.134);
        bar(upper, [0.024, -0.029, 0.184], [0.406, -0.48, 0.412], 0.098, 4, 0.063);
        for (let j = 0; j < 3; j++) {
          const x = 0.033 + j * 0.104,
            y = -0.13 - j * 0.131,
            z = 0.053 + j * 0.087;
          tooth(
            upper,
            [
              [x - 0.103, y + 0.059, z + 0.098, 0.102],
              [x + 0.084, y, z + 0.155, 0.156],
              [x + 0.28, y + 0.073, z + 0.137, 0.087],
              [x + 0.487, y + 0.216, z + 0.106, 0.001],
            ],
            j === 1 ? 12 : 10,
            9,
            8,
            0.6,
          );
        }
        ball(elbow, [0, 0, 0], [0.193, 0.186, 0.188], 3, 14);
        lock(elbow, 0.016, 0.02, 0.165, 0.124);
        bar(elbow, [0, 0, 0], [-0.486, -0.498, 0.155], 0.152, 5, 0.126);
        for (let j = 0; j < 4; j++) {
          const x = -0.086 - 0.087 * j;
          const g = node(elbow, x, x, 0.021 + 0.034 * j);
          g.rotation.z = -0.785;
          ring(g, [0, 0, 0], 0.144 - 0.008 * j, 0.029, j % 2 ? 4 : 1, 'y', 14);
        }
        tooth(
          elbow,
          [
            [-0.424, -0.442, 0.184, 0.076],
            [-0.282, -0.286, 0.215, 0.165],
            [-0.036, -0.104, 0.151, 0.078],
            [0.144, -0.056, 0.078, 0.001],
          ],
          10,
          10,
          8,
          0.74,
        );
        ball(wrist, [-0.072, 0, 0.028], [0.215, 0.137, 0.165], 3, 16);
        for (let j = 0; j < 4; j++) {
          const k = j - 1.42;
          const thumb = j === 3;
          const toe = node(wrist, thumb ? 0.078 : -0.151, -0.022, 0.114 * k);
          const nail = node(toe, -0.238, -0.043, 0.017);
          toes.push({ toe, nail, k, thumb });
          bar(toe, [0, 0, 0], [-0.24, -0.03, 0.024], 0.071, 5, 0.069, 8);
          ball(toe, [-0.035, 0.037, 0], [0.098, 0.072, 0.089], 4, 9);
          ball(toe, [-0.203, -0.011, 0.023], [0.081, 0.089, 0.073], 10, 10);
          tooth(
            nail,
            [
              [0, 0, 0, 0.077],
              [-0.063, -0.043, 0.016, 0.07],
              [-0.104, -0.158, 0.02, 0.039],
              [-0.055, -0.295, 0.017, 0.001],
            ],
            16,
            13,
            8,
          );
        }
        legs.push({ i, side, hind, joint, upper, elbow, wrist, toes });
      }
  }
  const hosts = [];
  root.traverse((g) => {
    if (g.userData.batch?.length) hosts.push(g);
  });
  hosts.forEach((g) => fuse(g));
  const path = spline([
    [-1.017, 0.537, 1.127],
    [0.031, 1.336, 0.37],
    [1.359, 1.684, -0.25],
    [2.271, 1.061, -0.703],
    [2.167, 0.002, -0.317],
    [1.273, -0.705, 0.266],
    [-0.342, -1.198, 0.61],
    [-1.464, -1.976, -0.099],
    [-0.571, -2.62, -0.69],
    [1.244, -2.565, -1.26],
    [2.46, -1.913, -1.11],
    [2.91, -1.974, -0.862],
    [3.3, -2.257, -0.579],
  ]);
  const contour = path.points.map((p) => p.clone());
  path.arcLengthDivisions = 120;
  const circle = new T.Vector3(),
    vecX = V(),
    vecY = V(),
    vecZ = V(),
    basis = new T.Matrix4(),
    spine = Array.from({ length: count + 1 }, () => V());
  function animate(
    t,
    { x = 0, y = 0, open = 0, shot = 0, coil = 0, turn = 0, bite = shot, arrival = 0 } = {},
  ) {
    const breathe = 0.5 + 0.5 * sin(t * 2.15),
      punch = shot * (1 - coil);
    mat.uniforms.heat.value = clamp(0.042 + shot + open * 0.26);
    mat.uniforms.phase.value = t;
    for (let j = 0; j < contour.length; j++) {
      const u = j / (contour.length - 1),
        k = path.points[j],
        angle = t * 1.79 - u * 12;
      k.copy(contour[j]);
      k.x += (0.16 + 0.245 * u) * sin(angle) + 0.316 * x * (1 - u) - 0.314 * punch * expFall(j * 0.81);
      k.y +=
        (0.147 + 0.235 * u) * cos(angle * 0.96) +
        0.064 * sin(t * 3.13 - j * 0.82) -
        0.34 * y * expFall(j * 0.69) +
        0.236 * punch * expFall(j);
      k.z +=
        0.243 * sin(0.76 * angle) +
        0.22 * cos(t * 1.92 - u * 16) +
        (0.729 * shot + 0.412 * open) * expFall(j * 0.62);
      k.z += 0.435 * sin(j * 0.8) * open;
      const a = 2.27 - 6.03 * u;
      const radius = 2.32 + 0.14 * cos(t * 1.87 - u * 7);
      circle.set(radius * cos(a), radius * sin(a), 0.25 + 1.12 * cos(a * 1.5 + t * 0.69));
      k.lerp(circle, coil);
      if (arrival > 0) {
        const dive = arrival * (0.5 + u * 0.58);
        k.addScaledVector(circle, dive * 0.42);
        k.x += dive * 1.5;
        k.y += dive * 1.22;
      }
    }
    path.needsUpdate = true;
    for (let j = 0; j < spine.length; j++) path.getPointAt(j / count, spine[j]);
    for (let i = 0; i < count; i++) {
      const u = i / count,
        point = spine[i],
        next = spine[i + 1],
        h = hinges[i];
      const r = (0.85 + 0.22 * smooth(u, 0.008, 0.18)) * (1 - 0.09 * u - 0.79 * pow(u, 2.45));
      const w = vecX.subVectors(next, point).length() / pitch;
      vecX.normalize();
      vecY.crossVectors(axis, vecX).normalize();
      vecZ.crossVectors(vecX, vecY).normalize();
      basis.makeBasis(vecX, vecY, vecZ);
      h.position.copy(point);
      h.quaternion.setFromRotationMatrix(basis);
      h.rotateX(0.21 * sin(t * 1.6 - u * 18) + 0.21 * cos(u * 21) + 0.36 * open * sin(u * 12));
      scutes[i].scale.set(w, r, r);
      if (u > 0.778) scutes[i].scale.x *= 1 + 0.044 * sin(t * 3 - u * 18);
    }
    head.position.copy(spine[0]);
    head.rotation.set(
      0.08 * cos(t * 1.81) - 0.14 * y,
      0.633 + 0.25 * sin(t * 1.44) - 0.522 * x + turn + 0.376 * punch,
      0.108 + 0.09 * sin(t * 2.11) + y * 0.286 - 0.209 * bite + 0.114 * coil,
      'ZXY',
    );
    head.scale.setScalar(1.09 + 0.033 * breathe);
    jaw.rotation.z = 0.079 + 0.063 * breathe + 0.074 * open + 0.525 * bite + 0.03 * sin(t * 4.44);
    throat.scale.set(1 + 0.4 * shot, 1 + shot * 0.43, 1);
    const blink = 1 - 0.96 * Math.pow(Math.max(0, cos(t * 1.33 - 2.85)), 176) * (1 - bite);
    for (const { eye, side } of pupils) {
      eye.scale.y = blink;
      eye.position.x = -0.042 * x * side;
      eye.position.y = -y * 0.024;
    }
    for (const { cheek, brow, rack, chin, side } of parts) {
      cheek.position.z = 0.29 * open + 0.033 * bite;
      cheek.rotation.x = -0.19 * open;
      cheek.rotation.y = -0.115 * open - 0.092 * bite;
      brow.position.y = 0.24 * open + 0.031 * bite;
      brow.position.z = 0.127 * open;
      rack.position.set(0.252 * open, 0.366 * open, 0.228 * open);
      rack.rotation.z = -0.11 * open;
      chin.position.y = -0.191 * open;
      chin.position.z = 0.171 * open;
    }
    for (const { geo, base, side, branch } of tendrils) {
      const p = geo.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const u = geo.attributes.uv.getX(j),
          wave = t * 3.7 - u * 5 + side * 0.52,
          amp = branch ? 0.31 : 1;
        p.setXYZ(
          j,
          base[j * 3] + u * amp * 0.21 * sin(wave * 0.84),
          base[j * 3 + 1] + u * amp * (0.205 * sin(wave) + 0.266 * bite),
          base[j * 3 + 2] + u * amp * 0.229 * cos(wave),
        );
      }
      p.needsUpdate = true;
    }
    for (const { i, side, hind, joint, upper, elbow, wrist, toes } of legs) {
      const phase = t * 1.65 - i * 0.42 + side * 0.63;
      joint.scale.setScalar(hind ? 0.71 : 1.04);
      upper.rotation.set(
        0.23 * sin(phase),
        -0.16 + 0.19 * cos(phase),
        0.084 + 0.25 * sin(phase) + 0.29 * bite,
      );
      elbow.rotation.z = -0.414 + 0.305 * cos(phase - 0.61) - 0.48 * open - 0.31 * bite;
      wrist.rotation.z = 0.116 + 0.281 * sin(phase - 1.21) - 0.069 * bite;
      for (const { toe, nail, k, thumb } of toes) {
        toe.rotation.y = k * (0.31 + 0.146 * bite);
        toe.rotation.z = (thumb ? 2.54 : 0.276) + 0.247 * cos(phase - 0.8 + k * 0.24) + 0.12 * bite;
        nail.rotation.z = 0.28 + 0.281 * cos(phase - 1.42 + k * 0.39) - 0.572 * bite;
      }
    }
    return breathe;
  }
  function expFall(v) {
    return Math.exp(-v);
  }
  return { root, head, jaw, mat, plates, animate };
}
