// Amplitude (m), spatial frequencies (rad/m), angular speed and phase.
// The renderer derives its displacement and surface normals from this table too.
export const swells = [
  [2.38, 0.013, 0.067, -0.82, 0.3],
  [1.24, 0.077, -0.024, -0.91, -1.2],
  [0.54, -0.061, 0.112, -1.09, 0.5],
];
export function ocean(x: number, z: number, t: number) {
  let h = 0;
  for (let i = 0; i < swells.length; i++) {
    const w = swells[i];
    h += w[0] * Math.sin(w[1] * x + w[2] * z + w[3] * t + w[4]);
  }
  return h;
}
// First two stacks support the arch. Footprints include a margin for ledges.
export const stacks = [
  [-144, -244, 68, 58, 115],
  [143, -244, 63, 52, 88],
  [-245, -233, 62, 62, 83],
  [-312, -308, 69, 94, 112],
  [-217, -375, 43, 51, 63],
  [-171, -458, 27, 36, 44],
  [235, -275, 51, 40, 65],
  [293, -320, 25, 24, 49],
  [177, -115, 26, 33, 51],
  [321, -60, 68, 82, 91],
  [313, 82, 42, 55, 47],
  [93, 210, 41, 58, 78],
  [167, 230, 34, 27, 35],
  [-191, 38, 65, 67, 58],
  [-262, 96, 47, 45, 82],
  [-413, -126, 90, 93, 124],
  [-443, 19, 43, 35, 52],
  [660, -326, 36, 45, 42],
  [485, -638, 66, 65, 92],
  [-618, 361, 53, 81, 66],
  [-550, 452, 44, 31, 49],
  [414, 542, 38, 51, 70],
  [526, 518, 22, 26, 40],
];
export const edge = 865;
export function reef(x: number, z: number) {
  return (
    Math.hypot(x, z) > edge - 12 ||
    stacks.some(
      ([a, b, w, d]) => ((x - a) / (w + 6)) ** 2 + ((z - b) / (d + 6)) ** 2 < 1,
    )
  );
}
