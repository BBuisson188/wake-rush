import { courses } from "./lake.ts";
import { levels } from "./race.ts";
import { boardKey, Scores, hulls, displayName, read, write } from "./scores.ts";

const el = (id: string) => document.getElementById(id)!;
const panel = el("boards") as HTMLDialogElement;
const board = el("board") as HTMLSelectElement;
const skill = el("skill") as HTMLSelectElement;
const scores = new Scores();
const key = () => boardKey(board.value, Number(skill.value));
const labels = ["Deep-V", "Catamaran", "Sprint", "Mixed"];
export function elapsed(ms: number) {
  return (
    Math.floor(ms / 60000) +
    ":" +
    String(Math.floor(ms / 1000) % 60).padStart(2, "0") +
    "." +
    String(ms % 1000).padStart(3, "0")
  );
}
for (const c of [...courses, { name: "Campaign", id: "campaign" }])
  board.add(new Option(c.name, c.id));
levels.forEach((name, i) => skill.add(new Option(name, String(i))));
function row(header: boolean, values: (string | number)[]) {
  const tr = document.createElement("tr");
  for (const v of values) {
    const cell = document.createElement(header ? "th" : "td");
    cell.textContent = String(v);
    tr.append(cell);
  }
  return tr;
}
let highlight = "";
function render() {
  const n = scores.pending.length;
  el("leaders").classList.toggle("pending", !!n);
  if (!panel.open) return;
  const id = key(),
    entries = scores.cache.get(id),
    busy = scores.busy.has(id);
  const state = !navigator.onLine
    ? "Offline"
    : busy
      ? "Updating…"
      : scores.failed.has(id)
        ? "Sync unavailable"
        : "";
  el("connection").textContent = state
    ? state + (entries ? " · Saved board" : "")
    : "Live · Top 10";
  const rank = entries?.findIndex((e) => e.id === highlight) ?? -1;
  const thisPending = scores.pending.some(
    (item) => item.score.id === highlight,
  );
  el("queue").textContent = [
    highlight && !thisPending && entries
      ? rank >= 0
        ? "Your result · #" + (rank + 1)
        : "Your result finished outside the top 10"
      : "",
    n
      ? n +
        " pending · " +
        (!navigator.onLine
          ? "Syncs when online"
          : scores.failed.size
            ? "Will retry automatically"
            : "Syncing…")
      : "",
    scores.volatile ? "Storage full. Keep the game open." : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const campaign = board.value === "campaign";
  el("rules").textContent = campaign
    ? "Points, wins, second places, then total time"
    : "Finish position, then race time";
  const table = el("times");
  table.replaceChildren(
    row(true, [
      "#",
      "Driver",
      "Boat",
      ...(campaign ? ["Pts", "Wins", "2nd"] : ["Finish"]),
      "Time",
    ]),
  );
  entries?.forEach((e, i) => {
    const tr = row(false, [
      i + 1,
      displayName(e.name) || "Guest",
      labels[e.boat === "mixed" ? 3 : hulls.indexOf(e.boat)],
      ...("place" in e ? [e.place + " / 6"] : [e.points, e.wins, e.runnerUp]),
      elapsed(e.ms),
    ]);
    if (e.id === highlight) tr.className = "mine";
    table.append(tr);
  });
  el("emptyBoard").textContent = entries
    ? entries.length
      ? ""
      : "No times yet"
    : busy
      ? "Loading times…"
      : "No saved times. Connect and refresh.";
}
scores.changed = render;
function refresh() {
  void scores.sync(key());
  render();
}
function retry() {
  void scores.sync(panel.open ? key() : undefined);
  render();
}
board.onchange = skill.onchange = () => {
  highlight = "";
  refresh();
};
el("refresh").onclick = refresh;
el("exitBoard").onclick = () => panel.close();
window.addEventListener("offline", render);
window.addEventListener("online", retry);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) retry();
});
setInterval(() => {
  if (!document.hidden && scores.pending.length) void scores.sync();
}, 60000);
retry();
export function showBoard(course: string, level: number, id = "") {
  board.value = course;
  skill.value = String(level);
  highlight = id;
  panel.showModal();
  refresh();
}
export { scores };

export const nameDialog = el("nameDialog") as HTMLDialogElement;
const input = el("driver") as HTMLInputElement;
const lastName = "wr.driver.v1";
function completeName(value: string) {
  const name = displayName(value);
  if (name) write(lastName, name);
  nameDialog.close();
  void scores.finishNaming(name);
}
el("nameForm").onsubmit = (e) => {
  e.preventDefault();
  completeName(input.value);
};
el("guest").onclick = () => completeName("");
nameDialog.oncancel = (e) => {
  e.preventDefault();
  completeName("");
};

// A final round can qualify on two boards. Check both before asking once.
export async function askName() {
  if (!scores.candidates().length && !navigator.onLine) {
    completeName("");
    return;
  }
  const status = el("nameStatus");
  const form = el("nameForm");
  status.textContent = "Checking the top 10…";
  form.classList.add("checking");
  nameDialog.showModal();
  const checked = await Promise.race([
    scores.sync().then(() => true),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 1800)),
  ]);
  if (!nameDialog.open) return;
  const candidates = scores.candidates();
  if (!candidates.length) {
    completeName("");
    return;
  }
  const confirmed =
    checked &&
    navigator.onLine &&
    candidates.every((c) => !scores.failed.has(c.key));
  const labels = candidates.map(
    ({ key }) =>
      courses.find((c) => key.startsWith(c.id + "/"))?.name ?? "Campaign",
  );
  status.textContent =
    labels.join(" + ") + (confirmed ? " · Top 10" : " · Pending top 10 check");
  input.value = displayName(read(lastName));
  form.classList.remove("checking");
  input.focus();
  input.select();
}
