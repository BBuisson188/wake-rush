import { palette } from "./fleet";
import { Vector3, type Camera } from "three";
import { distance, clamp } from "./lake";
import { Race, clock, guidance, depth } from "./race";

const $ = (id: string) => document.getElementById(id)!;
const map = $("map") as HTMLCanvasElement;
const ctx = map.getContext("2d")!;
const point = new Vector3();
let last = -1;
let lastPlayer: Race["player"] | undefined,
  lastGate = -1;
function mini(race: Race) {
  const p = race.player;
  if (
    p === lastPlayer &&
    lastGate === p.next &&
    Math.abs(race.elapsed - last) < 0.08
  )
    return;
  lastPlayer = p;
  lastGate = p.next;
  last = race.elapsed;
  ctx.clearRect(0, 0, 260, 260);
  ctx.save();
  const { gates } = race.player.track;
  const centerX = p.track.linear
    ? 130 - p.x * 0.198
    : p.track.single
      ? 158
      : p.track.id === "bahamas"
        ? 132
        : p.track.ocean
          ? 121
          : 96;
  const centerZ = p.track.linear
    ? 187 - p.z * 0.198
    : p.track.id === "cabo"
      ? 140
      : 130;
  ctx.translate(centerX, centerZ);
  ctx.scale(0.198, 0.198);
  ctx.lineWidth = 18;
  ctx.strokeStyle = "#e5f8ffba";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (const g of gates) ctx.lineTo(g.x, g.z);
  if (!p.track.linear) ctx.closePath();
  ctx.stroke();
  const g = race.player.gate;
  const preview = p.preview;
  if (preview) {
    ctx.globalAlpha = p.previewOpacity;
    ctx.strokeStyle = "#c5f6ff";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(g.x, g.z);
    ctx.lineTo(preview.x, preview.z);
    ctx.stroke();
    ctx.fillStyle = "#c5f6ff";
    ctx.beginPath();
    const [x, z] = p.track.single
      ? p.track.buoys[(p.next + 1) % gates.length]
      : [preview.x, preview.z];
    ctx.arc(x, z, 31, 0, 2 * Math.PI);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = "#ffba34";
  ctx.beginPath();
  const [x, z] = p.track.single
    ? p.track.buoys[p.next % gates.length]
    : [g.x, g.z];
  ctx.arc(x, z, 37, 0, 2 * Math.PI);
  ctx.fill();
  for (const b of race.boats) {
    if (b.finish || !b.id) continue;
    ctx.fillStyle = palette[b.color];
    ctx.beginPath();
    ctx.arc(b.x, b.z, 21, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.translate(
    clamp(race.player.x, (13 - centerX) / 0.198, (247 - centerX) / 0.198),
    clamp(p.z, (13 - centerZ) / 0.198, (247 - centerZ) / 0.198),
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

  $("rank").textContent = r.standings().indexOf(p) + 1 + "/6";
  $("lap").textContent = p.track.linear
    ? p.percent + "%"
    : "Lap " + p.lap + "/" + p.track.laps;
  $("time").textContent = clock(r.elapsed);
  map.hidden = !showMap;
  if (showMap) mini(r);
  // At the Cape a pass-left instruction often precedes a right turn.
  // Only show a separate steering arrow if the player needs to recover.
  const signal = p.track.single && !p.missed ? null : guidance(p);
  $("guide").hidden = !signal || !assist || back || !!r.countdown;
  if (signal) {
    $("arrow").textContent = signal.icon;
    $("arrow").style.transform = "rotate(" + signal.angle + "rad)";
    $("guide").style.color = signal.color;
    $("range").textContent = signal.label;
  }
  drawTargets(r, camera, assist && !back && !r.countdown, showMap);
  $("countdown").textContent = r.countdown
    ? String(Math.ceil(r.countdown))
    : r.elapsed < 0.8
      ? "GO!"
      : "";
}

const targets = [$("gate"), $("preview")];
const pins = [
  [$("port"), $("starboard")],
  [$("nextPort"), $("nextStarboard")],
];
// Reserve two rows in the sky. Follow each light horizontally without
// bouncing with the camera or pushing a stacked sign down over the water.
function capeSign(
  label: HTMLElement,
  preview: boolean,
  px: number,
  behind: boolean,
) {
  const edge = clamp(innerHeight * 0.038, 15, 44);
  const half = preview ? 38 : 57;
  const left = edge + clamp(innerHeight * 0.21, 126, 192) + 8;
  const buttons = innerWidth > innerHeight ? 164 : 128;
  const right = edge + buttons + 8;
  const row = Math.ceil(
    Math.max(90, innerHeight * 0.165, innerHeight >= 600 ? edge + 98 : 0),
  );
  const bottom = row - (preview ? 53 : 0);
  // On tablets there is space for the gold sign beneath the camera controls.
  const clearButtons = bottom - (preview ? 24 : 40) >= edge + 54;
  const minX = left + half;
  const maxX = innerWidth - half - (clearButtons ? 8 : right);
  const x =
    minX > maxX
      ? innerWidth / 2
      : clamp(behind ? (px < innerWidth / 2 ? 0 : innerWidth) : px, minX, maxX);
  const offset = px - x;
  const tip = half - 10;
  label.dataset.edge = behind || Math.abs(offset) > tip ? "off" : "";
  label.style.setProperty("--tip", clamp(offset, -tip, tip) + "px");
  label.style.left = x + "px";
  label.style.top = bottom + "px";
}

function drawTargets(r: Race, camera: Camera, show: boolean, showMap: boolean) {
  const p = r.player,
    { buoys, wave, ocean, gates } = p.track;
  let firstX = 0,
    firstY = 0;
  const mapEdge = showMap
    ? clamp(innerHeight * 0.18, 74, 160) +
      clamp(innerHeight * 0.038, 15, 44) +
      8
    : 0;
  const mapBottom = mapEdge + clamp(innerHeight * 0.06 + 25, 56, 90);
  const minY =
    innerHeight > innerWidth
      ? 0.25 * innerHeight
      : Math.max(72, 0.17 * innerHeight);
  let portX = -100,
    starboardX = -100;
  for (let i = 0; i < 2; i++) {
    const label = targets[i],
      gate = i ? p.preview : p.gate;
    label.hidden = !show || p.missed || !gate;
    for (const pin of pins[i]) pin.hidden = true;
    if (label.hidden || !gate) continue;
    const alpha = i ? p.previewOpacity : 1;
    if (p.track.single) {
      // Anchor to the lantern. Count down to the crossing plane, which
      // reaches zero even when passing far to the outside of the mark.
      const [bx, bz] = buoys[(p.next + i) % gates.length];
      point.set(bx, 10.7 + wave(bx, bz, p.time), bz).project(camera);
      const behind = point.z > 1 || point.z < 0;
      const px = ((1 + point.x * (behind ? -1 : 1)) * innerWidth) / 2;
      capeSign(label, !!i, px, behind);
      const pass = gate.side === 1 ? "left" : "right";
      const name = p.gateName(i);
      label.dataset.pass = pass;
      label.style.opacity = String(i ? alpha * 0.62 : 1);
      if (i) {
        label.textContent = name;
        label.setAttribute("aria-label", "Pass " + pass + " · " + name);
      } else {
        label.textContent =
          "Pass " +
          pass +
          "\n" +
          name +
          " · " +
          Math.ceil(-depth(p, gate)) +
          " m";
      }
      continue;
    }
    if (label.dataset.pass) {
      delete label.dataset.pass;
      label.removeAttribute("aria-label");
    }
    const h = p.track.linear ? 5 : ocean ? 7.3 : 6;
    point.set(gate.x, h + wave(gate.x, gate.z, p.time), gate.z).project(camera);
    // Off-screen turns keep a directional tab on the appropriate edge.
    const outside = point.z > 1 || point.z < 0 || Math.abs(point.x) > 0.86;
    const side = Math.sign(point.x) * (point.z > 1 ? -1 : 1);
    const pad = i ? 55 : 74;
    const x = outside
      ? side < 0
        ? pad
        : innerWidth - pad
      : clamp(((1 + point.x) * innerWidth) / 2, pad, innerWidth - pad);
    let y = outside
      ? 0.36 * innerHeight
      : clamp(
          (1 - point.y) * 0.5 * innerHeight - 10,
          0.28 * innerHeight,
          0.46 * innerHeight,
        );
    const projectedY = ((1 - point.y) * innerHeight) / 2;
    const overMap = showMap && x < mapEdge + pad;
    if (overMap) y = Math.max(y, mapBottom + 32);
    if (i && Math.abs(firstX - x) < 134 && Math.abs(firstY - y) < 44) {
      const above = firstY - 44;
      y = above > minY && !overMap ? above : firstY + 44;
    }
    if (!i) {
      firstX = x;
      firstY = y;
    }
    label.style.left = x + "px";
    label.style.top = y + "px";
    label.style.opacity = String(alpha);
    label.dataset.edge = outside
      ? side < 0
        ? "left"
        : "right"
      : overMap || y > projectedY + 18
        ? "up"
        : "";
    label.textContent =
      p.gateName(i) + (i ? "" : " · " + Math.round(distance(p, gate)) + " m");
    // Mark both buoys even if the center is off camera.
    const stride = 2;
    for (let j = 0; j < stride; j++) {
      const pin = pins[i][j];
      const [bx, bz] = buoys[((p.next + i) % gates.length) * stride + j];
      point.set(bx, h + wave(bx, bz, p.time), bz).project(camera);
      const px = ((1 + point.x) * innerWidth) / 2,
        py = ((1 - point.y) * innerHeight) / 2;
      if (
        (i === 1 &&
          Math.min(Math.abs(px - portX), Math.abs(px - starboardX)) < 16) ||
        (showMap && px < mapEdge && py < mapBottom + 12) ||
        point.z < 0 ||
        point.z > 1 ||
        Math.abs(point.x) > 0.98 ||
        py < innerHeight * 0.16 ||
        py > innerHeight * 0.64 ||
        (Math.abs(px - firstX) < 72 && Math.abs(py - firstY) < 32) ||
        (Math.abs(px - x) < pad && Math.abs(py - y) < 32)
      )
        continue;
      if (!i) {
        if (j === 0) portX = px;
        else starboardX = px;
      }
      pin.hidden = false;
      pin.style.left = px + "px";
      pin.style.top = py + "px";
      pin.style.opacity = String(alpha);
    }
  }
}
