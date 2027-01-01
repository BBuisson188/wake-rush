import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { boardKey, compare, Scores, totals, timed } from "./src/scores.ts";
import {
  newSeason,
  standings,
  saveSeason,
  loadSeason,
  canRestart,
  campaignScore,
  finishRound,
} from "./src/campaign.ts";

const base = "https://wake-rush-leaderboard.beau-atl.workers.dev/v1/";
const key = "cape/easy";
const finish = { place: 2, ms: 214532 };
const rounds = [1, 2, 1, 3, 1].map((place, i) => ({ place, ms: 200000 + i }));
const results = (n = 10) =>
  Array.from({ length: n }, () => ({
    id: crypto.randomUUID(),
    boat: "sprint",
    ...finish,
  }));
const memory = () => {
  const data = new Map();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  };
};
let calls, reply;
beforeEach(() => {
  Object.defineProperty(globalThis, "localStorage", {
    value: memory(),
    configurable: true,
  });
  Object.defineProperty(globalThis, "sessionStorage", {
    value: memory(),
    configurable: true,
  });
  navigator.onLine = false;
  calls = [];
  reply = () => Response.json({ entries: [] });
  globalThis.fetch = async (url, options) => {
    const body = options.body && JSON.parse(options.body);
    calls.push({ url, headers: options.headers, body });
    return reply(body, url);
  };
});
test("public reads cache all 18 boards separately, preserving accepted tie order", async () => {
  navigator.onLine = true;
  const scores = new Scores();
  const boards = new Map();
  for (const name of [
    "cape",
    "lanier",
    "cabo",
    "bahamas",
    "canyon",
    "campaign",
  ])
    for (const level of [0, 1, 2]) {
      const path = boardKey(name, level);
      const entries = results(3).map((e) =>
        name === "campaign" ? { id: e.id, boat: e.boat, ...totals(rounds) } : e,
      );
      boards.set(path, entries);
      reply = () => Response.json({ entries });
      await scores.sync(path);
    }
  assert.equal(calls.length, 18);
  assert.deepEqual(
    calls.map((c) => c.url),
    Array.from(boards.keys(), (k) => base + k),
  );
  assert.ok(calls.every((c) => !c.headers && !c.body));
  assert.deepEqual(new Scores().cache, boards);
});
test("offline result persists with one UUID through failed reads, server failure, 401 and automatic retry", async () => {
  sessionStorage.setItem("wr.gameCode", "fixture");
  const first = new Scores();
  assert.equal(sessionStorage.getItem("wr.gameCode"), null);
  const id = first.record(key, "sprint", finish);
  assert.match(id, /^[0-9a-f-]{14}4[0-9a-f-]{3}-[89ab]/);
  assert.ok(!localStorage.getItem("wr.scores.v1").includes("fixture"));
  assert.equal(calls.length, 0);
  const scores = new Scores();
  navigator.onLine = true;
  reply = () => {
    throw Error("disconnected");
  };
  await scores.sync();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].body, undefined);
  for (const status of [503, 401]) {
    reply = (body) =>
      body ? new Response(null, { status }) : Response.json({ entries: [] });
    await scores.sync();
    assert.equal(new Scores().pending[0].score.id, id);
  }
  assert.ok(scores.failed.has(key));
  assert.equal(calls.length, 5);
  reply = (body) =>
    Response.json(body ? { rank: 1, entries: [body] } : { entries: [] });
  await scores.sync();
  assert.ok(calls.every((c) => !new Headers(c.headers).has("Authorization")));
  assert.equal(calls.at(-1).headers["Content-Type"], "application/json");
  for (const c of calls.filter((c) => c.body))
    assert.deepEqual(c.body, { id, boat: "sprint", ...finish });
  assert.equal(new Scores().pending.length, 0);
  assert.equal(new Scores().cache.get(key)[0].id, id);
});
test("skip already accepted IDs, worse places and exact cutoff ties, accept null rank after competition", async () => {
  const scores = new Scores();
  const id = scores.record(key, "sprint", { place: 1, ms: 100000 });
  scores.record(key, "sprint", finish);
  scores.record(key, "sprint", { place: 3, ms: 60000 });
  const contender = scores.record(key, "deep-v", { place: 1, ms: 500000 });
  const entries = results();
  entries[0] = { id, boat: "sprint", place: 1, ms: 100000 };
  const latest = results().map((e) => ({ ...e, place: 1, ms: 100000 }));
  navigator.onLine = true;
  reply = (body) =>
    Response.json(body ? { rank: null, entries: latest } : { entries });
  await scores.sync();
  assert.equal(calls.length, 2);
  assert.equal(calls[1].body.id, contender);
  assert.deepEqual(new Scores().cache.get(key), latest);
  assert.deepEqual(new Scores().pending, []);
});
test("campaign uses all tie breaks and the board returned by each POST", async () => {
  const value = totals(rounds);
  assert.deepEqual(value, { points: 40, wins: 3, runnerUp: 1, ms: 1000010 });
  for (const worse of [
    { points: 39, wins: 4 },
    { wins: 2, runnerUp: 2 },
    { runnerUp: 0, ms: 300000 },
    { ms: 1000011 },
  ])
    assert.ok(compare(value, { ...value, ...worse }) < 0);
  const path = "campaign/normal",
    scores = new Scores();
  assert.equal(scores.record("campaign/hard", "mixed", { rounds }), undefined);
  assert.equal(
    scores.record(path, "mixed", { rounds: rounds.slice(1) }),
    undefined,
  );
  const id = scores.record(path, "mixed", { rounds });
  scores.record(path, "catamaran", { rounds });
  const entries = results().map((e) => ({ id: e.id, boat: e.boat, ...value }));
  entries[9] = { ...entries[9], id, boat: "mixed" };
  reply = (body) =>
    Response.json(
      body ? { entries, rank: 10 } : { entries: entries.slice(0, 9) },
    );
  navigator.onLine = true;
  await scores.sync();
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1].body, { id, boat: "mixed", rounds });
  assert.deepEqual(scores.pending, []);
});
test("malformed responses cannot discard scores or replace the cache", async () => {
  const scores = new Scores();
  scores.record(key, "sprint", finish);
  navigator.onLine = true;
  for (const entries of [null, Array(10).fill(results(1)[0]), [{}, {}]]) {
    reply = () => Response.json({ entries });
    await scores.sync();
  }
  assert.equal(calls.length, 3);
  assert.equal(scores.pending.length, 1);
  assert.equal(scores.cache.size, 0);
});
test("campaign persists a locked grid, restart budget, local points and five timed results", () => {
  assert.ok(
    timed({ place: 6, ms: 86400000 }) && timed({ place: 1, ms: 60000 }),
  );
  for (const ms of [0, 59999, 60000.1, 86400001])
    assert.ok(!timed({ place: 1, ms }));
  for (const place of [0, 7, 2.5]) assert.ok(!timed({ place, ms: 100000 }));
  for (const level of [0, 1, 2]) {
    const s = newSeason(level, 2, 3);
    s.racing = true;
    saveSeason(s);
    const resume = loadSeason();
    assert.equal(canRestart(resume), level === 0);
    assert.equal(resume.rounds.length, level === 2 ? 1 : 0);
    assert.deepEqual(loadSeason(), resume);
    for (let i = resume.rounds.length; i < 5; i++) {
      resume.racing = true;
      if (level < 2 && i === 2) resume.model = 1;
      finishRound(resume, {
        player: { finish: 210.1234 },
        standings: () => [0, 1, 2, 3, 4, 5].map((id) => ({ id })),
      });
      if (i < 4) assert.equal(campaignScore(resume), undefined);
    }
    assert.equal(standings(resume)[0].points, level === 2 ? 41 : 50);
    if (level === 2) assert.equal(campaignScore(resume), undefined);
    else
      assert.deepEqual(campaignScore(resume), {
        boat: "mixed",
        rounds: Array(5).fill({ place: 1, ms: 210123 }),
      });
  }
});

