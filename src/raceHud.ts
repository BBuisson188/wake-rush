import { palette } from "./fleet";
import { Vector3, type Camera } from "three";
import { distance, clamp } from "./lake";
import { Race, clock, guidance } from "./race";

const $ = (id: string) => document.getElementById(id)!;
const map = $("map") as HTMLCanvasElement;
const ctx = map.getContext("2d")!;
const point = new Vector3();
let last = -1;
function mini(race: Race) {
  if (Math.abs(race.elapsed - last) < 0.08) return;
  last = race.elapsed;
  ctx.clearRect(0, 0, 260, 260);
  ctx.save();
  const { gates } = race.player.track;
  ctx.translate(
    race.player.track.ocean ? 121 : 96,
    race.player.track.ocean ? 140 : 130,
  );
  ctx.scale(0.198, 0.198);
  ctx.lineWidth = 18;
  ctx.strokeStyle = "#e5f8ffba";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (const g of gates) ctx.lineTo(g.x, g.z);
  ctx.closePath();
  ctx.stroke();
  const g = race.player.gate;
  ctx.fillStyle = "#ffba34";
  ctx.beginPath();
  ctx.arc(g.x, g.z, 37, 0, 2 * Math.PI);
  ctx.fill();
  for (const b of race.boats) {
    if (b.finish || !b.id) continue;
    ctx.fillStyle = palette[b.color];
    ctx.beginPath();
    ctx.arc(b.x, b.z, 21, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.translate(
    clamp(
      race.player.x,
      race.player.track.ocean ? -540 : -417,
      race.player.track.ocean ? 620 : 755,
    ),
    clamp(race.player.z, -590, 590),
  );
  ctx.rotate(race.player.yaw);
  ctx.beginPath();
  ctx.moveTo(0, -55);
  ctx.lineTo(-36, 42);
  ctx.lineTo(0, 22);
  ctx.lineTo(36, 42);
  ctx.closePath();
  ctx.strokeStyle = "#002337";
  ctx.lineWidth = 15;
  ctx.stroke();
  ctx.fillStyle = "white";
  ctx.fill();
  ctx.restore();
}
export function display(
  r: Race,
  camera: Camera,
  showMap: boolean,
  assist: boolean,
  back: boolean,
) {
  const p = r.player;
  const {
    laps,
    gates: { length: count },
  } = p.track;
  $("rank").textContent = r.standings().indexOf(p) + 1 + "/6";
  $("lap").textContent = "Lap " + p.lap + "/" + laps;
  $("time").textContent = clock(r.elapsed);
  map.hidden = !showMap;
  if (showMap) mini(r);
  const signal = guidance(p);
  $("guide").hidden = !signal || !assist || back || !!r.countdown;
  if (signal) {
    $("arrow").textContent = signal.icon;
    $("arrow").style.transform = "rotate(" + signal.angle + "rad)";
    $("guide").style.color = signal.color;
    $("range").textContent = signal.label;
  }
  const gate = p.gate;
  const label = $("gate");
  point
    .set(
      gate.x,
      p.track.ocean ? 8 + p.track.wave(gate.x, gate.z, p.time) : 6,
      gate.z,
    )
    .project(camera);
  label.hidden =
    !assist ||
    back ||
    !!r.countdown ||
    point.z > 1 ||
    point.z < 0 ||
    Math.abs(point.x) > 0.92 ||
    p.missed;
  label.style.left = (point.x + 1) * 50 + "%";
  label.style.top = clamp((1 - point.y) * 50, 28, 65) + "%";
  label.textContent =
    (p.next % count === 0
      ? p.next === 0
        ? "Start"
        : p.next === count * laps
          ? "Finish"
          : "Lap " + (p.lap + 1)
      : "Gate " + (1 + (p.next % count))) +
    " · " +
    Math.round(distance(p, gate)) +
    " m";
  $("countdown").textContent = r.countdown
    ? String(Math.ceil(r.countdown))
    : r.elapsed < 0.8
      ? "GO!"
      : "";
}
