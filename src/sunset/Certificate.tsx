import React, { useState, useEffect } from "react";
import { gamePlayer, request, onWebsite } from "../players";
import * as S from "./simulation";
import { certificateSvg, score, type Result } from "./certificateArt";
import { exportFile, native } from "../platform";
import { executivePortrait } from "./Executive";
import room from "../../docs/ShowFloor/boardroom.png";

export type Academy = {
  active: boolean;
  organisation: string | null;
  owner: number | null;
  expires: number | null;
};
type Link = {
  id: string;
  url: string;
  rank: string;
  show: string;
  season: string;
};
type Listing = { canPublish: boolean; signedIn: boolean; links: Link[] };
function shareUrl(link: Link) {
  return (
    "https://www.linkedin.com/sharing/share-offsite/?url=" +
    encodeURIComponent(link.url)
  );
}
function linkedIn(link: Link) {
  return (
    <a
      className="sfbtn professional"
      target="_blank"
      rel="noopener noreferrer"
      href={shareUrl(link)}
    >
      Share on LinkedIn ↗
    </a>
  );
}
export function Published() {
  const [links, set] = useState<Link[]>([]),
    [error, report] = useState("");
  useEffect(() => {
    if (onWebsite)
      void request<Listing>("certificates")
        .then((a) => set(a.links))
        .catch(() => {});
  }, []);
  if (!links.length) return null;
  return (
    <details>
      <summary>Public certificates · {links.length}</summary>
      {links.map((l) => (
        <div key={l.id}>
          <p>
            {l.show} · {l.season} · {l.rank}
          </p>
          <div className="sftools">
            {linkedIn(l)}
            <button
              onClick={async () => {
                try {
                  await request("certificates/" + l.id, {}, "DELETE");
                  set((a) => a.filter((x) => x.id !== l.id));
                } catch {
                  report("Could not remove this link. Try again.");
                }
              }}
            >
              Remove public link
            </button>
          </div>
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
function photo(url: string) {
  const image = new Image();
  image.src = url;
  return image.decode().then(() => image);
}
async function draw(g: S.Career, r: Result, rank?: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 840;
  const ctx = canvas.getContext("2d")!;
  const bg = await photo(room);
  const scale = Math.max(canvas.width / bg.width, canvas.height / bg.height);
  ctx.drawImage(
    bg,
    (canvas.width - bg.width * scale) / 2,
    (canvas.height - bg.height * scale) / 2,
    bg.width * scale,
    bg.height * scale,
  );
  const art = canvas.toDataURL("image/jpeg", 0.84);
  const avatar = await executivePortrait(g.ceo);
  const svg = certificateSvg(r, art, avatar, rank);
  const url = URL.createObjectURL(
    new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
  );
  try {
    const img = await photo(url);
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function Certificate({ g, academy }: { g: S.Career; academy: Academy }) {
  const [png, set] = useState(""),
    [msg, status] = useState(""),
    [link, publish] = useState<Link>(),
    [busy, wait] = useState(false);
  const [canPublish, enable] = useState(false);
  const { staff: team, exhibitors } = S.satisfaction(g);
  const { profit, revenue } = S.totals(g);
  const result: Result = {
    name: g.ceo.name.trim() || "Guest CEO",
    show: g.name,
    season: S.season(g),
    team,
    exhibitors,
    profit,
    revenue,
    visits: g.visitors,
    registrations: g.registrations,
    sold: S.sold(g).length,
  };
  const caption =
    "I ran " +
    result.show +
    " as CEO in Show Floor. " +
    S.money(Math.abs(profit)) +
    (profit >= 0 ? " profit" : " loss") +
    ", " +
    team +
    "% team satisfaction and " +
    exhibitors +
    "% exhibitor satisfaction. My score was " +
    score(result) +
    "/100. Can you beat it? #ShowFloor #EventProfs";
  useEffect(() => {
    if (onWebsite)
      void request<Listing>("certificates")
        .then((r) => enable(r.canPublish && r.signedIn))
        .catch(() => {});
  }, []);
  useEffect(() => {
    let live = true;
    draw(g, result, link?.rank)
      .then((v) => {
        if (live) set(v);
      })
      .catch(() => {
        if (live)
          status(
            "Unable to draw your certificate. You can still copy the results.",
          );
      });
    return () => {
      live = false;
    };
  }, [g, link?.rank]);
  const run = async (fn: () => Promise<string>) => {
    if (busy) return;
    wait(true);
    try {
      status(await fn());
    } catch (e) {
      status(e instanceof Error ? e.message : "Please try again.");
    } finally {
      wait(false);
    }
  };
  return (
    <section className="certificate">
      <div className="split3">
        <h2>CEO performance certificate</h2>
        <b>{score(result)}/100</b>
      </div>
      {png && (
        <img
          className="award"
          alt={
            "CEO performance certificate for " +
            result.name +
            " · " +
            result.season
          }
          src={png}
        />
      )}
      <div className="sftools">
        <button
          className="sfprimary"
          disabled={!png || busy}
          onClick={() =>
            run(async () => {
              await exportFile("Show Floor " + result.season, png, "png");
              return native
                ? "Sharing options opened."
                : "Certificate downloaded. Attach the PNG to your post.";
            })
          }
        >
          {native ? "Share certificate" : "Download certificate"}
        </button>
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              await navigator.clipboard.writeText(
                caption + (link ? " " + link.url : ""),
              );
              return "Caption copied.";
            })
          }
        >
          Copy caption
        </button>
        {link ? (
          linkedIn(link)
        ) : (
          <a
            className="sfbtn professional"
            href="https://www.linkedin.com/feed/?shareActive=true"
            target="_blank"
            rel="noopener noreferrer"
          >
            Share on LinkedIn ↗
          </a>
        )}
      </div>
      {!link && (
        <p>
          Download your certificate and attach it to a LinkedIn post. Your
          portrait stays on this device until you share it.
        </p>
      )}
      {canPublish && !link && (
        <details>
          <summary>Create a public link for LinkedIn</summary>
          <p>
            This publishes your CEO name, event, season and results with a
            community rank. Your portrait and email stay private. Anyone with
            the link can view it. You can remove the link in Careers.
          </p>
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                const l = await request<Link>("certificates", {
                  result,
                  consent: true,
                  playerId: (await gamePlayer)?.id,
                });
                publish(l);
                return "Link created. Choose Share on LinkedIn to review your post.";
              })
            }
          >
            Publish my result
          </button>
        </details>
      )}
      {link && (
        <div>
          <p>
            <a href={link.url} target="_blank" rel="noopener noreferrer">
              View public result ↗
            </a>{" "}
            · {link.rank} among player submissions
          </p>
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await request("certificates/" + link.id, {}, "DELETE");
                publish(undefined);
                return "Public link removed.";
              })
            }
          >
            Remove public link
          </button>
        </div>
      )}
      {academy.active && (
        <details>
          <summary>Academy · {academy.organisation}</summary>
          <p>
            Share your latest event figures and decision count with the training
            organiser. This replaces your previous report. Withdraw it from the
            Academy page.
          </p>
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                const { show, season, sold, visits } = result;
                await request("academy/report", {
                  owner: academy.owner,
                  playerId: (await gamePlayer)?.id,
                  consent: true,
                  show,
                  season,
                  sold,
                  visits,
                  profit,
                  team,
                  exhibitors,
                  decisions: g.caseCount,
                });
                return "Shared with " + academy.organisation + ".";
              })
            }
          >
            Share with my organiser
          </button>
        </details>
      )}
      <details>
        <summary>Score and suggested caption</summary>
        <p>
          Profit margin contributes up to 40 points at a 25% margin. Exhibitor
          satisfaction adds up to 25, team satisfaction 20 and visitor turnout
          15. This is a simulation result.
        </p>
        <p>{caption}</p>
      </details>
      {msg && <p role="status">{msg}</p>}
    </section>
  );
}
