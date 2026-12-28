import test from "node:test";
import assert from "node:assert/strict";
import { Drive } from "./src/drive.ts";
import { cabo } from "./src/lake.ts";
import { Race } from "./src/race.ts";

const dt = 1 / 60;
test("Cabo's full gate corridor clears the arch, stacks and ocean boundary", () => {
  assert.equal(cabo.gates.length, 15);
  assert.ok(cabo.lapLength > 3200);
  cabo.gates.forEach((g, i) => {
    const next = cabo.gates[(i + 1) % cabo.gates.length];
    for (let offset = -g.width; offset <= g.width; offset += 2) {
      for (let j = 0; j <= 100; j++) {
        const f = j / 100;
        const x =
          (g.x - offset * g.dz) * (1 - f) + (next.x - offset * next.dz) * f;
        const z =
          (g.z + offset * g.dx) * (1 - f) + (next.z + offset * next.dx) * f;
        assert.ok(!cabo.blocked(x, z), "obstruction after gate " + (i + 1));
      }
    }
  });
});
test("boats follow passing swells at idle and recover at the current sea level", () => {
  const d = new Drive(cabo);
  let low = 0,
    high = 0;
  for (let i = 0; i < 1200; i++) {
    d.step(dt, 0);
    assert.equal(d.flight, 0);
    assert.equal(d.y, cabo.wave(d.x, d.z, d.time));
    low = Math.min(d.y, low);
    high = Math.max(d.y, high);
  }
  assert.ok(high - low > 4);
  d.x = -144;
  d.z = -244;
  d.speed = 40;
  d.flight = 0.3;
  d.power = 1;
  d.step(dt, 0);
  assert.ok(d.crash > 0);
  assert.equal(d.flight, 0);
  assert.equal(d.speed, 0);
  assert.equal(d.power, 0);
  assert.equal(d.y, cabo.wave(d.x, d.z, d.time));
});
test("each hull launches, clears the water and loses speed on a hard landing before the arch", () => {
  for (let model = 0; model < 3; model++) {
    const d = new Drive(cabo);
    d.model = model;
    d.power = 1;
    let height = 0,
      flight = 0,
      landed = false;
    for (let j = 0; j < 600 && d.z > -240; j++) {
      const speed = d.speed;
      d.step(dt, 0);
      const clearance = d.y - cabo.wave(d.x, d.z, d.time);
      assert.ok(clearance >= 0);
      height = Math.max(height, clearance);
      flight = Math.max(flight, d.flight);
      if (d.splash === 0.5 && d.impact > 0.79) {
        assert.equal(clearance, 0);
        assert.ok(speed - d.speed > 1);
        landed = true;
      }
    }
    assert.ok(landed && height > 2 && height < 8 && flight > 1 && flight < 2);
  }
});
test("airborne steering is limited and a clear jump over another racer avoids contact", () => {
  const r = new Race(1, 0, 0, 0, cabo);
  r.countdown = 0;
  const [a, b] = r.boats;
  a.x = b.x;
  a.z = b.z;
  a.y = b.y + 5;
  a.flight = 0.2;
  a.speed = b.speed = 35;
  const onWater = new Drive(cabo);
  onWater.speed = a.speed;
  onWater.step(dt, 1);
  r.step(dt, 1);
  assert.ok(a.yaw > 0 && a.yaw < onWater.yaw * 0.5);
  assert.equal(a.contact, 0);
});
test("all six racers complete two Cabo laps with all three hulls and difficulty settings", () => {
  for (let model = 0; model < 3; model++)
    for (let level = 0; level < 3; level++) {
      const race = new Race(level, model, model, 0, cabo);
      let jumps = 0;
      for (let j = 0; j < 60 * 360 && !race.boats.every((b) => b.finish); j++) {
        race.step(dt, race.countdown ? 0 : race.player.pilot());
        if (race.player.flight > 0.3) jumps++;
        assert.ok(!race.boats.some((b) => b.crash));
      }
      assert.ok(jumps > 0);
      for (const boat of race.boats) {
        assert.ok(boat.finish > 0);
        assert.equal(boat.splits.length, 2);
        assert.equal(boat.next, 31);
      }
    }
});
