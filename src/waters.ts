import { ocean } from "./ocean.ts";

function smooth(x: number) {
  const f = Math.min(1, Math.max(0, x));
  return f * f * (3 - 2 * f);
}

// The fictional cut is at the north end. Return around the hooked southern spit.
export const capePath = [
  [0, 0],
  [85, -186],
  [38, -352],
  [-97, -494],
  [-300, -525],
  [-475, -414],
  [-554, -212],
  [-482, -19],
  [-569, 182],
  [-510, 388],
  [-350, 538],
  [-127, 555],
  [91, 481],
  [222, 338],
  [163, 199],
  [36, 131],
];
export function spit(z: number) {
  const x = -235 + 40 * Math.sin(z * 0.009) + 90 * smooth((z - 230) / 162);
  const width =
    (68 + 16 * Math.cos(z * 0.018)) *
    Math.sqrt(Math.max(0, 1 - (z / 394) ** 8));
  return { x, width };
}
export const dunes = [
  [300, -186, 105, 320],
  [436, 280, 118, 244],
  [98, 699, 244, 69],
  [-58, -687, 380, 69],
  [-529, -603, 164, 53],
  [118, -539, 90, 61],
];
export function capeBlocked(x: number, z: number) {
  const s = spit(z);
  return (
    Math.hypot(x, z) > 855 ||
    (Math.abs(z) < 397 && Math.abs(x - s.x) < s.width + 5) ||
    dunes.some(
      ([a, b, w, d]) => ((x - a) / (w + 4)) ** 2 + ((z - b) / (d + 4)) ** 2 < 1,
    )
  );
}
export const exposure = (x: number) => smooth((-x - 82) / 285);
export function gulf(x: number, z: number, t: number) {
  return (0.055 + 0.945 * exposure(x)) * ocean(x, z, t);
}

// Upstream is negative Z. Each station sets the channel center and usable half-width.
export const stride = 130;
const banks = [
  [0, 154],
  [0, 121],
  [114, 110],
  [208, 67],
  [302, 66],
  [396, 92],
  [267, 108],
  [75, 154],
  [-68, 116],
  [48, 88],
  [-66, 109],
  [-209, 63],
  [-352, 67],
  [-495, 111],
  [-287, 174],
  [-89, 128],
  [-246, 98],
  [-98, 117],
  [87, 120],
  [267, 105],
  [267, 53],
  [267, 57],
  [267, 88],
  [92, 105],
  [-22, 98],
  [107, 99],
  [266, 163],
  [84, 138],
  [-132, 121],
  [-286, 112],
  [-345, 57],
  [-404, 59],
  [-463, 115],
  [-265, 139],
  [-48, 96],
  [-190, 104],
  [-14, 116],
  [151, 88],
  [227, 54],
  [303, 56],
  [379, 104],
  [241, 129],
  [71, 150],
  [0, 110],
  [0, 110],
];
export const riverEnd = (banks.length - 1) * stride;
export const riverPath = banks.map(([x, w], i) => [
  x,
  -i * stride,
  i === 0 ? 43 : Math.min(36, Math.round(w * 0.4)),
]);
// Blend over a short distance at each vertex so the banks have rounded shoulders.
export function channel(z: number) {
  const f = Math.min(banks.length - 1, Math.max(0, -z / stride));
  const i = Math.min(banks.length - 2, Math.floor(f)),
    u = f - i;
  const [a, w] = banks[i],
    [b, v] = banks[i + 1];
  const m = b - a;
  let x = a + u * m;
  if (u < 0.2 && i > 0) x += ((m - a + banks[i - 1][0]) * (0.2 - u) ** 2) / 0.8;
  if (u > 0.8 && i + 2 < banks.length)
    x += ((banks[i + 2][0] - b - m) * (u - 0.8) ** 2) / 0.8;
  return { x, width: w + (v - w) * u, heading: Math.atan2(m, stride) };
}
export function wall(x: number, z: number) {
  if (z > 192 || z < -riverEnd - 200) return true;
  const c = channel(z);
  return Math.abs(x - c.x) > c.width - 4;
}
// Each rapid spans a straight run between two wider bends.
export const runs = [2, 10, 19, 29, 37];
export function rapid(z: number) {
  const f = -z / stride;
  for (const i of runs)
    if (f >= i && f <= i + 3) return smooth(Math.min(f - i, i + 3 - f) * 1.4);
  return 0;
}
export const riffles = [
  [0.52, 0.043, 0.16, -1.6],
  [0.23, -0.124, 0.245, -2.05],
  [0.14, 0.24, 0.228, -2.4],
];
export function river(x: number, z: number, t: number) {
  const r = rapid(z);
  let h = 0.08 * Math.sin(0.16 * z - 1.6 * t + 0.043 * x);
  if (r)
    for (const [a, k, l, w] of riffles)
      h += r * a * Math.sin(k * x + l * z + w * t);
  return h;
}
