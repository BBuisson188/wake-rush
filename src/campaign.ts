import { lanier, cape, cabo, bahamas, canyon } from "./lake.ts";
import { names, type Race } from "./race.ts";
import { hulls, read, write, timed, totals, compare } from "./scores.ts";

export const tour = [lanier, cape, cabo, bahamas, canyon];
type Round = { order: number[]; ms: number; model: number };
export type Season = {
  level: number;
  color: number;
  initial: number;
  model: number;
  rounds: Round[];
  racing: boolean;
  retries: number;
};
const key = "wr.campaign.v1";
export function newSeason(level: number, model: number, color: number): Season {
  return {
    level,
    model,
    initial: model,
    color,
    rounds: [],
    racing: false,
    retries: 0,
  };
}
export const saveSeason = (season: Season | null) => write(key, season);
export const canRestart = (s: Season) =>
  s.level === 0 || (s.level === 1 && s.retries === 0);
export function finishRound(s: Season, race?: Race) {
  if (!s.racing || s.rounds.length >= tour.length) return;
  // Take the same finish-line snapshot as Quick Race. Retirements rank last.
  const order = race ? race.standings().map((b) => b.id) : [1, 2, 3, 4, 5, 0];
  const ms = race ? Math.round(race.player.finish * 1000) : 0;
  if (!ms) order.push(...order.splice(order.indexOf(0), 1));
  s.rounds.push({ order, ms, model: s.model });
  s.racing = false;
}
export function loadSeason(): Season | undefined {
  const s: Season = read(key);
  if (
    !s ||
    ![0, 1, 2].includes(s.level) ||
    ![0, 1, 2].includes(s.initial) ||
    ![0, 1, 2].includes(s.model) ||
    ![0, 1, 2, 3, 4, 5].includes(s.color) ||
    !Array.isArray(s.rounds) ||
    s.rounds.length > 5 ||
    !s.rounds.every(
      (r) =>
        r &&
        Array.isArray(r.order) &&
        r.order.slice().sort().join() === "0,1,2,3,4,5" &&
        Number.isInteger(r.ms) &&
        [0, 1, 2].includes(r.model),
    )
  )
    return;
  // Closing the app mid-event follows the same restart limits as pausing.
  if (s.racing) {
    if (canRestart(s)) {
      s.retries++;
      s.racing = false;
    } else finishRound(s);
    saveSeason(s);
  }
  return s;
}
export function standings(s: Season) {
  return names
    .map((name, id) => {
      const rounds = s.rounds.map((r) => ({
        place: r.order.indexOf(id) + 1,
        ms: 0,
      }));
      return { name, id, ...totals(rounds), last: rounds.at(-1)?.place };
    })
    .sort(
      (a, b) => compare(a, b) || (a.last ?? 0) - (b.last ?? 0) || a.id - b.id,
    );
}
export function campaignScore(s: Season) {
  const rounds = s.rounds.map((r) => ({
    place: r.order.indexOf(0) + 1,
    ms: r.ms,
  }));
  if (rounds.length !== tour.length || !rounds.every(timed)) return;
  const first = s.rounds[0].model;
  const mixed = s.rounds.some((r) => r.model !== first);
  if (s.level === 2 && (mixed || first !== s.initial)) return;
  return { boat: mixed ? "mixed" : hulls[first], rounds };
}
