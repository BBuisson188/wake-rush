import { eddy, rapid } from "./waters.ts";
import { Drive } from "./drive.ts";
import {
  gates,
  clamp,
  direction,
  distance,
  wrap,
  Moorings,
  lanier,
  type Point,
} from "./lake.ts";

export const count = gates.length,
  laps = 3;
export const names = ["You", "Marina", "Cole", "Piper", "Finn", "Jules"];

export const levels = ["Easy", "Normal", "Hard"];
export const clock = (seconds: number) =>
  Math.floor(seconds / 60) +
  ":" +
  ((Math.floor(seconds * 100) % 6000) / 100).toFixed(2).padStart(5, "0");

export const depth = (p: Point, g: (typeof gates)[number]) =>
  (p.x - g.x) * g.dx + (p.z - g.z) * g.dz;
// Interpolate the exact plane crossing. Only the currently required gate is tested.
export function crossing(a: Point, b: Point, g: (typeof gates)[number]) {
  const from = depth(a, g),
    to = depth(b, g);
  if (from >= 0 || to < 0) return -1;
  const fraction = from / (from - to);
  const x = a.x + (b.x - a.x) * fraction - g.x,
    z = a.z + (b.z - a.z) * fraction - g.z;
  const lateral = z * g.dx - x * g.dz;
  // A single inside buoy allows a wide line on the outside of a turn.
  if (g.side)
    return lateral * g.side <= g.width && lateral * g.side >= -g.width * 3
      ? fraction
      : -1;
  return Math.abs(lateral) <= g.width ? fraction : -1;
}
export class Racer extends Drive {
  id: number;
  next = 0;
  finish = 0;
  lastGate = 0;
  lane: number;
  boostAt: number;
  pace: number;
  contact = 0;
  lapStart = 0;
  splits: number[] = [];
  constructor(
    id: number,
    moorings: Moorings,
    level: number,
    seed: number,
    track = lanier,
  ) {
    super(track);
    this.id = id;
    this.racing = true;
    this.moorings = moorings;
    this.x = this.lane = [0, 10, -10, 20, -20, 30][id];
    this.z = [80, 65, 65, 54, 54, 44][id];
    this.floatAtRest();
    this.safe = { x: this.x, z: this.z };
    this.boostAt =
      (track.id === "bahamas" ? [0, 3, 10, 14, 16, 18] : [0, 4, 10, 5, 3, 11])[
        id
      ] +
      ((seed + id) % track.laps) * track.gates.length;
    this.pace = [0.61, 0.84, 1][level] * (1 - (id % 4) * 0.034);
  }
  gateAt(index: number) {
    const g = this.track.gates;
    return this.track.linear
      ? g[clamp(index, 0, g.length - 1)]
      : g[(index + g.length) % g.length];
  }
  get finishIndex() {
    return (
      this.track.gates.length * this.track.laps - (this.track.linear ? 1 : 0)
    );
  }
  get percent() {
    if (this.finish) return 100;
    if (!this.next) return 0;
    const gates = this.track.gates;
    let meters = 0;
    for (let i = 1; i < this.next; i++) meters += gates[i].length;
    return Math.min(
      99,
      Math.floor(
        (100 * (meters + this.gate.length * (this.progress - this.next))) /
          this.track.lapLength,
      ),
    );
  }
  get gate() {
    return this.gateAt(this.next);
  }
  // Guidance can look one gate ahead without granting any race progress.
  get preview() {
    if (this.missed || this.next >= this.finishIndex) return undefined;
    return this.gateAt(this.next + 1);
  }
  get previewOpacity() {
    const age = clamp((this.time - this.lastGate) / 0.65);
    const approach =
      1 - clamp(distance(this, this.gate) / Math.max(1, this.gate.length));
    return (0.54 + 0.38 * approach) * age * age * (3 - 2 * age);
  }
  gateName(offset = 0) {
    const i = this.next + offset,
      n = this.track.gates.length;
    if (!i) return "Start";
    if (i === this.finishIndex) return "Finish";
    if (this.track.single && i % n) return "Mark " + this.gateAt(i).number;
    return i % n ? "Gate " + ((i % n) + 1) : "Lap " + (i / n + 1);
  }
  get lap() {
    return Math.min(
      this.track.laps,
      1 + Math.floor(Math.max(0, this.next - 1) / this.track.gates.length),
    );
  }
  get progress() {
    if (!this.next) return -Math.max(0, this.z) / 100;
    const a = this.gateAt(this.next - 1),
      b = this.gate;
    const along =
      ((this.x - a.x) * (b.x - a.x) + (this.z - a.z) * (b.z - a.z)) /
      (b.length * b.length);
    return this.next + clamp(along, 0, 0.9999);
  }
  get missed() {
    return depth(this, this.gate) >= 0;
  }
  target() {
    const g = this.gate;
    if (!this.missed) return g;
    return { x: g.x - 65 * g.dx, z: g.z - 65 * g.dz };
  }
  // Rejoin behind the next required gate, never by skipping a checkpoint.
  rejoin(others: Racer[]) {
    const prev = this.gateAt(Math.max(0, this.next - 1));
    const yaw = this.next ? direction(prev, this.gate) : 0;
    // One boat can block every lateral respawn in a chute. In that case
    // search downstream along the same straight before returning to racing.
    const narrow = this.track.linear && prev.width <= 16;
    const offsets = narrow
      ? [0, 6, -6]
      : [this.lane, 0, 12, -12, 24, -24, 34, -34];
    for (const along of narrow
      ? [0, -16, -32, -48, -64, -80]
      : [this.next ? 0 : -80]) {
      for (const offset of offsets) {
        const p = {
          x: prev.x + Math.cos(yaw) * offset + Math.sin(yaw) * along,
          z: prev.z + Math.sin(yaw) * offset - Math.cos(yaw) * along,
        };
        if (
          this.track.blocked(p.x, p.z) ||
          others.some((o) => o !== this && !o.finish && distance(p, o) < 8)
        )
          continue;
        this.safe = p;
        this.recover();
        this.yaw = this.course = yaw;
        this.lastGate = this.time;
        return;
      }
    }
  }
  pilot() {
    const g = this.gate,
      b = this.gateAt(this.next + 1);
    const lead = clamp(1 - distance(this, g) / Math.max(30, this.speed * 1.6));
    let lane =
      this.lane * (this.track.linear ? 0.38 : 0.73) +
      Math.sin(this.next * 2 + this.id) * 3;
    if (
      this.track.linear &&
      Math.min(g.width, b.width, this.gateAt(this.next - 1).width) <= 16
    ) {
      // File into the chute and hold a predictable lane through both gates.
      lane = [0, 4.6, -4.6, 0, -4.6, 4.6][this.id];
    }
    const aim = {
      x: g.x - g.dz * lane + (b.x - g.x) * lead * 0.2,
      z: g.z + g.dx * lane + (b.z - g.z) * lead * 0.2,
    };
    if (this.track.linear && g.width <= 16 && !this.missed) {
      // Aim a short distance up the slot so a side current is corrected early.
      const lead = -depth(this, g) - Math.max(18, this.speed * 0.8);
      aim.x -= g.dx * lead;
      aim.z -= g.dz * lead;
    }
    const error = wrap(
      direction(this, this.missed ? this.target() : aim) - this.yaw,
    );
    const water = this.track.linear ? rapid(this.z) : 0;
    const turn = clamp(
      water > 0
        ? error * 4 -
            0.31 * water * eddy(this.x, this.z, this.time) -
            this.steer * 0.19
        : error * 2.6,
      -1,
      1,
    );
    this.power =
      this.pace *
      clamp(
        1 - Math.abs(turn) * 0.33 - lead * Math.abs(g.bend) * 0.17,
        0.42,
        1,
      );
    if (this.track.ocean && lead > 0.1 && Math.abs(g.bend) > 0.76)
      this.power *= 0.84;
    if (this.track.linear) {
      if (Math.abs(g.bend) > 1.1 && distance(this, g) < 115) this.power *= 0.53;
      if (g.width < 25) this.power *= 0.83;
    }
    if (
      this.track.linear &&
      this.next === this.boostAt &&
      (g.width <= 16 || b.width <= 16 || Math.abs(g.bend) > 1)
    )
      this.boostAt++;
    if (this.next === this.boostAt && Math.abs(error) < 0.15) this.fire();
    return turn;
  }
}
export class Race {
  boats: Racer[];
  countdown = 3;
  elapsed = 0;
  level: number;
  constructor(level = 1, seed = 0, model = 0, color = 0, track = lanier) {
    this.level = level;
    const moorings = new Moorings(track);
    this.boats = names.map((_, id) => {
      const b = new Racer(id, moorings, level, seed, track);
      b.model = (model + id) % 3;
      b.color = (color + id) % 6;
      return b;
    });
  }
  get player() {
    return this.boats[0];
  }
  standings() {
    return this.boats.slice().sort((a, b) => {
      if (a.finish || b.finish)
        return (a.finish || Infinity) - (b.finish || Infinity) || a.id - b.id;
      return b.progress - a.progress || a.id - b.id;
    });
  }
  step(dt: number, steering: number) {
    if (this.countdown > 0) {
      this.countdown = this.countdown <= dt + 1e-8 ? 0 : this.countdown - dt;
      return;
    }
    const {
      gates: { length: count },
      laps,
    } = this.player.track;
    this.player.moorings.advance(dt);
    for (const boat of this.boats) {
      if (boat.finish) continue;
      const old = { x: boat.x, z: boat.z };
      boat.contact = Math.max(0, boat.contact - dt);
      boat.step(dt, boat.id ? boat.pilot() : steering);
      if (boat.crash === 1.8 || (boat.id && boat.time - boat.lastGate > 23)) {
        boat.rejoin(this.boats);
        continue;
      }
      const fraction = crossing(old, boat, boat.gate);
      if (fraction < 0) continue;
      const stamp = this.elapsed + fraction * dt;
      boat.lastGate = stamp;
      if (boat.track.linear) {
        if (boat.next === boat.finishIndex) boat.finish = stamp;
      } else if (boat.next > 0 && boat.next % count === 0) {
        boat.splits.push(stamp - boat.lapStart);
        boat.lapStart = stamp;
        if (boat.next === count * laps) boat.finish = stamp;
      }
      boat.next++;
    }
    this.elapsed += dt;
    for (const a of this.boats)
      for (const b of this.boats) {
        if (
          a.id >= b.id ||
          a.finish ||
          b.finish ||
          a.contact ||
          b.contact ||
          a.crash ||
          b.crash
        )
          continue;
        const gap = distance(a, b);
        if (gap < 4.1 && Math.abs(a.y - b.y) < 2.2) {
          const side =
            (a.x - b.x) * Math.cos(a.yaw) + (a.z - b.z) * Math.sin(a.yaw) > 0
              ? 1
              : -1;
          a.yaw += side * 0.14;
          b.yaw -= side * 0.14;
          a.course += side * 0.24;
          b.course -= side * 0.24;
          a.speed *= 0.83;
          b.speed *= 0.83;
          a.contact = b.contact = 0.55;
        } else if (gap < 23 && !a.flight && !b.flight) {
          for (const [o, f] of [
            [a, b],
            [b, a],
          ]) {
            const angle = wrap(direction(f, o) - f.yaw);
            if (Math.abs(Math.abs(angle) - 2.82) < 0.12)
              o.vy += dt * f.speed * 0.14;
          }
        }
      }
  }
}
export function guidance(p: Racer) {
  const g = p.gate;
  const bearing = wrap(direction(p, p.target()) - p.yaw);
  const returnTo =
    p.missed ||
    Math.abs(bearing) > 0.69 ||
    (p.next > 0 && distance(p, g) > g.length + 70);
  if (returnTo)
    return {
      icon: "↑",
      angle: bearing,
      label: p.missed ? "Re-enter gate" : "To gate",
      color: "#ffc653",
    };
  let ahead = p.next ? g.length * (1 - (p.progress - p.next)) : distance(p, g);
  let bend = g.bend,
    hairpin = g.hairpin;
  for (let i = 1; i <= 3 && Math.abs(bend) < 0.29; i++) {
    if (p.next + i >= p.finishIndex) return null;
    const next = p.gateAt(p.next + i);
    hairpin = next.hairpin;
    ahead += next.length;
    bend = next.bend;
  }
  const severity = Math.abs(bend);
  const range = 38 + p.speed * (hairpin ? 6.7 : 2.8 + severity * 1.8);
  if (!p.next || ahead > range || severity < 0.29 || p.next >= p.finishIndex)
    return null;
  const icon = severity > 1 ? "↱" : severity > 0.62 ? "→" : "↗";
  return {
    icon: hairpin
      ? "↷"
      : bend > 0
        ? icon
        : { "↱": "↰", "→": "←", "↗": "↖" }[icon]!,
    angle: 0,
    label:
      (hairpin ? "Right hairpin · " : "") + Math.ceil(ahead / 5) * 5 + " m",
    color:
      ahead < range * 0.26
        ? "#ff6954"
        : ahead < range * 0.6
          ? "#ffc653"
          : "white",
  };
}
