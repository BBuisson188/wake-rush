import { ocean } from "./ocean.ts";

// The long sand spit at the northeast turn separates the two straights.
// Each beach shares its footprint with the collision and shallow-water maps.
export const cays = [
  [350, -372, 44, 24],
  [236, -372, 64, 19],
  [-126, -114, 48, 70],
  [68, -221, 39, 37],
  [-253, -320, 48, 116],
  [71, -566, 179, 51],
  [378, -562, 91, 41],
  [567, -372, 43, 122],
  [362, -178, 65, 43],
  [177, 30, 79, 74],
  [519, 235, 90, 79],
  [131, 278, 64, 54],
  [250, 555, 126, 34],
  [-54, 508, 45, 51],
  [-272, 286, 38, 42],
  [-465, 516, 81, 42],
  [-588, 216, 52, 154],
  [-339, -72, 56, 71],
  [-118, 53, 39, 39],
  [69, 169, 18, 35],
  // Offshore sandbars
  [-466, -446, 134, 30],
  [-621, -164, 77, 130],
  [681, -63, 40, 157],
  [-12, 685, 170, 47],
  [-182, -673, 121, 48],
];
export const swellScale = 0.39;
export const chop = (x: number, z: number, t: number) =>
  swellScale * ocean(x, z, t);
export function beached(x: number, z: number) {
  return (
    Math.hypot(x, z) > 850 ||
    cays.some(
      ([a, b, w, d]) => ((x - a) / (w + 3)) ** 2 + ((z - b) / (d + 3)) ** 2 < 1,
    )
  );
}
