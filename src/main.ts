import { rapid, riverEnd, exposure } from "./waters";
import { courses, cape, bahamas, type Track } from "./lake";
import { designs, palette, paints, numberFor } from "./fleet";
import { Race, levels, clock, names } from "./race";
import { display } from "./raceHud";
import "./style.css";
import { View } from "./render";
import { Drive } from "./drive";
import { Motor } from "./audio";
import { clamp } from "./lake";
import { offline } from "./offline";
declare const BUILD: string;
declare const NOTES: string;
const $ = (id: string) => document.getElementById(id)!;
const btn = (id: string) => $(id) as HTMLButtonElement;
const panel = $("panel") as HTMLDialogElement;
const motor = new Motor();
let track = cape;
let d = new Drive(track),
  menu = true,
  far = false,
  rear = false,
  muted = false,
  sensitivity = 1,
  turn = 0;
let race: Race | undefined;
let model = 0,
  color = 0;
let swapped = false,
  showMap = true,
  assist = true,
  level = 1;
let lastKeys = new Set<string>(),
  padTurn = 0,
  padLook = false;
let accumulator = 0,
  previous = performance.now(),
  hint = "",
  until = 0;
const keys = new Set<string>();
const active = () => !menu && !panel.open;
const pointers = new Map<string, number>();
function clear() {
  keys.clear();
  pointers.clear();
  turn = 0;
  padTurn = 0;
  rear = padLook = d.reverse = false;
  motor.tick(false, 0, 0);
}
function note(msg: string, seconds = 1.6) {
  hint = msg;
  until = d.time + seconds;
}
function save() {
  try {
    localStorage.setItem(
      "wr.v1",
      JSON.stringify({
        course: track.id,
        muted,
        far,
        sensitivity,
        swapped,
        showMap,
        assist,
        level,
        model,
        color,
      }),
    );
  } catch {}
}
try {
  const prefs = JSON.parse(localStorage.getItem("wr.v1") || "{}");
  muted = !!prefs.muted;
  track = courses.find((c) => c.id === prefs.course) ?? cape;
  if (designs[prefs.model] && Number.isInteger(prefs.model))
    model = prefs.model;
  if (palette[prefs.color] && Number.isInteger(prefs.color))
    color = prefs.color;
  swapped = !!prefs.swapped;
  showMap = prefs.showMap !== false;
  assist = prefs.assist !== false;
  if ([0, 1, 2].includes(prefs.level)) level = prefs.level;
  far = !!prefs.far;
  sensitivity = clamp(Number(prefs.sensitivity) || 1, 0.6, 1.5);
} catch {}
function layout() {
  $("hud").classList.toggle("swap", swapped);
}
layout();
function garage() {
  d.model = model;
  d.color = color;
  $("model").textContent = designs[model].name;
  $("spec").textContent =
    "#" +
    numberFor(model, color) +
    "  ·  " +
    paints[color] +
    "  ·  " +
    ["Balanced", "Top speed", "Agile"][model];
  Array.from($("swatches").children).forEach((el, i) =>
    el.setAttribute("aria-pressed", String(i === color)),
  );
  save();
}
palette.forEach((paint, i) => {
  const swatch = document.createElement("button");
  swatch.style.setProperty("--color", paint);
  swatch.setAttribute("aria-label", paints[i]);
  swatch.onclick = () => {
    color = i;
    garage();
  };
  $("swatches").append(swatch);
});
$("next").onclick = () => {
  model = (model + 1) % 3;
  garage();
};
$("prev").onclick = () => {
  model = (model + 2) % 3;
  garage();
};
function choose(course: Track) {
  track = course;
  d = new Drive(track);
  for (const c of courses)
    $(c.id).setAttribute("aria-pressed", String(c === track));
  $("location").textContent =
    track.region +
    "  /  " +
    (track.linear
      ? "Upstream rapids"
      : track.single
        ? "Bay to Gulf"
        : track === bahamas
          ? "Lighthouse hairpin"
          : track.ocean
            ? "Pacific swells"
            : "Calm water");
  garage();
}
for (const c of courses) $(c.id).onclick = () => choose(c);
choose(track);
function sound() {
  $("audio")
    .querySelector("use")!
    .setAttribute("href", muted ? "#mute" : "#sound");
}
sound();
function dialog(
  title: string,
  text: string,
  options: Record<string, () => void> = {},
) {
  clear();
  panel.classList.remove("results");
  panel.querySelector("h2")!.textContent = title;
  panel.querySelector("article")!.textContent = text;
  $("options").replaceChildren();
  for (const [label, action] of Object.entries(options)) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = action;
    $("options").append(b);
  }
  $("close").textContent = menu ? "Back" : "Resume";
  if (!panel.open) panel.showModal();
}
function close() {
  if (race?.player.finish) {
    launch(true);
    return;
  }
  panel.close();
  if (!menu && !muted) motor.start();
  if (menu) check();
}
$("close").onclick = close;
panel.oncancel = (e) => {
  e.preventDefault();
  close();
};
const toggle = () => {
  muted = !muted;
  sound();
  save();
};
$("audio").onclick = toggle;
function controls() {
  dialog(
    "Controls",
    "Drag left or right anywhere near the wheel. Release to center. Slide the lever up for power, down for idle. It stays where you leave it. Hold REV at idle.\n\nW/S or ↑/↓ power · A/D or ←/→ steer\nSpace boost · R reverse · C camera · B look back · Esc pause\n\nGamepad: left stick, triggers for power, A boost, Y camera, LB rear, Start pause.",
    {
      ["Swap controls · Wheel " + (swapped ? "right" : "left")]: () => {
        swapped = !swapped;
        layout();
        save();
        controls();
      },
      ["Minimap · " + (showMap ? "On" : "Off")]: () => {
        showMap = !showMap;
        save();
        controls();
      },
      ["Gate & turn hints · " + (assist ? "On" : "Off")]: () => {
        assist = !assist;
        save();
        controls();
      },
      ["Steering  ·  " + Math.round(sensitivity * 100) + "%"]: () => {
        sensitivity = sensitivity === 1 ? 1.3 : sensitivity > 1 ? 0.7 : 1;
        save();
        controls();
      },
    },
  );
}
$("helpBtn").onclick = controls;
$("version").textContent = "v0.6.1 · " + BUILD + "  ›";
$("version").onclick = () => dialog("What's new", NOTES + "\n\nBuild " + BUILD);
const check = offline($("offline"), btn("update"), () => menu);
function launch(home = false, quick = false) {
  clear();
  race = quick
    ? new Race(level, Math.floor(Math.random() * 3), model, color, track)
    : undefined;
  d = race?.player ?? new Drive(track);
  d.model = model;
  d.color = color;
  $("hud").classList.toggle("racing", quick);
  $("race").hidden = !quick;
  if (quick && !muted) {
    motor.start();
    motor.beep(440);
  }
  menu = home;
  panel.close();
  accumulator = 0;
  $("home").hidden = !menu;
  $("hud").hidden = menu;
  if (menu) check();
  else {
    if (!muted) motor.start();
    note(
      innerHeight > innerWidth
        ? "Rotate for a wider view"
        : "Slide the throttle up to go",
      4,
    );
  }
}
function setupRace() {
  dialog(
    track.name,
    designs[model].name +
      "   #" +
      numberFor(model, color) +
      (track.linear
        ? `\nPoint to point  ·  ${(track.lapLength / 1000).toFixed(2)} km  ·  6 boats\n`
        : `\n${track.laps} laps  ·  ${(track.lapLength / 1000).toFixed(2)} km each  ·  6 boats\n`) +
      (track.single
        ? "One buoy per turn. Pass left of red and right of green. Round the sandy tip back into the bay."
        : track.linear
          ? "Five rapids narrow to as little as 20 m. Ease off before the chute and make small corrections as the current swings your bow."
          : track === bahamas
            ? "Blue on your left, pink on your right. Ease off for the right hairpin around the lighthouse."
            : track.ocean
              ? "Keep yellow to your left and orange to your right. Launch off crests at speed. Ease off before turns."
              : "Pass between the marked pairs in order. Green on your left, red on your right.") +
      (assist
        ? track.single
          ? " The gold arrow shows which side to pass. Pale blue previews the next buoy."
          : " Gold marks your gate. Pale blue previews the next."
        : "") +
      " One boost per race.",
    {
      ["Difficulty · " + levels[level]]: () => {
        level = (level + 1) % 3;
        save();
        setupRace();
      },
      "Start race": () => launch(false, true),
    },
  );
}
$("quick").onclick = setupRace;
function results(r: Race) {
  const p = r.player,
    rank = r.standings().indexOf(p) + 1;
  const key = "wr." + track.id + "." + track.laps + "." + model + "." + level;
  let best = p.finish,
    lap = track.linear ? 0 : Math.min(...p.splits);
  try {
    const old = JSON.parse(localStorage.getItem(key) || "{}");
    best = Math.min(best, old.best || Infinity);
    lap = Math.min(lap, old.lap || Infinity);
    localStorage.setItem(
      key,
      JSON.stringify(track.linear ? { best } : { best, lap }),
    );
  } catch {}
  const rows = r
    .standings()
    .map(
      (b, i) =>
        i +
        1 +
        "   " +
        names[b.id] +
        "  #" +
        numberFor(b.model, b.color) +
        "    ·    " +
        (b.finish
          ? clock(b.finish)
          : track.linear
            ? b.percent + "%"
            : "Racing on lap " + b.lap),
    );
  dialog(
    rank === 1 ? "Victory!" : "Finish  ·  " + rank + " / 6",
    rows.join("\n") +
      "\n\n" +
      levels[level] +
      " best    " +
      clock(best) +
      (track.linear ? "" : "   /   Lap    " + clock(lap)),
    { Rematch: () => launch(false, true) },
  );
  panel.classList.add("results");
  $("close").textContent = "Main menu";
  if (!muted) motor.beep(1180, 0.52);
}
$("play").onclick = () => launch();
function pause() {
  if (menu) return;
  if (panel.open) {
    close();
    return;
  }
  pauseMenu();
}
function pauseMenu() {
  dialog(
    "Paused",
    track.name +
      "   /   " +
      (race ? "Quick Race · " + levels[level] : "Free Ride"),
    {
      [race ? "Restart race" : "Restart ride"]: () => launch(false, !!race),
      ...(race && !race.countdown
        ? {
            "Return to course": () => {
              race!.player.rejoin(race!.boats);
              close();
            },
          }
        : {}),
      Controls: controls,
      [muted ? "Sound off" : "Sound on"]: () => {
        toggle();
        pauseMenu();
      },
      "Main menu": () => launch(true),
    },
  );
}
function fire() {
  if (!race?.countdown) d.fire();
}
function cam() {
  far = !far;
  save();
  note(far ? "Far chase" : "Close chase");
}
$("cam").onclick = cam;
$("pauseBtn").onclick = pause;
$("boost").onclick = () => {
  if (active()) fire();
};
function capture(
  id: string,
  start: (e: PointerEvent) => void,
  move: (e: PointerEvent) => void,
  end: () => void,
) {
  const el = $(id);
  el.onpointerdown = (e) => {
    if (!active() || pointers.has(id)) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    pointers.set(id, e.pointerId);
    start(e);
  };
  el.onpointermove = (e) => {
    if (pointers.get(id) === e.pointerId) move(e);
  };
  el.onlostpointercapture =
    el.onpointercancel =
    el.onpointerup =
      (e) => {
        if (pointers.get(id) === e.pointerId) {
          pointers.delete(id);
          end();
        }
      };
}
let origin = 0,
  lastY = 0,
  travel = 1,
  revHeld = false;
