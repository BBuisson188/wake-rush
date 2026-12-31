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

test("five rapids damp small heading errors but catch angled bows", () => {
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
    for (let i = 0; i < 30; i++) {
      d.step(1 / 60, 0);
      assert.equal(d.flight, 0);
    }
    assert.equal(d.crash, 0);
    return {
      yaw: d.yaw - heading - angle,
      shift: (d.x - channel(d.z).x) * Math.cos(heading),
    };
  }
  for (const i of runs) {
    const straight = drift(0, i + 1);
    assert.ok(Math.abs(straight.yaw) < 0.025);
    assert.ok(Math.abs(straight.shift) < 0.5);
    for (const sign of [-1, 1]) {
      const slight = drift(0.13 * sign, i + 1);
      assert.ok(slight.yaw * sign < -0.025);
      const angled = drift(0.45 * sign, i + 1);
      assert.ok(angled.yaw * sign > 0);
      assert.ok((angled.yaw - straight.yaw) * sign > 0.05);
      assert.ok(angled.shift * sign > 4);
    }
  }
  assert.ok(Math.abs(drift(0, 20).shift) > 0.05);
  assert.equal(drift(0.45, 0).yaw, 0);
});

test("each rapid pinches to the full width of its buoy pair", () => {
  const spans = [];
  for (const start of runs) {
    const gate = canyon.gates[start + 1];
    spans.push(2 * gate.width);
    for (const f of [0.25, 0.5, 0.75]) {
      const z = -(start + 1 + f) * stride;
      const { x, heading } = channel(z);
      for (const side of [-1, 1]) {
        const edge = side / Math.cos(heading);
        assert.ok(!canyon.blocked(x + edge * gate.width, z));
        assert.ok(canyon.blocked(x + edge * (gate.width + 0.1), z));
      }
    }
  }
  assert.deepEqual(spans, [32, 26, 20, 24, 20]);
});

test("a centered wheel holds the line through all five chutes across hulls, speeds and eddy phases", () => {
  for (const start of runs)
    for (const model of [0, 1, 2])
      for (const power of [0.45, 0.7, 1])
        for (const time of [0, 7.4, 51.7, 136.4]) {
          const d = new Drive(canyon);
          d.z = -(start + 0.3) * stride;
          const { x, heading } = channel(d.z);
          Object.assign(d, {
            x,
            model,
            power,
            time,
            speed: power * 30 + 9,
            yaw: heading,
            course: heading,
          });
          d.floatAtRest();
          const exit = -(start + 2.7) * stride;
          for (let i = 0; i < 44 * 60 && d.z > exit; i++) {
            d.step(1 / 60, 0);
            assert.ok(!d.crash && !d.wallHit && !d.hit);
            assert.ok(Math.abs(d.yaw - heading) < 0.03);
            assert.ok(Math.abs(d.x - channel(d.z).x) * Math.cos(heading) < 6);
          }
          assert.ok(d.z <= exit);
        }
});

test("small entry errors are forgiving and sharper entries can be corrected", () => {
  function traverse(start, angle, correct) {
    const d = new Drive(canyon);
    d.z = -(start + 0.3) * stride;
    const { x, heading } = channel(d.z);
    Object.assign(d, {
      x,
      yaw: heading + angle,
      course: heading + angle,
      speed: 22,
      power: 0.45,
    });
    d.floatAtRest();
    let turn = 0;
    for (let i = 0; i < 60 * 32; i++) {
      if (correct && i % 12 === 0) {
        const lateral = (d.x - channel(d.z).x) * Math.cos(heading);
        turn = Math.max(
          -1,
          Math.min(1, (heading - Math.atan(lateral / 30) - d.yaw) * 3.5),
        );
      }
      d.step(1 / 60, turn);
      if (d.crash || d.wallHit || d.hit) return false;
      assert.equal(d.flight, 0);
      if (d.z < -(start + 2.5) * stride) return true;
    }
    assert.fail("stalled inside rapid");
  }
  for (const start of runs) {
    for (const side of [-1, 1]) {
      assert.equal(traverse(start, side * 0.09, false), true);
      assert.equal(traverse(start, side * 0.45, false), false);
      assert.equal(traverse(start, side * 0.45, true), true);
    }
  }
});

test("both banks of every rapid deflect racers without losing throttle, boost or gate progress", () => {
  for (const start of runs)
    for (const side of [-1, 1]) {
      let previousSpeed = Infinity;
      for (const incidence of [0.24, 0.8, Math.PI / 2]) {
        const race = new Race(1, 0, 0, 0, canyon);
        race.countdown = 0;
        const p = race.player;
        p.next = start + 2;
        p.z = -(start + 1.5) * stride;
        const { x, heading } = channel(p.z);
        const width = canyon.gates[start + 1].width;
        p.x = x + (side * (width - 0.01)) / Math.cos(heading);
        p.yaw = p.course = 2 * Math.PI + heading + side * incidence;
        p.power = 0.8;
        p.speed = 27;
        p.fire();
        p.floatAtRest();
        const old = { x: p.x, z: p.z, yaw: p.yaw };
        assert.ok(!canyon.blocked(p.x, p.z));
        race.step(1 / 60, 0);
        assert.ok(p.wallHit > 0 && !p.crash);
        assert.ok(p.speed > 0 && p.speed < previousSpeed && p.speed < 27);
        previousSpeed = p.speed;
        assert.ok(side * Math.sin(p.course - heading) < 0);
        assert.ok(Math.abs(p.yaw - old.yaw) <= Math.PI + 0.05);
        assert.ok(Math.hypot(p.x - old.x, p.z - old.z) < 1.5);
        assert.ok(!canyon.blocked(p.x, p.z));
        assert.equal(p.power, 0.8);
        assert.ok(p.boost > 4.9 && p.used);
        assert.equal(p.next, start + 2);
        assert.equal(p.missed, false);
      }
    }
});
test("backing into canyon walls bounces in reverse, river ends still recover", () => {
  const d = new Drive(canyon);
  d.x = channel(80).width - 1.88;
  d.z = 80;
  d.speed = -4;
  d.reverse = true;
  d.yaw = d.course = -Math.PI / 2;
  d.step(1 / 60, 0);
  assert.ok(d.wallHit && !d.crash && d.reverse);
  assert.ok(d.speed < 0 && d.speed > -4 && Math.sin(d.course) > 0);
  const x = d.x;
  d.step(1 / 60, 0);
  assert.ok(d.x < x);
  d.z = 194;
  d.step(1 / 60, 0);
  assert.ok(d.crash && !canyon.blocked(d.x, d.z));
  assert.equal(d.speed, 0);
});

test("a crowded chute still offers a safe return behind the field", () => {
  const race = new Race(1, 0, 0, 0, canyon);
  const p = race.player;
  p.next = 21;
  const prev = canyon.gates[20];
  race.boats
    .slice(1)
    .forEach((b, i) => Object.assign(b, offset(prev, 0, -16 * i)));
  p.rejoin(race.boats);
  assert.equal(p.next, 21);
  assert.equal(p.speed, 0);
  assert.ok(p.crash > 0);
  assert.ok(!canyon.blocked(p.x, p.z));
  assert.ok(p.z > prev.z + 64);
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
