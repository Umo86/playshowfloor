import { limitLevels } from "./engine/personality";
import { briefing } from "./engine/director";
import { week, playTime } from "./engine/planning";
import { create } from "zustand";
import { review } from "./data/entitlements";
import { editions } from "./data/editions";
import { persist, retrieve, lifecycle, native, edition } from "./platform";
import { initial, decode, encode, type Game } from "./engine/game";
import { gamePlayer, request, type Recruit } from "./players";
import { makeLogo } from "./Brand";
export { edition };
export const pro = false;
export function fresh() {
  const g = initial(crypto.getRandomValues(new Uint32Array(1))[0], true);
  g.cash = review.startingCash;
  g.opening = g.cash;
  g.low = native;
  g.logo = makeLogo(0, 0, 0, g.brand);
  return g;
}
export const useGame = create(() => ({
  g: fresh(),
  panel: "",
  home: true,
  ready: false,
  speed: 0,
  selected: -1,
  notice: "",
}));
export const ui = useGame.setState;
export function notify(notice: string) {
  ui({ notice });
  setTimeout(() => {
    if (useGame.getState().notice === notice) ui({ notice: "" });
  }, 3500);
}
export function save(g: Game, slot = 0) {
  return persist(slot, encode(g)).catch(() =>
    notify("Save failed. Export a copy from Files."),
  );
}
export function update(fn: (g: Game) => void) {
  const g = structuredClone(useGame.getState().g);
  fn(g);
  g.team.forEach(limitLevels);
  g.stamp = Date.now();
  ui({ g });
  void save(g);
}
export function advanceHour() {
  const g = useGame.getState().g;
  if (g.phase !== "plan") return;
  if (briefing(g)) {
    ui({ panel: g.simple ? "" : "Director’s desk", speed: 0 });
    notify("Make the show decision before advancing time.");
    return;
  }
  ui({ speed: 0 });
  update((s) => {
    s.running = false;
    if (s.clock + 1 >= review.seconds) week(s);
    else playTime(s, 1);
  });
  const next = useGame.getState().g;
  if (next.phase !== "plan" || briefing(next)) {
    ui({ panel: next.simple ? "" : "Director’s desk" });
  } else notify("One working hour passed.");
}

export const edit = (p: Partial<Game>) => update((g) => Object.assign(g, p));
export const panel = (panel: string) => ui({ panel });
export const read = async (slot = 0) => {
  const s = await retrieve(slot);
  if (!s) return null;
  const g = decode(s);
  const shared = g.team.filter((m) => m.face.startsWith("/api/characters/"));
  // Saves hold references only. Retain the hire after a photo is withdrawn.
  if (shared.length && (await gamePlayer)) {
    const roster = await request<Recruit[]>("roster").catch(() => null);
    if (roster) {
      const allowed = new Set(
        roster.filter((m) => m.hasFace).map((m) => 1000000 + m.id),
      );
      for (const m of shared) if (!allowed.has(m.id)) m.face = "";
    }
  }
  return g;
};
export function restore(g: Game, resume = false) {
  g.stamp = Date.now();
  ui({
    g,
    ready: true,
    home: false,
    panel: "",
    speed: 0,
    selected: -1,
  });
  void save(g);
}
read()
  .then((g) => (g ? restore(g, true) : ui({ ready: true })))
  .catch(() => {
    ui({ ready: true });
    notify("Could not load autosave.");
  });
export function setSpeed(speed: number) {
  const value = Math.min(review.fast, speed);
  ui({ speed: value });
  update((g) => (g.running = value > 0));
}
lifecycle(
  () => {
    const { g, ready, home } = useGame.getState();
    ui({ speed: 0 });
    if (ready && !home) void save(g);
  },
  () => {
    const s = useGame.getState();
    if (s.panel) {
      panel("");
      return true;
    }
    if (!s.home && s.g.phase === "setup" && s.g.step > 0) {
      edit({ step: s.g.step - 1 });
      return true;
    }
    return false;
  },
);