function analog(x: number) {
  return Math.sign(x) * clamp(((Math.abs(x) - 0.065) / 0.935) * sensitivity);
}
capture(
  "helm",
  (e) => (origin = e.clientX),
  (e) =>
    (turn = analog((e.clientX - origin) / Math.min(innerWidth * 0.115, 114))),
  () => (turn = 0),
);
capture(
  "lever",
  (e) => {
    lastY = e.clientY;
    travel = $("track").clientHeight;
  },
  (e) => {
    d.power = clamp(d.power + (lastY - e.clientY) / travel);
    lastY = e.clientY;
  },
  () => {},
);
capture(
  "rear",
  () => (rear = true),
  () => {},
  () => (rear = false),
);
capture(
  "reverse",
  () => (revHeld = true),
  () => {},
  () => (revHeld = false),
);
window.onkeydown = (e) => {
  if (e.repeat) return;
  if (e.code === "Escape" && panel.open) return;
  if (panel.open && e.code === "KeyP" && !menu) {
    close();
    return;
  }
  if (menu || panel.open) return;
  e.preventDefault();
  keys.add(e.code);
  if (e.code === "Escape" || e.code === "KeyP") pause();
  if (e.code === "Space") fire();
  if (e.code === "KeyC") cam();
};
window.onkeyup = (e) => keys.delete(e.code);
function background() {
  if (active()) pause();
  clear();
}
window.onblur = background;
document.onvisibilitychange = () => {
  if (document.hidden) background();
  else if (menu) check();
};
window.addEventListener("pagehide", background);
window.addEventListener("orientationchange", background);
function gamepad() {
  const pad = navigator.getGamepads?.().find((p) => p?.mapping === "standard");
  const pressed = new Set<string>();
  pad?.buttons.forEach((b, i) => {
    if (b.pressed) pressed.add(String(i));
  });
  const tap = (n: string) => pressed.has(n) && !lastKeys.has(n);
  if (!menu && tap("9")) pause();
  if (menu && !panel.open && tap("0")) launch();
  if (active()) {
    if (tap("0")) fire();
    if (tap("3")) cam();
    padTurn = analog(pad?.axes[0] || 0);
    padLook = pressed.has("4");
  }
  lastKeys = pressed;
  return (pad?.buttons[7]?.value || 0) - (pad?.buttons[6]?.value || 0);
}
const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
const speed = $("speed").querySelector("strong")!,
  boost = $("boost").querySelector("span")!,
  out = $("lever").querySelector("output")!;
