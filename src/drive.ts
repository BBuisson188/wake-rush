import { designs } from "./fleet.ts";
import { Moorings, blocked, buoys, clamp, wave } from "./lake.ts";

export class Drive {
  x = 0;
  z = 0;
  y = 0;
  vy = 0;
  yaw = 0;
  course = 0;
  bank = 0;
  pitch = 0;
  speed = 0;
  power = 0;
  steer = 0;
  time = 0;
  boost = 0;
  cooldown = 0;
  crash = 0;
  hit = 0;
  reverse = false;
  safe = { x: 0, z: 0 };
  sample = 0;
  model = 0;
  color = 0;
  racing = false;
  used = false;
  moorings = new Moorings();
  fire() {
    if (this.racing && this.used) return;
    if (!this.cooldown && !this.reverse && this.speed >= 0) {
      this.used = true;
      this.boost = 5;
      this.cooldown = 15;
    }
  }
  recover() {
    this.yaw = this.course = Math.atan2(
      this.safe.x - this.x,
      this.z - this.safe.z,
    );
    this.x = this.safe.x;
    this.z = this.safe.z;
    this.y = wave(this.x, this.z, this.time);
    this.speed =
      this.power =
      this.vy =
      this.boost =
      this.bank =
      this.pitch =
      this.steer =
        0;
    this.crash = 1.8;
    this.reverse = false;
    this.sample = this.time + 0.6;
  }
  step(dt: number, turn: number) {
    if (!this.racing) this.moorings.advance(dt);
    this.time += dt;
    for (const key of ["boost", "cooldown", "crash", "hit"] as const)
      this[key] = Math.max(0, this[key] - dt);
    const spec = designs[this.model];
    const v = Math.abs(this.speed),
      run = clamp(v / 38);
    const airborne = this.y > wave(this.x, this.z, this.time) + 0.16;
    this.steer += (turn - this.steer) * (1 - Math.exp(-dt * 10));
    const force = this.reverse
      ? -5
      : this.boost
        ? spec.thrust * 1.84
        : this.power * spec.thrust;
    const drag =
      0.14 + spec.drag * v + 0.15 * this.steer ** 2 + (this.reverse ? 0.82 : 0);
    this.speed += dt * ((airborne ? 0.15 : 1) * (force - this.speed * drag));
    if (!force && v < 0.18) this.speed = 0;
    const rate =
      this.steer *
      clamp(this.speed / 6, -1, 1) *
      spec.turn *
      (1.55 - 0.61 * run) *
      (airborne ? 0.22 : 1);
    this.yaw += rate * dt;
    this.course +=
      (this.yaw - this.course) *
      (1 - Math.exp(-dt * (airborne ? 0.6 : spec.grip * (9 - 5 * run))));
    const dx = Math.sin(this.course),
      dz = -Math.cos(this.course);
    this.x += dx * this.speed * dt;
    this.z += dz * this.speed * dt;
    if (blocked(this.x, this.z)) {
      this.recover();
      return;
    }
    if (this.time >= this.sample) {
      this.sample = this.time + 0.55;
      if (!blocked(this.x + dx * 11, this.z + dz * 11) && !this.reverse)
        this.safe = { x: this.x, z: this.z };
      else if (this.reverse && !blocked(this.x - dx * 11, this.z - dz * 11))
        this.safe = { x: this.x, z: this.z };
    }
    if (!this.hit) {
      const index = buoys.findIndex(
        ([x, z]) =>
          Math.abs(x - this.x) < 2.1 &&
          Math.hypot(x - this.x, z - this.z) < 2.1,
      );
      if (index >= 0) {
        const [x, z] = buoys[index];
        const side =
          (this.x - x) * Math.cos(this.yaw) + (this.z - z) * Math.sin(this.yaw);
        const kick = (side < 0 ? -1 : 1) * (0.085 + 0.12 * run);
        this.moorings.strike(index, this.yaw, this.speed);
        this.yaw += kick;
        this.course += kick * 1.6;
        this.speed *= 0.68;
        this.hit = 1;
      }
    }
    const water = wave(this.x, this.z, this.time);
    this.vy -= 16 * dt;
    this.y += this.vy * dt;
    if (this.y <= water) {
      if (this.vy < -6) this.speed *= 0.89;
      this.y = water;
      this.vy = clamp(
        (wave(this.x + dx, this.z + dz, this.time) - water) *
          this.speed *
          0.48 *
          spec.waves,
        0,
        3.4,
      );
    }
    const slope =
      (wave(this.x + dx * 2, this.z + dz * 2, this.time) -
        wave(this.x - dx * 2, this.z - dz * 2, this.time)) *
      0.22;
    this.pitch +=
      dt *
      6 *
      ((airborne ? this.vy * 0.037 : slope) + run * 0.068 - this.pitch);
    this.bank +=
      dt *
      6 *
      (-rate * run * 0.36 + 0.02 * Math.sin(this.time * 2) - this.bank);
  }
}
