// Repack Grab3D's CC0 Bengal Tiger, preserving UVs for the custom skin.
import { readFile, writeFile } from 'node:fs/promises';
import { MeshoptEncoder as encoder, MeshoptSimplifier as simplifier } from 'meshoptimizer';
import sharp from 'sharp';
await Promise.all([encoder.ready, simplifier.ready]);
const file = await readFile(process.argv[2]);
const n = file.readUInt32LE(12),
  base = 28 + n;
const src = JSON.parse(file.toString('utf8', 20, n + 20));
const data = (i) => {
  const v = src.bufferViews[i];
  return file.subarray(base + v.byteOffset, base + v.byteOffset + v.byteLength);
};
const vertices = new Float32Array(data(3).slice().buffer, data(3).byteOffset, data(3).length / 4);
const idx = new Uint32Array(file.buffer, data(4).byteOffset, data(4).length / 4);
const [faces, err] = simplifier.simplify(idx, vertices, 8, 3 * 111000, 0.007, ['Prune']);
const [remap, count] = encoder.reorderMesh(faces, true, true);
const points = new Uint8Array(count * 16);
const attr = new DataView(points.buffer);
const smooth = (x, a, b) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// The skull faces out of the scan at an angle to the spine. Unwind the
// neck into a straight rest pose, keeping the jaw, eyes and ears rigid.
const rotate = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)];
for (let i = 0; i < remap.length; i++) {
  const j = remap[i] * 16;
  if (j >= points.length) continue;
  const [x, y, z, nx, ny, nz, u, v] = vertices.subarray(8 * i, 8 * i + 8);
  const [bx, bz] = rotate(x, z, 0.774);
  const [fx, fz] = rotate(x, z, -0.146);
  const head = smooth(bz, 0.47, 0.829) * smooth(y, 0.655, 0.86);
  const [a, c] = rotate(nx, nz, 0.774 - 0.92 * head);
  const p = [(bx + 0.142) * (1 - head) + (fx + 0.604) * head, y, bz * (1 - head) + (fz + 0.265) * head];
  for (let k = 0; k < 3; k++) {
    attr.setInt16(j + k * 2, Math.round((p[k] * 32767) / 1.35), true);
    attr.setInt8(j + 8 + k, Math.round([a, ny, c][k] * 127));
  }
  attr.setUint8(j + 6, Math.round(head * 255));
  attr.setUint16(j + 12, Math.round(u * 65535), true);
  attr.setUint16(j + 14, Math.round(v * 65535), true);
}
const a = encoder.encodeGltfBuffer(points, count, 16, 'ATTRIBUTES');
const b = encoder.encodeGltfBuffer(
  new Uint8Array(faces.buffer, faces.byteOffset, faces.byteLength),
  faces.length,
  4,
  'TRIANGLES',
);
console.log(count, faces.length / 3, err, a.length, b.length);
await writeFile(
  'dist/assets/tiger.bin',
  Buffer.concat([Buffer.from(new Uint32Array([count, faces.length, a.length, b.length]).buffer), a, b]),
);
if (!process.argv.includes('--rig-only'))
  await sharp(data(1)).resize(2560).webp({ quality: 90, effort: 5 }).toFile('dist/assets/tiger.webp');
if (!process.argv.includes('--rig-only'))
  await sharp(data(0)).resize(1536).webp({ quality: 86, effort: 5 }).toFile('dist/assets/pelt.webp');
