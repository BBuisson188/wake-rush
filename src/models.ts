import { forest } from "./forest";
import * as T from "three";
import { islands, shore, buoys } from "./lake";
type Point = [number, number, number];
const white = 0xfff8e8,
  red = 0xf12f15,
  ink = 0x101f32,
  gold = 0xffae25,
  metal = 0x9fb6bf;
// Bake opaque surfaces into a vertex-colour mesh, including repeated small fittings.
class Batch {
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
export function deepV() {
  const boat = new T.Group(),
    b = new Batch();
  // Cross sections from stem through chines to transom.
  const frames = [
    [-4.8, 0.025, 1.12],
    [-3.45, 0.72, 1.01],
    [-2, 1.13, 0.94],
    [-0.3, 1.3, 0.91],
    [1.55, 1.32, 0.86],
    [3.25, 1.19, 0.77],
  ];
  for (const sign of [-1, 1]) {
    const bands = [
      [0, -1.46, ink],
      [0.88, -0.82, red],
      [0.97, -0.56, white],
      [1, -0.4, red],
      [1, -0.23, gold],
      [1, -0.18, ink],
      [1, -0.1, white],
      [0.96, 0, red],
      [0.72, 0.042, white],
      [0.62, 0.052, ink],
      [0.55, 0.06, red],
      [0, 0.11, red],
    ];
    for (let i = 1; i < frames.length; i++) {
      const section = ([z, w, y]: number[]): Point[] =>
        bands.map(([f, h]) => [sign * f * w, y + h * Math.min(1, w + 0.15), z]);
      const a = section(frames[i - 1]),
        c = section(frames[i]);
      for (let j = 1; j < a.length; j++) {
        b.quad(bands[j - 1][2], a[j - 1], a[j], c[j], c[j - 1]);
        if (i === frames.length - 1)
          b.tri(j > 5 ? red : ink, c[j - 1], c[j], [0, 0.4, 3.25]);
      }
    }
    // Twin sculpted motor covers, trim and vents
    const x = sign * 0.58;
    b.box(metal, x, 0.33, 3.41, 0.48, 0.64, 0.42);
    b.box(ink, x, 0.22, 3.79, 0.51, 1.3, 0.57);
    const rings = [
      [0.4, 0.33, 0.45, ink],
      [0.98, 0.39, 0.53, red],
      [1.06, 0.39, 0.53, ink],
      [1.29, 0.34, 0.48, metal],
      [1.32, 0.32, 0.46, ink],
      [1.39, 0.22, 0.32, ink],
      [1.4, 0, 0, ink],
    ];
    for (let i = 1; i < rings.length; i++) {
      const ring = ([y, w, d]: number[]) => b.ring(x, y, 3.84, w, d, 12);
      b.join(rings[i - 1][3], ring(rings[i - 1]), ring(rings[i]));
    }
    for (let i = 0; i < 4; i++)
      b.box(metal, x, 0.6 + 0.075 * i, 4.35, 0.32, 0.022, 0.03);
    b.box(ink, sign * 0.53, 1.01, 2.39, 0.67, 0.12, 1);
    for (let i = 0; i < 7; i++)
      b.box(metal, sign * 0.53, 1.08, 2.02 + i * 0.12, 0.54, 0.035, 0.038);
    b.box(metal, sign * 1.15, 0.94, 1.58, 0.06, 0.085, 0.5);
  }
  b.box(ink, 0, 0.41, 3.24, 1.94, 0.79, 0.12);
  const canopy = [
    [-1.9, 0.66, 1.03],
    [-0.72, 0.93, 1.65],
    [0.32, 0.97, 1.81],
    [1.04, 0.9, 1.7],
    [1.88, 0.74, 0.99],
  ];
  const roof = ([z, w, y]: number[]): Point[] => [
    [-w, 0.94, z],
    [-w * 0.76, y - 0.07, z],
    [0, y, z],
    [w * 0.76, y - 0.07, z],
    [w, 0.94, z],
  ];
  for (let i = 1; i < canopy.length; i++) {
    const a = roof(canopy[i - 1]),
      c = roof(canopy[i]);
    for (let j = 0; j < 4; j++)
      b.quad(
        j === 0 || j === 3
          ? 0x0b2335
          : i === 2 || i === 3
            ? white
            : i === 1
              ? 0x17405b
              : ink,
        a[j],
        a[j + 1],
        c[j + 1],
        c[j],
      );
  }
  for (const z of [-0.72, 1.04]) {
    const s = canopy.find((f) => f[0] === z)!;
    for (const sign of [-1, 1])
      b.quad(
        red,
        [sign * s[1], 0.92, z],
        [sign * s[1] * 0.78, s[2] - 0.05, z],
        [sign * s[1] * 0.78, s[2] - 0.05, z + 0.1],
        [sign * s[1], 0.92, z + 0.1],
      );
  }
  boat.add(b.mesh(0x505b68));
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#10263b";
  ctx.font = "italic 1000 168px Arial";
  ctx.fillText("07", 17, 156);
  const decal = new T.Mesh(
    new T.PlaneGeometry(1.02, 0.77),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
    }),
  );
  decal.rotation.x = -Math.PI / 2 + 0.145;
  decal.position.set(0, 1.82, 0.63);
  boat.add(decal);
  return boat;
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
    for (let j = 0; j < (w * d) / 25; j++) {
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
    const hills = edge(670 + j * 95, 0);
    hills.forEach(
      (p, i) =>
        (p[1] =
          38 +
          j * 27 +
          12 * rand() +
          24 * Math.sin(i * 0.36 + j) +
          13 * Math.sin(i * 0.8)),
    );
    land.join([0x295449, 0x436575, 0x628094][j], edge(670 + j * 95, -6), hills);
  }
  const markers = new Batch();
  for (const [x, z] of buoys) {
    const ring = (y: number, w: number) => markers.ring(x, y, z, w, w);
    markers.join(ink, ring(-0.45, 1.2), ring(0.44, 1.1));
    markers.join(0xff5400, ring(0.44, 1.1), ring(1.6, 0.73));
    markers.join(white, ring(1.6, 0.73), ring(2, 0.6));
    markers.join(0xff5400, ring(2, 0.6), ring(3.35, 0));
  }
  return [land.mesh(), markers.mesh(), forest(trees)] as const;
}