test("hold a top ten result for a name, filter a tied cutoff and reuse the name on retry", async () => {
  const s = new Scores();
  navigator.onLine = true;
  const entries = results();
  reply = () => Response.json({ entries });
  const id = s.record(key, "deep-v", { place: 1, ms: 250000 }, true);
  s.record(key, "sprint", finish, true);
  await s.sync();
  assert.equal(calls.length, 1);
  assert.deepEqual(
    s.candidates().map((c) => c.score.id),
    [id],
  );
  reply = (body) =>
    body ? new Response(null, { status: 503 }) : Response.json({ entries });
  await s.finishNaming("  Sam   R  ");
  assert.equal(calls.at(-1).body.name, "Sam R");
  const retry = new Scores();
  reply = (body) =>
    Response.json(
      body ? { entries: [body, ...entries.slice(0, 9)], rank: 1 } : { entries },
    );
  await retry.sync();
  assert.equal(calls.at(-1).body.id, id);
  assert.equal(retry.pending.length, 0);
  assert.equal(new Scores().cache.get(key)[0].name, "Sam R");
});
test("name the last race and campaign together offline, then let a different racer choose Guest", async () => {
  const s = new Scores();
  s.record(key, "catamaran", finish, true);
  s.record("campaign/easy", "mixed", { rounds }, true);
  await s.finishNaming("River");
  s.record(key, "deep-v", finish, true);
  await s.finishNaming("");
  assert.equal(calls.length, 0);
  const saved = new Scores();
  assert.deepEqual(
    saved.pending.map((p) => p.score.name),
    ["River", "River", undefined],
  );
  navigator.onLine = true;
  reply = (body) =>
    Response.json(body ? { rank: null, entries: [] } : { entries: [] });
  await saved.sync();
  assert.deepEqual(
    calls.filter((c) => c.body).map((c) => c.body.name),
    ["River", undefined, "River"],
  );
});
