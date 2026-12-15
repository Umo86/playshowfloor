import type { Game } from "./game.ts";
import { months, types } from "../data/config.ts";
import { capacity } from "./formulas.ts";

export type Season = "Spring" | "Autumn";
export type SeasonRecord = {
  year: number;
  edition: number;
  season: Season;
  date: number;
  finished: boolean;
  net: number;
  visitors: number;
  stands: number;
  sqm: number;
  rep: number;
  score: number;
  cash: number;
  bonus: number;
  investment: number;
};
export const seasonName = (g: Pick<Game, "season" | "year">) =>
  g.season + " " + g.year;
export const midpoint = (g: Game) => g.planningWeeks / 2;
export const holidayWeek = (g: Game) => (g.planningWeeks === 52 ? 36 : 18);
export const calendarWeeks = (season: Season) =>
  Array.from({ length: 13 }, (_, i) => (season === "Spring" ? 9 : 35) + i);
export const calendarDate = (date: number) =>
  months[Math.floor((date * 12) / 52)] + " · Week " + (date + 1);
export function following(g: Game) {
  const season: Season = g.season === "Spring" ? "Autumn" : "Spring";
  const week = calendarWeeks(g.season).indexOf(g.date);
  return {
    season,
    year: g.year + (season === "Spring" ? 1 : 0),
    date: calendarWeeks(season)[week < 0 ? 7 : week],
  };
}
export function challenge(g: Game, visitors: number, sqm: number) {
  const spring = g.season === "Spring",
    step = Math.min(8, Math.floor((g.edition - 1) / 2));
  const target = spring
    ? Math.round((types[g.type].audience * (0.12 + step * 0.005)) / 100) * 100
    : 60 + step * 3;
  const value = spring ? visitors : Math.floor((100 * sqm) / capacity(g.gross));
  const label = spring
    ? target.toLocaleString("en-GB") + " visitors"
    : target + "% of space sold";
  return {
    target,
    value,
    label,
    met: g.stands.length > 0 && value >= target,
    reward: 12000 + step * 2000,
  };
}
export function totals(records: SeasonRecord[]) {
  return records.reduce(
    (out, s) => ({
      visitors: out.visitors + s.visitors,
      net: out.net + s.net,
      stands: out.stands + s.stands,
      finished: out.finished + Number(s.finished),
      bonus: out.bonus + s.bonus,
    }),
    { visitors: 0, net: 0, stands: 0, finished: 0, bonus: 0 },
  );
}
export function validRecord(s: SeasonRecord) {
  return (
    s &&
    ["Spring", "Autumn"].includes(s.season) &&
    typeof s.finished === "boolean" &&
    [
      s.year,
      s.edition,
      s.date,
      s.visitors,
      s.net,
      s.stands,
      s.sqm,
      s.rep,
      s.score,
      s.cash,
      s.bonus,
      s.investment,
    ].every(Number.isFinite)
  );
}
