import { test } from "node:test";
import assert from "node:assert/strict";
import { Race, guidance, crossing, count, laps, levels } from "./src/race.ts";
import { designs, palette, numberFor } from "./src/fleet.ts";
import { blocked, gates, buoys, lapLength } from "./src/lake.ts";
const dt = 1 / 60;
test("swept gate crossing rejects shortcuts, wrong direction, and edge misses", () => {
  const a = { x: 18, z: 65 },
    b = { x: 5, z: -180 };
  assert.ok(crossing(a, b, gates[0]) > 0);
  assert.equal(crossing(b, a, gates[0]), -1);
  assert.equal(crossing({ x: 47, z: 30 }, { x: 47, z: -10 }, gates[0]), -1);
  const r = new Race();
  r.countdown = 0;
  Object.assign(r.player, { x: 0, z: -181.7, speed: 40 });
  r.step(dt, 0);
  assert.equal(r.player.next, 0);
  assert.equal(guidance(r.player).label, "Re-enter gate");
  r.player.rejoin(r.boats);
  assert.equal(r.player.progress, -0.8);
  assert.equal(r.player.speed, 0);
});
test("the racing corridor and all gate pairs are on open water", () => {
  assert.ok(lapLength > 3000);
  for (const [x, z] of buoys) assert.ok(!blocked(x, z));
  gates.forEach((g, i) => {
    const b = gates[(i + 1) % count];
    for (let j = 0; j <= 100; j++)
      for (const lane of [-39, -20, 0, 20, 39]) {
        const t = j / 100;
        assert.ok(
          !blocked(
            (g.x - g.dz * lane) * (1 - t) + (b.x - b.dz * lane) * t,
            (g.z + g.dx * lane) * (1 - t) + (b.z + b.dx * lane) * t,
          ),
          "leg " + i,
        );
      }
  });
});
test("marker deflection and damped swing after contact", () => {
  const r = new Race();
  r.countdown = 0;
  const p = r.player;
  p.x = buoys[0][0] + 0.5;
  p.z = 0.2;
  p.speed = 30;
  r.step(dt, 0);
  assert.ok(p.speed < 25 && p.yaw > 0);
  const m = p.moorings;
  m.advance(0.2);
  const first = m.angle(0);
  m.advance(0.4);
  assert.ok(m.angle(0) < 0 && Math.abs(m.angle(0)) < first);
  m.advance(0.4);
  assert.ok(m.angle(0) > 0 && m.angle(0) < first);
  m.advance(2);
  assert.equal(m.swings[0].t, 0);
});
test("all 18 liveries and every six-boat field have distinct numbers", () => {
  assert.equal(new Set(designs.flatMap((d) => d.numbers)).size, 18);
  designs.forEach((_, model) =>
    palette.forEach((_, color) => {
      const r = new Race(0, 0, model, color);
      assert.equal(new Set(r.boats.map((b) => b.color)).size, 6);
      assert.equal(
        new Set(r.boats.map((b) => numberFor(b.model, b.color))).size,
        6,
      );
      assert.equal(r.player.model, model);
      assert.equal(r.player.color, color);
    }),
  );
});
test("countdown locks grid, turn warning anticipates speed and rejoining never restores boost", () => {
  const r = new Race(),
    p = r.player;
  p.power = 1;
  for (let i = 0; i < 180; i++) r.step(dt, 1);
  assert.equal(p.speed, 0);
  assert.equal(r.countdown, 0);
  assert.equal(r.elapsed, 0);
  p.next = 2;
  p.z = -260;
  p.x = -10;
  assert.equal(guidance(p), null);
  p.speed = 36;
  assert.ok(guidance(p).label.endsWith(" m"));
  p.fire();
  assert.equal(p.boost, 5);
  p.rejoin(r.boats);
  p.cooldown = 0;
  p.fire();
  assert.equal(p.boost, 0);
  assert.equal(p.power, 0);
  assert.equal(p.next, 2);
});
levels.forEach((level, i) =>
  test(
    level + " field completes all laps in order under shared physics",
    () => {
      const r = new Race(i, i, i);
      const fired = new Set();
      let recoveries = 0;
      for (
        let frame = 0;
        frame < 60 * 450 && !r.boats.every((b) => b.finish);
        frame++
      ) {
        // Use the same controller for the test driver, no teleport or gate injection.
        r.step(dt, r.countdown ? 0 : r.player.pilot());
        for (const b of r.boats) {
          if (b.boost === 5 - dt) {
            assert.ok(!fired.has(b.id));
            fired.add(b.id);
          }
          if (b.crash === 1.8) recoveries++;
        }
      }
      assert.equal(fired.size, 6);
      assert.equal(recoveries, 0);
      for (const b of r.boats) {
        assert.equal(b.next, count * laps + 1);
        assert.equal(b.splits.length, 3);
        assert.ok(b.finish > 170 && b.finish < 430);
      }
      const order = r.standings().map((b) => b.finish);
      assert.deepEqual(
        order,
        [...order].sort((a, b) => a - b),
      );
    },
  ),
);