function hud() {
  speed.textContent = Math.round(Math.abs(d.speed) * 2.237) + "";
  $("wheel").style.transform = "rotate(" + d.steer * 104 + "deg)";
  const pct = Math.round(d.power * 100) + "%";
  out.textContent = pct;
  $("fuel").style.height = $("handle").style.bottom = pct;
  btn("boost").disabled =
    !!race?.countdown ||
    (d.racing && d.used) ||
    d.cooldown > 0 ||
    d.reverse ||
    d.speed < 0;
  boost.textContent =
    d.racing && d.used && !d.boost
      ? "USED"
      : d.cooldown
        ? Math.ceil(d.boost || d.cooldown) + "s"
        : "BOOST";
  btn("reverse").disabled = !!(d.power || d.boost || d.speed > 2);
  $("message").textContent = race?.countdown
    ? "Throttle up"
    : track.linear && (d.z > 138 || d.z < -riverEnd - 125)
      ? "Turn back · River boundary"
      : track.ocean && !track.linear && Math.hypot(d.x, d.z) > 765
        ? "Turn back · Course boundary"
        : d.crash
          ? "Back on the water · Throttle up"
          : d.reverse
            ? "Reverse"
            : d.boost
              ? "BOOST"
              : d.time < until
                ? hint
                : "";
  const zone = $("zone");
  const whitewater = track.linear && rapid(d.z) > 0.12;
  zone.hidden = !(track.single || track.linear);
  if (!zone.hidden) {
    const gulf = exposure(d.x);
    zone.textContent = track.single
      ? gulf < 0.12
        ? "St. Joseph Bay"
        : gulf > 0.85
          ? "Open Gulf"
          : d.z < 0
            ? "The cut"
            : "Cape tip"
      : whitewater
        ? "Rapids"
        : rapid(d.z - 100) > 0.12
          ? "Rapids ahead"
          : "Upstream";
    zone.classList.toggle("rough", track.single ? gulf > 0.85 : whitewater);
  }
}
function init() {
  const view = new View();
  window.onresize = () => {
    clear();
    view.resize();
  };
  view.renderer.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    background();
    $("error").hidden = false;
    $("error").textContent = "Restoring graphics…";
  });
  view.renderer.domElement.addEventListener("webglcontextrestored", () => {
    $("error").hidden = true;
    view.resize();
  });
  btn("quick").disabled = btn("play").disabled = false;

  let slow = 0,
    stamp = 0;
  function run(now: number) {
    requestAnimationFrame(run);
    if (menu && now - stamp < 32) return;
    stamp = now;
    const frame = (now - previous) / 1000,
      dt = Math.min(0.1, frame);
    previous = now;
    const trigger = gamepad();
    if (panel.open) return;
    if (active()) {
      slow = frame > 0.039 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 48 && view.budget > 390000) {
        view.budget *= 0.72;
        view.resize();
        slow = 0;
      }
      const throttle =
        held("KeyW", "ArrowUp") - held("KeyS", "ArrowDown") + trigger;
      const steer =
        turn ||
        held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft") ||
        padTurn;
      accumulator += dt;
      while (accumulator >= 1 / 60) {
        d.power = clamp(d.power + throttle / 48);
        d.reverse = !!(
          ((revHeld && pointers.has("reverse")) || keys.has("KeyR")) &&
          !d.power &&
          !d.boost &&
          d.speed < 2
        );
        if (race) {
          const before = Math.ceil(race.countdown);
          race.step(1 / 60, steer);
          if (before !== Math.ceil(race.countdown) && !muted)
            motor.beep(race.countdown ? 440 : 880);
          if (race.player.finish) {
            results(race);
            return;
          }
        } else d.step(1 / 60, steer);
        accumulator -= 1 / 60;
        if (d.crash === 1.8) clear();
        if (!muted && d.splash === 0.5) motor.splash(d.impact);
      }
      if (d.power && hint.startsWith("Slide")) until = 0;
      hud();
      motor.tick(
        !muted,
        Math.abs(d.speed) / 42,
        d.flight > 0.08 ? 1.65 : d.boost ? 1.45 : d.power,
      );
    }
    view.draw(
      d,
      dt,
      menu,
      far,
      rear || keys.has("KeyB") || padLook,
      menu ? now * 0.001 : d.time,
      race,
      assist,
    );
    if (race)
      display(
        race,
        view.camera,
        showMap,
        assist,
        rear || keys.has("KeyB") || padLook,
      );
  }
  requestAnimationFrame(run);
}
try {
  init();
} catch (err) {
  console.error(err);
  $("error").hidden = false;
  $("error").textContent =
    "WebGL 2 is required. Close other tabs and reopen Wake Rush.";
}
