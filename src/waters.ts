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
// The two gates inside each rapid span all the navigable water.
// Width here is perpendicular to the run. Bank offsets are measured along X.
export const runs = [2, 10, 19, 29, 37];
const openings = [32, 26, 20, 24, 20];
const buoyRadius = 1.87;
const gates = banks.map(([, w], i) =>
  i === 0 ? 43 : Math.min(36, Math.round(w * 0.4)),
);
for (const [j, start] of runs.entries()) {
  const half = openings[j] / 2;
  const slope = (banks[start + 1][0] - banks[start][0]) / stride;
  for (const i of [start + 1, start + 2]) {
    gates[i] = half;
    banks[i][1] = (half + buoyRadius) * Math.hypot(1, slope);
  }
}
export const riverEnd = (banks.length - 1) * stride;
export const riverPath = banks.map(([x], i) => [x, -i * stride, gates[i]]);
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
  // Ease the walls back at the shoulders so the diagonal approach lanes
  // clear the buoy ends. The middle 80 m stays flush with the floats.
  const flare =
    w < 28 && v < 28
      ? 4 * (1 - smooth(Math.min(u, 1 - u) * 5))
      : w < 28
        ? 4 * (1 - u)
        : v < 28
          ? 4 * u
          : 0;
  return { x, width: w + (v - w) * u + flare, heading: Math.atan2(m, stride) };
}
export function beyondRiver(z: number) {
  return z > 192 || z < -riverEnd - 200;
}
function bankEdge(z: number, side: number, c = channel(z)) {
  // Leave the radius of a float between a boat center and the rock.
  return c.x + side * (c.width - buoyRadius / Math.cos(c.heading));
}
export function wall(x: number, z: number) {
  if (beyondRiver(z)) return true;
  const c = channel(z);
  const side = x > c.x ? 1 : -1;
  return side * (x - bankEdge(z, side, c)) > 1e-6;
}
export function bankContact(x: number, z: number) {
  const side = x > channel(z).x ? 1 : -1;
  // Sample the wall itself. The banks converge at different angles in a chute.
  const tangent = Math.atan2(bankEdge(z - 1, side) - bankEdge(z + 1, side), 2);
  return { side, tangent, x: bankEdge(z, side) - side * 0.35 };
}
// Each rapid spans a straight run between two wider bends.
export function rapid(z: number) {
  const f = -z / stride;
  for (const i of runs)
    if (f >= i && f <= i + 3) return smooth(Math.min(f - i, i + 3 - f) * 1.4);
  return 0;
}
// Short standing crests break across each other. The same phase distortion
// is evaluated at the water mesh vertices and below each hull.
export const riffles = [
  [0.19, 0.28, 0.53, -2.2],
  [0.13, -0.64, 0.42, -4.2],
  [0.095, 0.82, 0.29, -5.1],
  [0.11, -0.12, 0.77, 0.0],
];
export function river(x: number, z: number, t: number) {
  const r = rapid(z);
  let h = 0.055 * Math.sin(0.16 * z - 1.6 * t + 0.043 * x);
  if (r) {
    const warp =
      1.6 * Math.sin(0.24 * x - 0.14 * z + t * 1.8) +
      0.9 * Math.sin(0.17 * x + 0.31 * z - t * 2.3);
    for (const [a, k, l, w] of riffles)
      h += r * a * Math.sin(k * x + l * z + w * t + warp);
  }
  return h;
}

// Eddies shift across the river at different speeds. Matching the current
// minimizes the pressure on the bow but no lane is sheltered all the time.
export function eddy(x: number, z: number, t: number) {
  return (
    0.56 * Math.sin(z * 0.105 - t * 2.5 + Math.sin(0.076 * x + 0.057 * z)) +
    0.32 * Math.sin(0.14 * x + 0.18 * z - t * 3.4) +
    0.24 * Math.sin(0.32 * x - 0.039 * z + t * 5.9)
  );
}
