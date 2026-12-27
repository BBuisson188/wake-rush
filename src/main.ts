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
let d = new Drive(),
  menu = true,
  far = false,
  rear = false,
  muted = false,
  sensitivity = 1,
  turn = 0;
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
    localStorage.setItem("wr.v1", JSON.stringify({ muted, far, sensitivity }));
  } catch {}
}
try {
  const prefs = JSON.parse(localStorage.getItem("wr.v1") || "{}");
  muted = !!prefs.muted;
  far = !!prefs.far;
  sensitivity = clamp(Number(prefs.sensitivity) || 1, 0.6, 1.5);
} catch {}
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
      ["Steering  ·  " + Math.round(sensitivity * 100) + "%"]: () => {
        sensitivity = sensitivity === 1 ? 1.3 : sensitivity > 1 ? 0.7 : 1;
        save();
        controls();
      },
    },
  );
}
$("helpBtn").onclick = controls;
$("version").textContent = "v0.1 · " + BUILD + "  ›";
$("version").onclick = () => dialog("What's new", NOTES + "\n\nBuild " + BUILD);
const check = offline($("offline"), () => menu);
function launch(home = false) {
  clear();
  d = new Drive();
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
  dialog("Paused", "Lake Lanier   /   Free Ride", {
    "Restart ride": () => launch(),
    Controls: controls,
    [muted ? "Sound off" : "Sound on"]: () => {
      toggle();
      pauseMenu();
    },
    "Main menu": () => launch(true),
  });
}
function cam() {
  far = !far;
  save();
  note(far ? "Far chase" : "Close chase");
}
$("cam").onclick = cam;
$("pauseBtn").onclick = pause;
$("boost").onclick = () => {
  if (active()) d.fire();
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
  if (e.code === "Space") d.fire();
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
    if (tap("0")) d.fire();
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
  btn("boost").disabled = d.cooldown > 0 || d.reverse || d.speed < 0;
  boost.textContent = d.cooldown
    ? Math.ceil(d.boost || d.cooldown) + "s"
    : "BOOST";
  btn("reverse").disabled = !!(d.power || d.boost || d.speed > 2);
  $("message").textContent = d.crash
    ? "Back on the water · Throttle up"
    : d.reverse
      ? "Reverse"
      : d.boost
        ? "BOOST"
        : d.time < until
          ? hint
          : "";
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
  btn("play").disabled = false;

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
        d.step(1 / 60, steer);
        accumulator -= 1 / 60;
        if (d.crash === 1.8) clear();
      }
      if (d.power && hint.startsWith("Slide")) until = 0;
      hud();
      motor.tick(!muted, Math.abs(d.speed) / 42, d.boost ? 1.45 : d.power);
    }
    view.draw(
      d,
      dt,
      menu,
      far,
      rear || keys.has("KeyB") || padLook,
      menu ? now * 0.001 : d.time,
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
