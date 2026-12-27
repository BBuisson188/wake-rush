// Metres, seconds, +x east, -z north. Elliptic shorelines drive both mesh and recovery.
export const islands = [
  [108, -168, 72, 105],
  [-132, -257, 56, 51],
  [-190, -65, 85, 65],
  [210, 46, 93, 53],
  [28, 210, 97, 61],
  [-244, 186, 48, 89],
  [270, -328, 69, 42],
  [-42, -423, 137, 54],
  [-360, -230, 53, 94],
  [-415, 55, 64, 85],
  [376, 210, 72, 124],
  [8, 432, 150, 48],
  [402, -112, 67, 111],
  [-234, 338, 56, 38],
  [182, 319, 32, 22],
];
export const shore = 508;
export const buoys = [
  [-32, -76],
  [32, -76],
  [-58, -180],
  [4, -180],
  [14, -310],
  [52, -265],
  [177, -340],
  [181, -280],
  [266, -201],
  [325, -195],
  [278, -85],
  [344, -64],
  [129, -32],
  [117, 14],
];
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
