import { rapid, channel, eddy, bankContact, beyondRiver } from "./waters.ts";
import { designs } from "./fleet.ts";
import { Moorings, lanier, clamp, wrap, type Track } from "./lake.ts";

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
  wallHit = 0;
  reverse = false;
  safe = { x: 0, z: 0 };
  sample = 0;
  model = 0;
  color = 0;
  racing = false;
  used = false;
  track: Track;
  moorings: Moorings;
  flight = 0;
  splash = 0;
  impact = 0;
  constructor(track = lanier) {
    this.track = track;
    this.moorings = new Moorings(track);
    this.floatAtRest();
  }
  floatAtRest() {
    const { wave, ocean } = this.track;
    this.y = wave(this.x, this.z, 0);
    if (ocean) {
      this.pitch = Math.atan(
        (wave(this.x, this.z - 3, 0) - wave(this.x, this.z + 3, 0)) / 6,
      );
      this.bank =
        (wave(this.x + 1, this.z, 0) - wave(this.x - 1, this.z, 0)) * 0.42;
    }
  }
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
    this.flight = this.splash = this.impact = 0;
    this.y = this.track.wave(this.x, this.z, this.time);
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
  private rebound() {
    const { side, tangent, x } = bankContact(this.x, this.z);
    this.x = x;
    // Reflect travel, including when backing up. Keep most of the motion
    // along the bank and return less of the component into the rock.
    const reverse = this.speed < 0 ? Math.PI : 0;
    const angle = this.course + reverse - tangent;
    const into = side * Math.sin(angle);
    if (into > -0.2) {
      const reflected = Math.atan2(
        -side * Math.max(0.2, 0.45 * into),
        Math.cos(angle) * 0.86,
      );
      // Keep continuous headings for the chase camera, even after a full turn.
      this.course += wrap(reflected - angle);
      this.yaw = this.course;
    }
    // Resolve contact every step, but charge a sustained scrape only once.
    if (!this.wallHit) {
      this.speed *= 0.86 - 0.5 * Math.max(0, into);
    }
    this.wallHit = 0.32;
  }
  step(dt: number, turn: number) {
    if (!this.racing) this.moorings.advance(dt);
    const { blocked, wave, buoys, ocean } = this.track;
    const oldSurface = wave(this.x, this.z, this.time);
    this.splash = Math.max(0, this.splash - dt);
    this.time += dt;
    for (const key of ["boost", "cooldown", "crash", "hit", "wallHit"] as const)
      this[key] = Math.max(0, this[key] - dt);
    const spec = designs[this.model];
    const v = Math.abs(this.speed),
      run = clamp(v / 38);
    const airborne = ocean
      ? this.flight > 0
      : this.y > wave(this.x, this.z, this.time) + 0.16;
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
      (airborne ? (ocean ? 0.42 : 0.22) : 1);
    this.yaw += rate * dt;
    this.course +=
      (this.yaw - this.course) *
      (1 -
        Math.exp(
          -dt * (airborne ? (ocean ? 1.3 : 0.6) : spec.grip * (9 - 5 * run)),
        ));
    const dx = Math.sin(this.course),
      dz = -Math.cos(this.course);
    this.x += dx * this.speed * dt;
    this.z += dz * this.speed * dt;
    if (this.track.linear && !this.crash) {
      const strength = rapid(this.z);
      if (strength > 0) {
        const heading = channel(this.z).heading;
        const surge = eddy(this.x, this.z, this.time);
        const angle = this.yaw - heading;
        const cross = Math.sin(angle);
        // Flow along the keel damps small deviations. Blend into stronger
        // broadside pressure between about 11 and 26 degrees off the current.
        const exposed = clamp((0.98 - Math.cos(angle)) / 0.08);
        const push = (dt * strength) / spec.grip;
        const shove =
          ((2 + 6 * exposed) * cross + (0.7 + 1.3 * exposed) * surge) * push;
        const downstream = (4.5 + 1.5 * surge) * push;
        this.x += Math.cos(heading) * shove - Math.sin(heading) * downstream;
        this.z += Math.sin(heading) * shove + Math.cos(heading) * downstream;
        const twist =
          (1.8 * exposed - 1.25) * cross + (0.04 + 0.12 * exposed) * surge;
        this.yaw += push * twist * (0.65 + 0.6 * run);
      }
    }
    if (blocked(this.x, this.z)) {
      if (this.track.linear && !beyondRiver(this.z)) this.rebound();
      else {
        this.recover();
        return;
      }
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
          Math.hypot(x - this.x, z - this.z) < 2.1 &&
          (!ocean ||
            this.y - wave(x, z, this.time) <
              (this.track.single ? 10.7 : this.track.linear ? 4.84 : 7.6)),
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
    if (this.track.linear) {
      // Short river chop slaps the hull. Keep the prop in the current and
      // average over the keel rather than launching off each patch of foam.
      const sample = (a: number, b: number) =>
        wave(this.x + a, this.z + b, this.time);
      const bow = sample(dx * 2.6, dz * 2.6),
        stern = sample(-dx * 2.6, -dz * 2.6);
      const roll = sample(-dz, dx) - sample(dz, -dx);
      const surface = (bow + 2 * water + stern) * 0.25;
      this.vy += dt * ((surface - this.y) * 300 - this.vy * 22);
      this.y += this.vy * dt;
      this.pitch +=
        ((bow - stern) / 5.2 + 0.07 * run - this.pitch) *
        (1 - Math.exp(-dt * 12));
      this.bank +=
        (roll * 0.42 - rate * run * 0.36 - this.bank) *
        (1 - Math.exp(-dt * 10));
      return;
    }
    if (ocean) {
      this.rideSwell(
        dt,
        water,
        (water - oldSurface) / dt,
        run,
        dx,
        dz,
        spec.waves,
        rate,
      );
      return;
    }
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

  // Stay in contact until the crest falls faster than gravity can pull
  // the hull down. Surface velocity includes both forward motion and swell.
  private rideSwell(
    dt: number,
    water: number,
    rise: number,
    run: number,
    dx: number,
    dz: number,
    roughness: number,
    rate: number,
  ) {
    const gravity = 13.8 / roughness;
    const wave = this.track.wave;
    const sample = (a: number, b: number) =>
      wave(this.x + a, this.z + b, this.time);
    const slope = (sample(dx * 3, dz * 3) - sample(-dx * 3, -dz * 3)) / 6;
    const cross = (sample(-dz, dx) - sample(dz, -dx)) * 0.5;
    this.vy -= gravity * dt;
    this.y += this.vy * dt;
    if (this.y > water + 0.00045 && (this.flight > 0 || run > 0.32)) {
      this.flight += dt;
    } else {
      if (this.flight > 0.16) {
        this.impact = clamp((rise - this.vy) / 16);
        this.splash = 0.5;
        if (this.impact > 0.79)
          this.speed *= 1 - 0.057 * roughness * this.impact;
      }
      this.flight = 0;
      this.y = water;
      this.vy = clamp(rise, -10, 9);
    }
    const trim = this.flight
      ? clamp(this.vy * 0.034, -0.23, 0.32)
      : Math.atan(slope);
    this.pitch += (trim + run * 0.072 - this.pitch) * (1 - Math.exp(-dt * 9));
    this.bank +=
      ((this.flight ? 0 : cross * 0.84) - rate * run * 0.36 - this.bank) *
      (1 - Math.exp(-dt * 6));
  }
}
