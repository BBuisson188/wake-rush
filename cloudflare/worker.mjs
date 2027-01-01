// Wake Rush. D1 binding DB. Optional display names, no accounts.
const origin = "https://bbuisson188.github.io";
const route =
  /^\/v1\/(lanier|cape|cabo|bahamas|canyon|campaign)\/(easy|normal|hard)$/;
const points = [0, 10, 6, 4, 3, 2, 1];
const rank =
  "points DESC, wins DESC, seconds DESC, finish ASC, elapsed_ms ASC, rowid ASC";
const read =
  "SELECT run_id AS id, finish AS place, elapsed_ms AS ms, name, boat, points, wins, seconds AS runnerUp FROM wr_scores WHERE board=? ORDER BY " +
  rank +
  " LIMIT 10";
// A tied entry arriving later loses. Skip the insert altogether if ten
// stored scores already rank at least as well as this one.
const insert = `INSERT INTO wr_scores(board,run_id,finish,elapsed_ms,boat,points,wins,seconds,name)
 SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9
 WHERE (SELECT COUNT(*) FROM wr_scores WHERE board=?1 AND
 (points,wins,seconds,-finish,-elapsed_ms) >= (?6,?7,?8,-?3,-?4)) < 10
 ON CONFLICT(board,run_id) DO NOTHING`;
const validRound = (r) =>
  r &&
  Number.isInteger(r.place) &&
  r.place >= 1 &&
  r.place <= 6 &&
  Number.isInteger(r.ms) &&
  r.ms >= 60000 &&
  r.ms <= 86400000;
function score(data, campaign, difficulty) {
  if (
    !data ||
    typeof data.id !== "string" ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
      data.id,
    )
  )
    return;
  if (
    !["deep-v", "catamaran", "sprint"].includes(data.boat) &&
    !(campaign && difficulty !== "hard" && data.boat === "mixed")
  )
    return;
  if (!campaign)
    return validRound(data)
      ? [data.place, data.ms, data.boat, 0, 0, 0]
      : undefined;
  const rounds = data.rounds;
  if (
    !Array.isArray(rounds) ||
    rounds.length !== 5 ||
    !rounds.every(validRound)
  )
    return;
  // Campaign standings use points, wins, second places, then total time.
  // Use a constant for the single-race finish key so it never affects a campaign tie.
  return [
    1,
    rounds.reduce((n, r) => n + r.ms, 0),
    data.boat,
    rounds.reduce((n, r) => n + points[r.place], 0),
    rounds.filter((r) => r.place === 1).length,
    rounds.filter((r) => r.place === 2).length,
  ];
}
function publicResults(rows, campaign) {
  return rows.map(({ id, name, ms, boat, place, points, wins, runnerUp }) =>
    campaign
      ? { id, name, ms, boat, points, wins, runnerUp }
      : { id, name, ms, boat, place },
  );
}
export default {
  async fetch(req, env) {
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    };
    const reply = (payload, status = 200) =>
      Response.json(payload, { status, headers });
    const from = req.headers.get("Origin");
    if (from && from !== origin)
      return reply({ error: "Origin rejected" }, 403);
    const board = new URL(req.url).pathname;
    const match = route.exec(board);
    if (!match) return reply({ error: "Unknown board" }, 404);
    if (req.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    if (!["GET", "POST"].includes(req.method))
      return reply({ error: "Unsupported method" }, 405);
    const campaign = match[1] === "campaign";
    try {
      const list = env.DB.prepare(read).bind(board);
      if (req.method === "GET") {
        const { results } = await list.all();
        return reply({ entries: publicResults(results, campaign) });
      }
      if (
        req.headers.get("Content-Type")?.split(";")[0].trim() !==
        "application/json"
      )
        return reply({ error: "JSON required" }, 415);
      if (!req.body) return reply({ error: "Missing result" }, 400);
      // Cap streamed requests even when no Content-Length is present.
      const reader = req.body.getReader();
      const raw = new Uint8Array(2048);
      let used = 0;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        if (used + value.length > raw.length) {
          await reader.cancel();
          return reply({ error: "Invalid size" }, 413);
        }
        raw.set(value, used);
        used += value.length;
      }
      let data;
      try {
        data = JSON.parse(new TextDecoder().decode(raw.subarray(0, used)));
      } catch {
        return reply({ error: "Invalid JSON" }, 400);
      }
      const values = score(data, campaign, match[2]);
      if (!values) return reply({ error: "Invalid result" }, 400);
      // D1 commits a batch atomically. Duplicate offline retries cannot
      // overwrite a prior result. Earlier entries win exact ties.
      const id = data.id.toLowerCase();
      const name =
        typeof data.name === "string"
          ? data.name
              .replace(
                /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,
                "",
              )
              .trim()
              .replace(/\s+/g, " ")
          : "";
      if (name.length > 16) return reply({ error: "Name too long" }, 400);
      const [, , result] = await env.DB.batch([
        env.DB.prepare(insert).bind(board, id, ...values, name),
        env.DB.prepare(
          "DELETE FROM wr_scores WHERE rowid IN (SELECT rowid FROM wr_scores WHERE board=? ORDER BY " +
            rank +
            " LIMIT -1 OFFSET 10)",
        ).bind(board),
        list,
      ]);
      const entries = publicResults(result.results, campaign);
      const place = entries.findIndex((e) => e.id === id) + 1;
      return reply({ rank: place || null, entries });
    } catch {
      return reply({ error: "Board temporarily unavailable" }, 503);
    }
  },
};
