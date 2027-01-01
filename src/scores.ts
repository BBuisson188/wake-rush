import { courses } from "./lake.ts";
import { levels } from "./race.ts";

export const hulls = ["deep-v", "catamaran", "sprint"];
export const awards = [0, 10, 6, 4, 3, 2, 1];
export const boardKey = (board: string, level: number) =>
  board + "/" + levels[level].toLowerCase();
const validKeys = new Set(
  [...courses.map((c) => c.id), "campaign"].flatMap((b) =>
    levels.map((_, i) => boardKey(b, i)),
  ),
);
const endpoint = "https://wake-rush-leaderboard.beau-atl.workers.dev/v1/";
const queueKey = "wr.scores.v1";
const uuid =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export type Finish = { place: number; ms: number };
type Totals = { ms: number; points: number; wins: number; runnerUp: number };
type Identity = { id: string; boat: string; name?: string };
export function displayName(raw: unknown) {
  if (typeof raw !== "string") return "";
  const name = raw
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, "")
    .trim()
    .replace(/\s+/g, " ");
  return name.length <= 16 ? name : "";
}
export type Entry = Identity & (Finish | Totals);
type Submission = Identity & (Finish | { rounds: Finish[] });
type Pending = { key: string; score: Submission };
const campaign = (key: string) => key.startsWith("campaign/");
const integer = (x: number, min: number, max: number) =>
  Number.isInteger(x) && x >= min && x <= max;
export const timed = (r: Finish) =>
  !!r && integer(r.place, 1, 6) && integer(r.ms, 60000, 86400000);
function identity(key: string, x: Identity) {
  return (
    validKeys.has(key) &&
    !!x &&
    uuid.test(x.id) &&
    (hulls.includes(x.boat) ||
      (campaign(key) && key !== "campaign/hard" && x.boat === "mixed"))
  );
}
function valid({ key, score }: Pending) {
  return (
    identity(key, score) &&
    ("rounds" in score
      ? campaign(key) &&
        Array.isArray(score.rounds) &&
        score.rounds.length === 5 &&
        score.rounds.every(timed)
      : !campaign(key) && timed(score))
  );
}
export function totals(rounds: Finish[]): Totals {
  return {
    ms: rounds.reduce((n, r) => n + r.ms, 0),
    points: rounds.reduce((n, r) => n + awards[r.place], 0),
    wins: rounds.filter((r) => r.place === 1).length,
    runnerUp: rounds.filter((r) => r.place === 2).length,
  };
}
export function compare(a: Finish | Totals, b: Finish | Totals) {
  if ("place" in a && "place" in b) return a.place - b.place || a.ms - b.ms;
  if ("points" in a && "points" in b)
    return (
      b.points - a.points ||
      b.wins - a.wins ||
      b.runnerUp - a.runnerUp ||
      a.ms - b.ms
    );
  throw Error("Wrong leaderboard");
}
function validBoard(key: string, entries: Entry[]) {
  return (
    Array.isArray(entries) &&
    entries.length <= 10 &&
    entries.every(
      (e, i) =>
        identity(key, e) &&
        ("place" in e
          ? !campaign(key) && timed(e)
          : campaign(key) &&
            integer(e.ms, 300000, 432000000) &&
            integer(e.points, 5, 50) &&
            integer(e.wins, 0, 5) &&
            integer(e.runnerUp, 0, 5 - e.wins)) &&
        (!i || compare(entries[i - 1], e) <= 0),
    ) &&
    new Set(entries.map((e) => e.id)).size === entries.length
  );
}

function qualifies(s: Submission, entries: Entry[]) {
  const value = "rounds" in s ? totals(s.rounds) : s;
  return (
    !entries.some((e) => e.id === s.id) &&
    (entries.length < 10 || compare(value, entries[9]) < 0)
  );
}

export function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}
export function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export class Scores {
  pending: Pending[] = [];
  cache = new Map<string, Entry[]>();
  failed = new Set<string>();
  busy = new Set<string>();
  volatile = false;
  private naming = new Set<string>();
  private running?: Promise<void>;
  private requested = new Set<string>();
  changed = () => {};
  constructor() {
    const saved = read(queueKey);
    if (Array.isArray(saved))
      this.pending = saved.filter((item) => item && valid(item));
    for (const key of validKeys) {
      const entries = read("wr.board." + key);
      if (validBoard(key, entries)) this.cache.set(key, entries);
    }
    try {
      // Retire credentials left by older game versions.
      sessionStorage.removeItem("wr.gameCode");
    } catch {}
  }
  record(
    key: string,
    boat: string,
    result: Finish | { rounds: Finish[] },
    ask = false,
  ) {
    const item = { key, score: { id: crypto.randomUUID(), boat, ...result } };
    if (!valid(item)) return;
    if (ask) this.naming.add(item.score.id);
    this.pending.push(item);
    this.save();
    if (!ask) void this.sync();
    return item.score.id;
  }
  candidates() {
    return this.pending.filter(({ key, score }) => {
      if (!this.naming.has(score.id)) return false;
      const entries = this.cache.get(key);
      return !entries || qualifies(score, entries);
    });
  }
  finishNaming(raw: string) {
    const name = displayName(raw);
    for (const { score } of this.pending) {
      if (this.naming.has(score.id) && name) score.name = name;
    }
    this.naming.clear();
    this.save();
    return this.sync();
  }
  private save() {
    this.volatile = !write(queueKey, this.pending);
    this.changed();
  }
  // One writer across all boards. New finishes and reconnects can arrive mid-request.
  sync(view?: string) {
    if (!navigator.onLine) {
      this.changed();
      return Promise.resolve();
    }
    if (view && validKeys.has(view)) this.requested.add(view);
    for (const item of this.pending) this.requested.add(item.key);
    if (!this.running && this.requested.size) {
      this.running = this.drain().finally(() => {
        this.running = undefined;
        if (this.requested.size) void this.sync();
      });
    }
    return this.running ?? Promise.resolve();
  }
  private async drain() {
    for (const key of this.requested) {
      this.requested.delete(key);
      this.busy.add(key);
      this.changed();
      try {
        const entries = await this.request(key);
        this.failed.delete(key);
        await this.submit(key, entries);
      } catch {
        this.failed.add(key);
      } finally {
        this.busy.delete(key);
        this.changed();
      }
    }
  }
  private async submit(key: string, entries: Entry[]) {
    for (const item of this.pending.filter((item) => item.key === key)) {
      const s = item.score;
      // Only a fresh, complete top ten can rule out a new result. A lost
      // acknowledgement may also have left our own UUID on the board.
      if (qualifies(s, entries)) {
        if (this.naming.has(s.id)) continue;
        entries = await this.request(key, s);
      }
      this.pending.splice(this.pending.indexOf(item), 1);
      this.save();
    }
  }
  private async request(key: string, score?: Submission) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(endpoint + key, {
        signal: controller.signal,
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
        ...(score
          ? {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(score),
            }
          : {}),
      });
      if (!response.ok) throw Error("Board unavailable");
      const { entries, rank } = await response.json();
      if (
        !validBoard(key, entries) ||
        (score && rank !== null && !integer(rank, 1, 10))
      )
        throw Error("Invalid score response");
      this.cache.set(key, entries);
      write("wr.board." + key, entries);
      return entries as Entry[];
    } finally {
      clearTimeout(timer);
    }
  }
}
