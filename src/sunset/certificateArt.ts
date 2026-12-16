export type Result = {
  name: string;
  show: string;
  season: string;
  profit: number;
  revenue: number;
  team: number;
  exhibitors: number;
  sold: number;
  visits: number;
  registrations: number;
};
const clip = (n: number) => Math.max(0, Math.min(1, n));
export function score(r: Result) {
  const margin = r.revenue > 0 ? clip(r.profit / (0.25 * r.revenue)) : 0;
  const turnout = r.registrations > 0 ? clip(r.visits / r.registrations) : 0;
  return Math.round(
    40 * margin + 0.25 * r.exhibitors + 0.2 * r.team + 15 * turnout,
  );
}
const escapeXML = (s: string) =>
  s
    .replace(/[\u0000-\u001f\u007f]/gu, " ")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
const shorten = (s: string, max: number) =>
  Array.from(s).length <= max
    ? s
    : Array.from(s)
        .slice(0, max - 1)
        .join("") + "…";
export function certificateSvg(
  r: Result,
  backgroundDataUrl: string,
  avatarDataUrl: string,
  rank?: string,
) {
  const n = score(r);
  const gold = "#ffda91",
    white = "#fff5df",
    mint = "#7ff4e1";
  const text = (
    x: number,
    y: number,
    s: string,
    size: number,
    fill = white,
    weight = 700,
    spacing = 0,
    anchor = "start",
  ) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" text-anchor="' +
    anchor +
    '" font-size="' +
    size +
    '" fill="' +
    fill +
    '" font-weight="' +
    weight +
    '" letter-spacing="' +
    spacing +
    '">' +
    escapeXML(s) +
    "</text>";
  const name = shorten(r.name.trim() || "Guest CEO", 32);
  const show = shorten(r.show, 35);
  const profit =
    (r.profit < 0 ? "−" : "") +
    "£" +
    Math.round(Math.abs(r.profit)).toLocaleString("en-GB");
  const portrait = avatarDataUrl
    ? '<circle cx="1276" cy="316" r="173" fill="#220e24" stroke="#ffda91" stroke-width="4"/><image x="1114" y="154" width="324" height="324" preserveAspectRatio="xMidYMid slice" xlink:href="' +
      avatarDataUrl +
      '" clip-path="url(#portrait)"/>'
    : '<circle cx="1276" cy="316" r="162" fill="#210c24" fill-opacity=".88" stroke="#ffda91" stroke-width="3"/>' +
      text(1276, 299, "SF", 118, gold, 900, 1, "middle") +
      text(1276, 367, "CEO", 37, white, 700, 8, "middle");
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1600" height="840" viewBox="0 0 1600 840"><defs><linearGradient id="shade"><stop stop-color="#170d23"/><stop offset=".52" stop-color="#200e28" stop-opacity=".97"/><stop offset="1" stop-color="#170d23" stop-opacity=".17"/></linearGradient><linearGradient id="night" x2="0" y2="1"><stop stop-color="#240d25" stop-opacity=".08"/><stop offset=".95" stop-color="#170d23"/></linearGradient><clipPath id="portrait"><circle cx="1276" cy="316" r="162"/></clipPath></defs>' +
    '<rect width="1600" height="840" fill="#1e0d21"/><image width="1600" height="840" xlink:href="' +
    backgroundDataUrl +
    '" preserveAspectRatio="xMidYMid slice"/><rect width="1600" height="840" fill="url(#shade)"/><rect width="1600" height="840" fill="url(#night)"/><rect x="32" y="32" width="1536" height="776" fill="none" stroke="#ffda91" stroke-opacity=".74" stroke-width="2"/><g font-family="Arial, sans-serif">' +
    text(92, 122, "SHOW FLOOR", 50, white, 900, -2) +
    text(1510, 116, r.season.toUpperCase(), 26, white, 700, 4, "end") +
    '<path d="M92 162 H990" stroke="#ffda91" stroke-opacity=".6"/>' +
    text(92, 244, "CEO PERFORMANCE CERTIFICATE", 28, gold, 700, 5) +
    text(
      88,
      365,
      name,
      Math.min(100, Math.floor(1390 / Math.max(1, name.length))),
      white,
      800,
      -1,
    ) +
    text(
      94,
      437,
      show,
      Math.min(49, Math.floor(1370 / Math.max(1, show.length))),
      mint,
      700,
    ) +
    text(
      94,
      498,
      r.visits.toLocaleString("en-GB") +
        " visitors    /    " +
        r.sold +
        " stands sold",
      31,
      white,
      400,
    ) +
    portrait +
    '<path d="M92 556 H1508" stroke="#ffda91" stroke-opacity=".62"/>' +
    [
      [94, profit, r.profit < 0 ? "EVENT LOSS" : "EVENT PROFIT"],
      [565, r.team + "%", "TEAM"],
      [860, r.exhibitors + "%", "EXHIBITORS"],
      [1230, n + "/100", "CEO SCORE"],
    ]
      .map(
        ([x, v, l]) =>
          text(+x, 644, String(v), String(v).length > 11 ? 45 : 58, white) +
          text(+x, 688, String(l), 22, gold, 700, 3),
      )
      .join("") +
    text(94, 765, "PLAYSHOWFLOOR.COM", 22, mint, 800, 3) +
    text(
      1508,
      765,
      rank
        ? "Community rank " + rank + "   /   Player-reported result"
        : "Event management simulation",
      24,
      white,
      400,
      0,
      "end",
    ) +
    "</g></svg>"
  );
}
