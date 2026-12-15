import { type Game, report, initial, mood } from "./game.ts";
import { types } from "../data/config.ts";
export function achievements(g: Game) {
  const r = report(g);
  const list: Record<string, boolean> = {
    "Doors open": g.phase === "results",
    "In the black": r.profit > 0,
    "Six figures": r.profit >= 100000,
    "A full house": r.sqm >= g.gross * 0.47,
    "First thousand": r.sqm >= 1000,
    "Room to grow": g.gross > 5000,
    "On the map": r.rep >= 48,
    "Queues round the block": r.visitors > 10000,
    "City within a city": r.visitors >= 20000,
    "Trade favourite": r.score >= 90,
    "People’s choice": r.visitorScore >= 90,
    "See you next year": r.rebook >= 0.6,
    "The long game": g.edition >= 2,
    "Hat trick": g.edition >= 3,
    Comeback: g.mode === 1 && r.profit > 0,
    "House proud": g.office.length >= 3,
    "Dream team": g.team.length >= 7 && g.team.every((s) => mood(s) > 65),
    "Open to all": types[g.type].public,
    "Radio star": g.resolved >= 3,
    "Debt free": !g.loan,
    "Master planner": g.manual,
    "Partners in crime": g.team.some((s) =>
      Object.values(s.bonds).some((x) => x > 25),
    ),
    "No small talk": g.stands.length > 100,
    "Double act": g.archives.length > 0,
  };
  return [
    ...new Set([...g.awards, ...Object.keys(list).filter((k) => list[k])]),
  ];
}
export function nextEdition(g: Game, second: boolean): Game {
  const r = report(g),
    n = initial(g.seed + 971);
  return {
    ...g,
    ...n,
    company: g.company,
    player: g.player,
    bio: g.bio,
    pronouns: g.pronouns,
    companyLogo: g.companyLogo,
    avatar: g.avatar,
    name: second ? "New horizons" : g.name,
    strap: g.strap,
    brand: g.brand,
    logo: g.logo,
    year: g.year + 1,
    edition: g.edition + 1,
    mode: g.mode === 2 ? 2 : 0,
    step: 1,
    venue: g.venue,
    gross: g.gross,
    days: g.days,
    date: g.date,
    type: g.type,
    price: g.price,
    ticket: g.ticket,
    cash: g.cash,
    rep: r.rep,
    team: g.team.map((s) => ({ ...s, off: false, busy: 0 })),
    office: g.office,
    stands: second
      ? []
      : g.stands
          .slice(0, Math.round(g.stands.length * r.rebook))
          .map((s) => ({ ...s, paid: false })),
    offset: g.offset,
    awards: achievements(g),
    archives: second ? [...g.archives, g.name] : g.archives,
    low: g.low,
    sound: g.sound,
    feet: g.feet,
    tutorial: false,
  };
}
