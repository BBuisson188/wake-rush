import { forest } from "./forest";
import * as T from "three";
import { islands, shore } from "./lake";
type Point = [number, number, number];
const white = 0xfff8e8,
  ink = 0x101f32;
// Bake opaque surfaces into a vertex-colour mesh, including repeated small fittings.
export class Batch {
  p: number[] = [];
  c: number[] = [];
  tri(color: number, a: Point, b: Point, d: Point) {
    this.p.push(...a, ...b, ...d);
    const { r, g, b: blue } = new T.Color(color);
    for (let i = 0; i < 3; i++) this.c.push(r, g, blue);
  }
  quad(color: number, a: Point, b: Point, c: Point, d: Point) {
    this.tri(color, a, b, c);
    this.tri(color, c, d, a);
  }
  box(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const a = x - w / 2,
      b = x + w / 2,
      l = z - d / 2,
      r = z + d / 2,
      t = y + h / 2,
      u = y - h / 2;
    this.quad(color, [a, t, l], [a, t, r], [b, t, r], [b, t, l]);
    this.quad(color, [a, u, l], [b, u, l], [b, u, r], [a, u, r]);
    for (const [i, j, k, m] of [
      [a, l, a, r],
      [a, r, b, r],
      [b, r, b, l],
      [b, l, a, l],
    ]) {
      this.quad(color, [i, u, j], [k, u, m], [k, t, m], [i, t, j]);
    }
  }
  ring(x: number, y: number, z: number, w: number, d: number, n = 10): Point[] {
    return Array.from({ length: n }, (_, i) => [
      x + w * Math.sin((i * Math.PI * 2) / n),
      y,
      z + d * Math.cos((i * Math.PI * 2) / n),
    ]);
  }
  join(color: number, a: Point[], b: Point[]) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      this.quad(color, a[i], a[j], b[j], b[i]);
    }
  }
  mesh(gloss = 0) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    const options = { vertexColors: true, side: T.DoubleSide };
    return new T.Mesh(
      g,
      gloss
        ? new T.MeshPhongMaterial({
            ...options,
            shininess: 55,
            specular: gloss,
          })
        : new T.MeshLambertMaterial(options),
    );
  }
}
export function landscape() {
  const land = new Batch();
  let seed = 1203;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const trees: number[][] = [];
  function tree(...args: number[]) {
    trees.push(args);
  }
  function cabin(x: number, z: number) {
    land.box(0xf5deb6, x, 6, z, 14, 7, 9);
    for (let i = -2; i < 3; i++)
      land.box(ink, x + i * 2.7, 6.6, z + 4.52, 1.8, 3.9, 0.1);
    for (const s of [-1, 1]) {
      land.quad(
        0x7b3723,
        [x - 8, 9, z + s * 6],
        [x + 8, 9, z + s * 6],
        [x + 8, 12, z],
        [x - 8, 12, z],
      );
      land.tri(
        white,
        [x + 7 * s, 9, z - 5],
        [x + 7 * s, 9, z + 5],
        [x + 7 * s, 12, z],
      );
    }
  }
  islands.forEach(([x, z, w, d], i) => {
    let prev = land.ring(x, -3, z, w + 3, d + 3, 40);
    for (const [f, y, color] of [
      [1, 1, 0xc78c52],
      [0.91, 2.6, 0xe5be80],
      [0.65, 5, 0x708137],
      [0.32, 10, 0x496133],
      [0, 12, 0x526735],
    ]) {
      const next = land.ring(x, y, z, w * f, d * f, 40);
      land.join(color, prev, next);
      prev = next;
    }
    for (let j = 0; j < (w * d) / 40; j++) {
      const a = rand() * Math.PI * 2,
        r = Math.sqrt(rand()) * 0.93;
      const u = w * r * Math.sin(a),
        v = d * r * Math.cos(a);
      if (i % 2 === 0 && Math.abs(u) < 10 && v > d * 0.58) continue;
      tree(x + u, 10 - 10 * r, z + v, 6 + rand() * 14);
    }
    if (i % 2 === 0) {
      cabin(x, z + d * 0.78);
      land.box(0x99664b, x, 1, z + d, 5, 0.6, 36);
      for (let j = -3; j < 4; j++)
        for (const s of [-1, 1]) {
          land.box(0x4c342b, x + s * 2.36, 0, z + d + j * 5, 0.46, 4, 0.46);
          land.box(white, x + s * 2.36, 2, z + d + j * 5, 0.5, 0.35, 0.5);
        }
    }
  });
  const edge = (r: number, y: number) => land.ring(0, y, 0, r, r, 128);
  land.join(0xd3a765, edge(shore, -2), edge(shore + 12, 4));
  land.join(0x4f713e, edge(shore + 12, 4), edge(shore + 130, 24));
  for (let i = 0; i < 670; i++) {
    const a = i * 0.24,
      r = shore + 10 + rand() * 30;
    tree(r * Math.cos(a), 2, r * Math.sin(a), 11 + rand() * 24);
  }
  for (let j = 0; j < 3; j++) {
    const hills = edge(shore + 88 + j * 95, 0);
    hills.forEach(
      (p, i) =>
        (p[1] =
          38 +
          j * 27 +
          12 * rand() +
          24 * Math.sin(i * 0.36 + j) +
          13 * Math.sin(i * 0.8)),
    );
    land.join(
      [0x295449, 0x436575, 0x628094][j],
      edge(shore + 88 + j * 95, -6),
      hills,
    );
  }
  return [land.mesh(), forest(trees)] as const;
}
