export const palette = [
  "#df061b",
  "#ffc20f",
  "#0878fc",
  "#60d91d",
  "#a446ed",
  "#ff6306",
];
export const paints = [
  "Crimson",
  "Sunflower",
  "Cobalt",
  "Lime",
  "Violet",
  "Tangerine",
];
export const designs = [
  {
    name: "Deep-V Speedboat",
    numbers: [15, 21, 37, 42, 68, 93],
    thrust: 10.4,
    drag: 0.0031,
    turn: 1,
    grip: 1,
    waves: 1,
  },
  {
    name: "Racing Catamaran",
    numbers: [12, 26, 32, 49, 73, 85],
    thrust: 10.1,
    drag: 0.002,
    turn: 0.83,
    grip: 0.82,
    waves: 1.12,
  },
  {
    name: "Sprint Racer",
    numbers: [18, 41, 55, 62, 76, 99],
    thrust: 12.7,
    drag: 0.0058,
    turn: 1.29,
    grip: 1.25,
    waves: 1.26,
  },
];
export const numberFor = (model: number, color: number) =>
  designs[model].numbers[color];
