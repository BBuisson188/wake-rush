import { courses } from "./lake.ts";
import { levels } from "./race.ts";
import { boardKey, Scores, hulls } from "./scores.ts";

const el = (id: string) => document.getElementById(id)!;
const panel = el("boards") as HTMLDialogElement;
const board = el("board") as HTMLSelectElement;
const skill = el("skill") as HTMLSelectElement;
const input = el("privateCode") as HTMLInputElement;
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
    scores.rejected ? "Code rejected. Enter it again." : "",
    n
      ? n +
        " pending" +
        (!scores.hasCode && !scores.rejected ? " · Enter code to sync" : "")
      : "",
    scores.volatile ? "Storage full. Keep the game open." : "",
  ]
    .filter(Boolean)
    .join(" · ");
  el("codeForm").hidden = scores.hasCode;
  el("forget").hidden = !scores.hasCode;
  el("codeHelp").textContent = scores.hasCode
    ? "Code saved for this session"
    : "Use the private code to post anonymous scores this session.";
  const campaign = board.value === "campaign";
  el("rules").textContent = campaign
    ? "Points, wins, second places, then total time"
    : "Finish position, then race time";
  const table = el("times");
  table.replaceChildren(
    row(true, [
      "#",
      "Boat",
      ...(campaign ? ["Pts", "Wins", "2nd"] : ["Finish"]),
      "Time",
    ]),
  );
  entries?.forEach((e, i) => {
    const tr = row(false, [
      i + 1,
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
panel.onclose = () => (input.value = "");
el("codeForm").onsubmit = (e) => {
  e.preventDefault();
  if (!input.value.trim()) return;
  scores.setCode(input.value);
  input.value = "";
  refresh();
};
el("forget").onclick = () => {
  scores.setCode("");
  input.focus();
};
window.addEventListener("offline", render);
window.addEventListener("online", retry);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) retry();
});
setInterval(() => {
  if (!document.hidden && scores.pending.length && scores.hasCode)
    void scores.sync();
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
