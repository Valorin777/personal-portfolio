// Repack Grab3D's CC0 Dragon Head, preserving UVs for the custom skin.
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
const [faces, err] = simplifier.simplify(idx, vertices, 8, 3 * 119000, 0.007, ['Prune']);
const [remap, count] = encoder.reorderMesh(faces, true, true);
const points = new Uint8Array(count * 16);
const attr = new DataView(points.buffer);
for (let i = 0; i < remap.length; i++) {
  const j = remap[i] * 16;
  if (j >= points.length) continue;
  for (let k = 0; k < 3; k++) {
    attr.setInt16(j + k * 2, Math.round(vertices[i * 8 + k] * 32767), true);
    attr.setInt8(j + 8 + k, Math.round(vertices[i * 8 + 3 + k] * 127));
  }
  for (let k = 0; k < 2; k++)
    attr.setUint16(j + 12 + k * 2, Math.round(vertices[i * 8 + 6 + k] * 65535), true);
}
// The chin and upper face are separate topology in front of the hinge.
// Weld UV seams only for the connectivity pass, then write a smooth jaw weight.
const bones = new Int32Array(count).map((_, i) => i),
  quant = new Int16Array(points.buffer);
function root(i) {
  return bones[i] === i ? i : (bones[i] = root(bones[i]));
}
const seen = new Map();
for (let i = 0; i < count; i++) {
  const key = quant[i * 8] + ':' + quant[i * 8 + 1] + ':' + quant[i * 8 + 2];
  if (seen.has(key)) bones[i] = seen.get(key);
  else seen.set(key, i);
}
for (let i = 0; i < faces.length; i++) {
  const a = faces[i],
    c = faces[i % 3 === 2 ? i - 2 : i + 1];
  if (Math.min(quant[a * 8 + 2], quant[c * 8 + 2]) > 0.152 * 32767) bones[root(c)] = root(a);
}
const chin = new Set();
for (let i = 0; i < count; i++) {
  const y = quant[i * 8 + 1] / 32767,
    z = quant[i * 8 + 2] / 32767;
  if (z > 0.189 && y < 0.421 && y > 0.31) chin.add(root(i));
}
for (let i = 0; i < count; i++) {
  const z = quant[i * 8 + 2] / 32767,
    s = Math.max(0, Math.min(1, (z - 0.152) / 0.05));
  attr.setUint8(i * 16 + 6, chin.has(root(i)) ? Math.round(s * s * (3 - 2 * s) * 255) : 0);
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
  'dist/assets/drake.bin',
  Buffer.concat([Buffer.from(new Uint32Array([count, faces.length, a.length, b.length]).buffer), a, b]),
);
if (!process.argv.includes('--rig-only'))
  await sharp(data(1)).resize(2048).webp({ quality: 89, effort: 5 }).toFile('dist/assets/drake.webp');
if (!process.argv.includes('--rig-only'))
  await sharp(data(0)).resize(1536).webp({ quality: 86, effort: 5 }).toFile('dist/assets/normals.webp');
