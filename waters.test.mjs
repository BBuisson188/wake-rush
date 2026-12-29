import test from "node:test";
import assert from "node:assert/strict";
import { cabo, cape, canyon } from "./src/lake.ts";
import { Race, crossing } from "./src/race.ts";
import { Drive } from "./src/drive.ts";
import { channel, exposure, rapid, runs, stride } from "./src/waters.ts";

function offset(g, side, ahead = 0) {
  return {
    x: g.x - g.dz * side + g.dx * ahead,
    z: g.z + g.dx * side + g.dz * ahead,
  };
}

test("Cape turns have one inside light, allow wide passes and reject cuts", () => {
  assert.equal(cape.buoys.length, cape.gates.length);
  cape.gates.forEach((g, i) => {
    const sign = Math.sign(g.bend);
    const side = sign * g.width;
    const { x, z } = offset(g, side);
    assert.deepEqual(cape.buoys[i], [x, z]);
    assert.equal(g.number % 2, sign > 0 ? 0 : 1);
    const cross = (lane) =>
      crossing(offset(g, lane, -20), offset(g, lane, 20), g);
    assert.ok(cross(0) > 0);
    assert.ok(cross(-2 * side) > 0);
    assert.equal(cross(1.1 * side), -1);
  });
});

test("Cape water builds smoothly to full Gulf swell before returning to shelter", () => {
  assert.equal(exposure(cape.gates[0].x), 0);
  assert.equal(exposure(cape.gates[8].x), 1);
  assert.equal(exposure(cape.gates.at(-1).x), 0);
  for (let x = 0; x >= -550; x--) {
    const slope = exposure(x - 1) - exposure(x);
    assert.ok(slope >= 0 && slope < 0.006);
  }
  for (let t = 0; t < 80; t++) {
    assert.equal(cape.wave(0, 0, t), cabo.wave(0, 0, t) * 0.055);
    assert.equal(cape.wave(-480, 0, t), cabo.wave(-480, 0, t));
  }
});

test("five narrowing rapids push oblique entries in both directions and spare aligned bows", () => {
  assert.equal(runs.length, 5);
  for (const i of runs) {
    const start = -stride * i,
      mid = start - stride;
    assert.equal(rapid(start), 0);
    assert.equal(rapid(mid), 1);
    assert.ok(channel(mid).width < channel(start).width);
  }
  function drift(angle, station) {
    const d = new Drive(canyon);
    d.z = -stride * station;
    const { x, heading } = channel(d.z);
    d.x = x;
    d.yaw = d.course = heading + angle;
    d.speed = 18;
    d.power = 0.4;
    d.floatAtRest();
    for (let i = 0; i < 60; i++) d.step(1 / 60, 0);
    assert.equal(d.crash, 0);
    return { yaw: d.yaw - heading - angle, shift: d.x - x };
  }
  for (const i of runs) {
    assert.ok(Math.abs(drift(0, i + 1).yaw) < 1e-6);
    for (const sign of [-1, 1])
      assert.ok(drift(0.45 * sign, i + 1).yaw * sign > 0.09);
  }
  assert.equal(drift(0, 20).shift, 0);
  assert.equal(drift(0.45, 0).yaw, 0);
});

test("wall recovery rejoins the river at the last crossing without skipping the next gate", () => {
  const race = new Race(1, 0, 0, 0, canyon);
  const p = race.player;
  race.countdown = 0;
  p.next = 21;
  p.z = p.gate.z + 30;
  p.x = channel(p.z).x + 60;
  p.power = 1;
  race.step(1 / 60, 0);
  assert.ok(p.crash);
  assert.equal(p.speed, 0);
  assert.equal(p.power, 0);
  assert.ok(!canyon.blocked(p.x, p.z));
  assert.equal(p.next, 21);
  assert.equal(p.missed, false);
});

for (const track of [cape, canyon]) {
  test(
    track.name + " has clear racing lanes between every pair of stations",
    () => {
      for (let i = track.linear ? 1 : 0; i < track.gates.length; i++) {
        const a = track.gates.at(i - 1),
          b = track.gates[i];
        for (let k = -10; k <= 10; k++) {
          const from = offset(a, (a.width * k) / 10),
            to = offset(b, (b.width * k) / 10);
          for (let j = 0; j <= 50; j++) {
            const x = from.x + ((to.x - from.x) * j) / 50,
              z = from.z + ((to.z - from.z) * j) / 50;
            assert.ok(!track.blocked(x, z), "Approach to " + (i + 1));
          }
        }
      }
    },
  );
  test(
    track.name +
      " finishes a six-boat field on each difficulty with all three hulls",
    () => {
      for (let level = 0; level < 3; level++)
        for (let model = 0; model < 3; model++) {
          const r = new Race(level, model, model, 0, track);
          assert.equal(r.player.percent, 0);
          for (
            let i = 0;
            i < 60 * 500 && !r.boats.every((b) => b.finish);
            i++
          ) {
            r.step(1 / 60, r.countdown ? 0 : r.player.pilot());
            assert.ok(!r.boats.some((b) => b.crash));
            if (track.linear && r.player.next === 21)
              assert.ok(r.player.percent > 35 && r.player.percent < 55);
          }
          for (const b of r.boats) {
            assert.ok(b.finish > 0);
            assert.equal(
              b.next,
              track.linear ? track.gates.length : 3 * track.gates.length + 1,
            );
            assert.equal(b.splits.length, track.linear ? 0 : 3);
            assert.equal(b.percent, 100);
            assert.equal(b.preview, undefined);
          }
        }
    },
  );
}
