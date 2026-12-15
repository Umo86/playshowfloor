export interface Player {
  id: number;
  name: string;
  email: string;
  reviewer: number;
}
export interface Recruit {
  id: number;
  name: string;
  title: string;
  department: number;
  skills: string[];
  avatar: number;
  hasFace?: boolean;
}
export interface Nomination extends Recruit {
  subject: "self" | "colleague";
  consent: number;
  status: "pending" | "approved" | "declined";
  hasPhoto: number;
}
export const onWebsite =
  typeof location !== "undefined" &&
  location.protocol.startsWith("http") &&
  location.pathname.startsWith("/play/");
export async function request<T>(
  path: string,
  body?: unknown,
  method = body === undefined ? "GET" : "POST",
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json", "X-Show-Floor": "player" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw Error("Player service is unavailable. Try again shortly.");
  const result = await response.json();
  if (!response.ok)
    throw Error(result.error || "Unable to complete that request.");
  return result;
}
// Pin local saves to the profile that opened the game. The offline app keeps its existing keys.
export const gamePlayer = onWebsite
  ? request<{ player: Player | null }>("session").then((s) => s.player)
  : Promise.resolve(null);
