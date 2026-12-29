import {
  capePath,
  capeBlocked,
  gulf,
  riverPath,
  wall,
  river,
} from "./waters.ts";
import { chop, beached } from "./exuma.ts";
import { ocean, reef } from "./ocean.ts";
// Elliptic wooded islands. Each course owns its gate geometry and marker style.
export const islands = [
  [145, -192, 76, 108],
  [-163, -280, 61, 74],
  [-208, -44, 89, 82],
  [202, 62, 69, 56],
  [64, 267, 82, 74],
  [-374, 238, 55, 103],
  [310, -323, 78, 58],
  [-198, -493, 95, 54],
  [-366, -230, 53, 94],
  [-514, 55, 64, 85],
  [495, 203, 72, 99],
  [33, 691, 153, 48],
  [677, -84, 64, 101],
  [-323, 505, 72, 44],
  [218, 382, 45, 37],
  [188, -700, 172, 52],
  [414, -119, 37, 39],
  [-545, -451, 69, 45],
  [-68, -670, 48, 39],
  [551, 493, 70, 49],
  [-524, 411, 74, 85],
  [620, -436, 53, 62],
  [-174, 621, 44, 47],
];
export const shore = 845;
export type Point = { x: number; z: number };
export const direction = (a: Point, b: Point) =>
  Math.atan2(b.x - a.x, a.z - b.z);
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.z - b.z);
const lanierPath = [
  [0, 0],
  [0, -182],
  [-16, -358],
  [123, -525],
  [352, -519],
  [537, -348],
  [552, -143],
  [434, 21],
  [302, 151],
  [369, 335],
  [272, 525],
  [41, 546],
  [-176, 417],
  [-225, 233],
  [-83, 141],
];
// Optional third and fourth coordinates set gate half-width and the lighthouse turn cue.
function circuit(
  points: number[][],
  width: number,
  linear = false,
  single = false,
) {
  const path = points.map(([x, z]) => ({ x, z }));
  const gates = path.map((p, i) => {
    const prev = path[(i + path.length - 1) % path.length],
      next = path[(i + 1) % path.length];
    const angle = linear && !i ? 0 : direction(prev, p),
      bend =
        linear && i === path.length - 1 ? 0 : wrap(direction(p, next) - angle);
    const yaw = i === 0 ? 0 : angle + bend / 2;
    return {
      ...p,
      yaw,
      bend,
      dx: Math.sin(yaw),
      dz: -Math.cos(yaw),
      width: points[i][2] ?? width,
      hairpin: Boolean(points[i][3]),
      length: linear && !i ? 0 : distance(prev, p),
      side: single ? (bend < 0 ? -1 : 1) : 0,
      number: single ? i * 2 + (bend < 0 ? 1 : 2) : i + 1,
    };
  });
  const lapLength = gates.reduce((total, g) => total + g.length, 0);
  const buoys = gates.flatMap((g) =>
    (single ? [g.side] : [-1, 1]).map((side) => [
      g.x - side * g.width * g.dz,
      g.z + side * g.width * g.dx,
    ]),
  );
  return { gates, lapLength, buoys, linear, single };
}
export const lanier = {
  ...circuit(lanierPath, 46),
  name: "Lake Lanier",
  region: "Georgia",
  id: "lanier",
  laps: 3,
  wave,
  blocked,
  ocean: false,
};
export const { gates, buoys, lapLength } = lanier;
export const cabo = {
  ...circuit(
    [
      [0, 0],
      [0, -244],
      [35, -455],
      [220, -597],
      [437, -497],
      [533, -283],
      [500, -39],
      [395, 176],
      [296, 376],
      [82, 480],
      [-155, 467],
      [-341, 391],
      [-461, 268],
      [-308, 224],
      [-132, 172],
    ],
    55,
  ),
  name: "Cabo San Lucas",
  region: "Mexico",
  id: "cabo",
  laps: 2,
  wave: ocean,
  blocked: reef,
  ocean: true,
};
export const bahamas = {
  ...circuit(
    [
      [0, 0, 43],
      [0, -168],
      [-132, -294],
      [-60, -450],
      [185, -450],
      [372, -450, 35, 1],
      [450, -372, 35, 1],
      [372, -294],
      [186, -294],
      [142, -134],
      [330, -60],
      [442, 93],
      [292, 228],
      [362, 397],
      [147, 470],
      [-36, 347],
      [-212, 478],
      [-427, 374],
      [-475, 165],
      [-329, 72],
      [-190, 206],
      [0, 165],
    ],
    35,
  ),
  name: "Bahamas",
  region: "Exuma",
  id: "bahamas",
  laps: 3,
  wave: chop,
  blocked: beached,
  ocean: true,
};
export const cape = {
  ...circuit(capePath, 48, false, true),
  name: "Cape San Blas",
  region: "Florida",
  id: "cape",
  laps: 3,
  wave: gulf,
  blocked: capeBlocked,
  ocean: true,
};
export const canyon = {
  ...circuit(riverPath, 32, true),
  name: "Grand Canyon",
  region: "Arizona",
  id: "canyon",
  laps: 1,
  wave: river,
  blocked: wall,
  ocean: true,
};
export const courses = [lanier, cabo, bahamas, cape, canyon];
export type Track = typeof lanier;
export const markerStyle = {
  letter: "C",
  port: "#008d54",
  starboard: "#ef2638",
};
export class Moorings {
  swings;
  constructor(track = lanier) {
    this.swings = track.buoys.map(() => ({ t: 0, x: 0, z: 0 }));
  }
  advance(dt: number) {
    for (const s of this.swings) s.t = Math.max(0, s.t - dt);
  }
  strike(index: number, yaw: number, speed: number) {
    const s = this.swings[index],
      power = Math.min(1, 0.3 + Math.abs(speed) * 0.03);
    s.x = -Math.cos(yaw) * power;
    s.z = -Math.sin(yaw) * power;
    s.t = 2.4;
  }
  angle(index: number) {
    const age = 2.4 - this.swings[index].t;
    return Math.sin(age * 2.5 * Math.PI) * Math.exp(-age * 1.25);
  }
}
export const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export function wave(x: number, z: number, t: number) {
  return (
    0.13 * Math.sin(0.31 * x + 0.42 * z + 2 * t) +
    0.075 * Math.sin(0.53 * x - 0.71 * z + 2.6 * t) +
    0.045 * Math.cos(1.2 * x + 0.77 * z - 3 * t)
  );
}
export function blocked(x: number, z: number) {
  return (
    Math.hypot(x, z) > shore - 6 ||
    islands.some(
      ([a, b, w, d], i) =>
        ((x - a) / (w + 5)) ** 2 + ((z - b) / (d + 5)) ** 2 < 1 ||
        (i % 2 === 0 && Math.abs(x - a) < 5 && z > b && z < b + d + 21),
    )
  );
}
