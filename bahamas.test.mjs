import test from "node:test";
import assert from "node:assert/strict";
import { bahamas as track, cabo, courses } from "./src/lake.ts";
import { guidance, Race } from "./src/race.ts";

test("the Bahamas racing corridor clears the cays through an entire U-turn", () => {
  const { gates } = track;
  assert.ok(track.lapLength > 4000);
  assert.equal(gates.length, 22);
  assert.ok(
    Math.abs(gates.slice(5, 8).reduce((sum, g) => sum + g.bend, 0) - Math.PI) <
      0.01,
  );
  assert.ok(gates.filter((g) => Math.abs(g.bend) > 1).length >= 10);
  assert.equal(track.blocked(350, -372), true);
  gates.forEach((g, i) => {
    const b = gates[(i + 1) % gates.length];
    for (let j = 0; j <= 100; j++)
      for (let k = -20; k <= 20; k++) {
        const f = j / 100,
          side = k / 20;
        const x =
          (1 - f) * (g.x - side * g.width * g.dz) +
          f * (b.x - side * b.width * b.dz);
        const z =
          (1 - f) * (g.z + side * g.width * g.dx) +
          f * (b.z + side * b.width * b.dx);
        assert.ok(!track.blocked(x, z), "Beach after gate " + (i + 1));
      }
  });
  for (let t = 0; t < 10; t++)
    assert.ok(
      Math.abs(track.wave(50, 25, t)) < Math.abs(cabo.wave(50, 25, t)) * 0.5,
    );
});
test("the hairpin is announced in advance and a missed gate takes priority", () => {
  const p = new Race(1, 0, 0, 0, track).player;
  p.next = 5;
  p.speed = 38;
  p.x = 188;
  p.z = -450;
  p.yaw = Math.PI / 2;
  assert.match(guidance(p).label, /Right hairpin/);
  assert.equal(p.preview, track.gates[6]);
  p.x = 480;
  assert.equal(p.preview, undefined);
  assert.equal(guidance(p).label, "Re-enter gate");
});
test("previews fade in and carry over between laps, never beyond the finish", () => {
  for (const course of courses) {
    const p = new Race(0, 0, 0, 0, course).player;
    const n = course.gates.length;
    assert.equal(p.preview, course.gates[1]);
    assert.equal(p.previewOpacity, 0);
    p.time = 0.25;
    const mid = p.previewOpacity;
    p.time = 1;
    assert.ok(mid > 0 && mid < p.previewOpacity && p.previewOpacity < 1);
    if (course.linear) {
      p.next = n - 2;
      Object.assign(p, { x: p.gateAt(n - 3).x, z: p.gateAt(n - 3).z });
      assert.equal(p.preview, course.gates[n - 1]);
      assert.equal(p.gateName(1), "Finish");
      p.next++;
      assert.equal(p.preview, undefined);
      assert.equal(p.gateName(), "Finish");
      continue;
    }
    p.next = n - 1;
    Object.assign(p, { x: p.gateAt(p.next - 1).x, z: p.gateAt(p.next - 1).z });
    assert.equal(p.preview, course.gates[0]);
    assert.equal(p.gateName(1), "Lap 2");
    p.next = n * course.laps - 1;
    assert.equal(p.gateName(1), "Finish");
    assert.equal(p.preview, course.gates[0]);
    p.next++;
    assert.equal(p.gateName(), "Finish");
    assert.equal(p.preview, undefined);
  }
});
test("every hull completes three Bahamas laps at every difficulty without a reset", () => {
  for (let level = 0; level < 3; level++)
    for (let model = 0; model < 3; model++) {
      const r = new Race(level, model, model, 0, track);
      for (let i = 0; i < 60 * 550 && !r.boats.every((b) => b.finish); i++) {
        r.step(1 / 60, r.countdown ? 0 : r.player.pilot());
        assert.ok(!r.boats.some((b) => b.crash));
      }
      for (const b of r.boats) {
        assert.ok(b.finish > 0);
        assert.equal(b.next, 67);
        assert.equal(b.splits.length, 3);
      }
    }
});
