import * as T from "three";
import { Batch } from "./models";
import { cays } from "./exuma";

// Bake distance to sand once. The water shader needs only one extra lookup.
export function shoals() {
  const n = 256,
    data = new Uint8Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * 8 - 1024,
        z = (j + 0.5) * 8 - 1024;
      let depth = 1;
      for (const [a, b, w, d] of cays) {
        if (Math.abs(x - a) > w + 150 || Math.abs(z - b) > d + 150) continue;
        const r = Math.sqrt(((x - a) / w) ** 2 + ((z - b) / d) ** 2);
        depth = Math.min(depth, ((r - 1) * Math.min(w, d)) / 87);
      }
      data[j * n + i] = 255 * Math.max(0, depth);
    }
  const map = new T.DataTexture(data, n, n, T.RedFormat);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

type Point = [number, number, number];
function palm() {
  const b = new Batch();
  let row = b.ring(0, 0, 0, 0.59, 0.59, 6);
  for (let i = 1; i <= 5; i++) {
    const w = 0.47 - 0.04 * i,
      next = b.ring(0.19 * i * i, 3 * i, 0, w, w, 6);
    b.join(i % 2 ? 0x98653e : 0x876141, row, next);
    row = next;
  }
  // Separate curved fronds with tapering tips and a folded central rib.
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      u = Math.sin(a),
      v = Math.cos(a),
      high = i % 3;
    const leaf = (f: number, side: number): Point => {
      const width = Math.sin(f * Math.PI) * side * (1.04 - 0.09 * high);
      const length = f * (9 - high * 1.6);
      return [
        4.75 + u * length + v * width,
        15 +
          Math.sin(f * Math.PI) * 3 +
          (high * 3.5 - 4.8) * f -
          Math.abs(width) * 0.6,
        v * length - u * width,
      ];
    };
    for (let j = 0; j < 4; j++) {
      const a = j / 4,
        c = a + 0.25;
      b.quad(
        [0x21643b, 0x489133, 0x71ad35][high],
        leaf(a, 0),
        leaf(a, 1),
        leaf(c, 1),
        leaf(c, 0),
      );
      b.quad(
        [0x145535, 0x388237, 0x589626][high],
        leaf(a, -1),
        leaf(a, 0),
        leaf(c, 0),
        leaf(c, -1),
      );
    }
  }
  return b.mesh();
}

export function tropics() {
  const sand = new Batch(),
    plants: number[][] = [];
  let seed = 389;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  cays.forEach(([x, z, w, d], i) => {
    const low = i === 1 || i === 19 || i >= 20;
    const radii = Array.from({ length: 36 }, () => 0.92 + random() * 0.1);
    let ring: Point[] = [];
    for (const [scale, y, color] of [
      [1.08, -2, 0xefa959],
      [1, 0.65, 0xedca90],
      [0.89, 1.95, 0xffeacc],
      [0.68, low ? 2.5 : 3.8, 0xfff4de],
      [0.54, low ? 2.7 : 4.5, low ? 0xffe9c9 : 0x8da43a],
      [0, low ? 3 : 6, low ? 0xffedca : 0x587e32],
    ]) {
      const next = sand.ring(x, y, z, w * scale, d * scale, 36);
      next.forEach((v, k) => {
        v[0] = x + (v[0] - x) * radii[k];
        v[2] = z + (v[2] - z) * radii[k];
        if (scale) v[1] += random() * 0.45;
      });
      if (ring.length) sand.join(color, ring, next);
      ring = next;
    }
    if (low) return;
    for (let j = 0; j < Math.min(15, 4 + (w * d) / 470); j++) {
      const a = j * 2.4,
        r = 0.29 + random() * 0.45;
      plants.push([
        x + Math.cos(a) * w * r,
        z + Math.sin(a) * d * r,
        a + random(),
        0.59 + random() * 0.91,
      ]);
    }
    for (let j = 0; j < 22; j++) {
      const a = j * 2.4,
        r = random() * 0.6;
      const px = x + Math.cos(a) * w * r,
        pz = z + Math.sin(a) * d * r,
        size = 3 + random() * 4;
      const bush = sand.ring(px, 4, pz, size, size, 6);
      sand.join(
        [0x447426, 0x64902c, 0x215d36][j % 3],
        sand.ring(px, 2, pz, size * 0.75, size * 0.75, 6),
        bush,
      );
      sand.join(
        [0x609339, 0x81a540, 0x317c46][j % 3],
        bush,
        sand.ring(px, 4 + size * 0.76, pz, 0.1, 0.1, 6),
      );
    }
  });
  // Red and white light marks the inside of the hairpin.
  const [center, z] = cays[0],
    x = center + 21;
  let base = sand.ring(x, 4, z, 6, 6, 18);
  for (const [y, r, color] of [
    [13, 5.3, 0xfff7e3],
    [21, 4.7, 0xd5292c],
    [29, 4, 0xfff7e3],
    [37, 3.4, 0xd5292c],
    [38, 5, 0x253748],
    [39, 5, 0x253748],
    [39, 3, 0xffffff],
    [44, 3, 0xffdd83],
    [44, 4, 0x96262a],
    [48, 0.1, 0xd02926],
  ]) {
    const row = sand.ring(x, y, z, r, r, 18);
    sand.join(color, base, row);
    base = row;
  }
  for (let i = 0; i < 8; i++)
    sand.box(
      0x223546,
      x + Math.cos((i * Math.PI) / 4) * 3,
      41.5,
      z + Math.sin((i * Math.PI) / 4) * 3,
      0.33,
      5,
      0.33,
    );
  const tree = palm(),
    palms = new T.InstancedMesh(tree.geometry, tree.material, plants.length);
  const dummy = new T.Object3D();
  plants.forEach(([x, z, a, s], i) => {
    dummy.position.set(x, 2.1, z);
    dummy.rotation.y = a;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    palms.setMatrixAt(i, dummy.matrix);
  });
  return new T.Group().add(sand.mesh(), palms);
}
