import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { gamePlayer, onWebsite } from "./players";
import { get, set } from "idb-keyval";

export const edition = "free" as const;
export const native = Capacitor.isNativePlatform();
let pending = Promise.resolve();
async function saveKey(slot: number) {
  const prefix = onWebsite
    ? "profile-" + ((await gamePlayer)?.id ?? "guest") + "-"
    : "";
  return prefix + edition + "-slot-" + slot;
}
const file = (slot: number) => ({
  path: edition + "-show-slot-" + slot + ".json",
  directory: Directory.Data,
  encoding: Encoding.UTF8,
});
export async function persist(slot: number, data: string) {
  const indexed = set(await saveKey(slot), data);
  if (!native) return indexed;
  const disk = pending
    .then(() => Filesystem.writeFile({ ...file(slot), data }))
    .then(() => {});
  pending = disk.catch(() => {});
  return Promise.allSettled([indexed, disk]).then((result) => {
    if (result.every((x) => x.status === "rejected"))
      throw Error("No storage available");
  });
}
export async function retrieve(slot: number): Promise<string | undefined> {
  if (native) {
    await pending;
    try {
      const { data } = await Filesystem.readFile(file(slot));
      if (typeof data === "string") return data;
    } catch {
      /* A new install might only have IndexedDB saves. */
    }
  }
  return get<string>(await saveKey(slot));
}
export function lifecycle(pause: () => void, back: () => boolean) {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  if (!native) return;
  void App.addListener("appStateChange", (state) => {
    if (!state.isActive) pause();
  });
  if (Capacitor.getPlatform() === "android")
    void App.addListener("backButton", () => {
      if (!back()) {
        pause();
        void App.minimizeApp();
      }
    });
}
export async function exportFile(
  name: string,
  content: string,
  kind: "png" | "json",
) {
  const safe = name.replace(/[^a-zA-Z0-9 _.-]/g, "_").slice(0, 70) + "." + kind;
  if (native) {
    const { uri } = await Filesystem.writeFile({
      directory: Directory.Cache,
      path: safe,
      data: kind === "png" ? content.split(",")[1] : content,
      ...(kind === "json" ? { encoding: Encoding.UTF8 } : {}),
    });
    await Share.share({ title: name, files: [uri] });
    return;
  }
  const a = document.createElement("a");
  a.download = safe;
  a.href =
    kind === "png"
      ? content
      : URL.createObjectURL(new Blob([content], { type: "application/json" }));
  a.click();
  if (kind === "json") setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
