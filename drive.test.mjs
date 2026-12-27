import { test } from "node:test";
import assert from "node:assert/strict";
import { Drive } from "./src/drive.ts";
import { blocked, buoys } from "./src/lake.ts";
function step(d, n, turn = 0) {
  for (let i = 0; i < n; i++) d.step(1 / 60, turn);
}

test("the Deep-V planes, banks, slips, coasts and recenters", () => {
  const d = new Drive();
  d.power = 1;
  step(d, 240);
  assert.ok(d.speed > 24 && d.z < -50);
  step(d, 40, 1);
  assert.ok(d.yaw > d.course && d.course > 0 && d.x > 1 && d.bank < 0);
  const v = d.speed;
  d.power = 0;
  step(d, 40);
  assert.ok(d.speed < v && d.speed > 8 && d.steer < 0.01);
});
test("boost adds speed, expires and obeys Free Ride cooldown", () => {
  const a = new Drive(),
    b = new Drive();
  a.power = b.power = 1;
  a.fire();
  step(a, 301);
  step(b, 301);
  assert.ok(a.speed > b.speed * 1.25);
  a.fire();
  assert.equal(a.boost, 0);
  step(a, 600);
  a.fire();
  assert.equal(a.boost, 5);
});
test("shore impact recovers at idle, ends boost and points back into open water", () => {
  const d = new Drive();
  d.z = -335;
  d.safe = { x: 0, z: -335 };
  d.power = 1;
  d.fire();
  for (let n = 0; n < 200 && !d.crash; n++) d.step(1 / 60, 0);
  assert.ok(d.crash && !blocked(d.x, d.z));
  assert.deepEqual([d.power, d.speed, d.boost], [0, 0, 0]);
  assert.ok(d.cooldown > 0);
  const z = d.z;
  d.power = 1;
  step(d, 100);
  assert.ok(d.z > z + 5);
});
test("buoys slow the boat without trapping it and reverse is deliberate", () => {
  const d = new Drive();
  [d.x, d.z] = buoys[0];
  d.speed = 12;
  step(d, 1);
  assert.ok(d.hit && d.speed < 9);
  d.speed = 0;
  step(d, 5);
  assert.equal(d.speed, 0);
  d.reverse = true;
  step(d, 90);
  assert.ok(d.speed < 0 && d.speed > -6);
});
