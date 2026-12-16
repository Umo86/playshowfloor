import React, { useState, useEffect } from "react";
import { request, type Player } from "../src/players";
import { money } from "../src/sunset/simulation";
import { ArrowRight, Copy } from "../src/Icons";

type Report = {
  show: string;
  season: string;
  profit: number;
  team: number;
  exhibitors: number;
  visits: number;
  sold: number;
  decisions: number;
  shared: number;
};
export type AcademyState = {
  request: { organisation: string; seats: number; created: number } | null;
  school: {
    owner: number;
    organisation: string;
    expires: number;
    active: boolean;
    seats: number;
    used: number;
    isOwner: boolean;
    inviteExpires: number | null;
  } | null;
  members: { id: number; name: string; report: Report | null }[];
};
const tiers = [
  [10, 499],
  [50, 1499],
  [100, 2499],
  [0, 7500],
] as const;
const title = (n: number) => (n ? n + " seats" : "Enterprise");
const date = (ms: number) =>
  new Date(ms).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const err = (e: unknown) =>
  e instanceof Error ? e.message : "Try again shortly.";

function Result({ r }: { r: Report }) {
  return (
    <div className="classReport">
      <strong>
        {r.show} · {r.season}
      </strong>
      <div>
        {money(r.profit)} {r.profit < 0 ? "loss" : "profit"} · Team {r.team}% ·
        Exhibitors {r.exhibitors}%
      </div>
      <small>
        {r.sold} stands · {r.visits.toLocaleString("en-GB")} visits ·{" "}
        {r.decisions} decisions · Shared {date(r.shared)}
      </small>
    </div>
  );
}

function RequestForm({
  player,
  school,
  submit,
  initialSeats,
  busy,
}: {
  player: Player | null;
  school: AcademyState["school"];
  submit: (body: { organisation: string; seats: number }) => void;
  initialSeats: number;
  busy: boolean;
}) {
  const [seats, pick] = useState<number>(
    school?.seats && [10, 50, 100].includes(school.seats)
      ? school.seats
      : school
        ? 0
        : initialSeats,
  );
  const [org, edit] = useState(school?.organisation ?? "");
  return (
    <div className="licenceSplit">
      <div>
        <div className="kicker">Show Floor Academy</div>
        <h2>{school ? "Renew your licence" : "Run a training session"}</h2>
        <p>
          Give each learner an event to run. Compare what happens when they
          discount a stand, pay for cover or turn down a sponsor.
        </p>
        <p>
          Every active seat includes Pro. Trainers can see the results learners
          choose to share. Your licence includes one seat for the organiser.
          Studio is sold separately.
        </p>
        <a href="/play/" className="textLink">
          Try the simulation free →
        </a>
      </div>
      <form
        className="paper"
        onSubmit={(e) => {
          e.preventDefault();
          if (player && org.trim()) submit({ organisation: org.trim(), seats });
        }}
      >
        <fieldset>
          <legend>Annual team licence</legend>
          <div className="classRates">
            {tiers.map(([n, price]) => (
              <label key={n}>
                <input
                  type="radio"
                  name="seats"
                  checked={n === seats}
                  value={n}
                  onChange={() => pick(n)}
                />
                <span>{title(n)}</span>
                <b>
                  {n ? "" : "From "}
                  {money(price)}
                </b>
              </label>
            ))}
          </div>
        </fieldset>
        {player ? (
          <>
            <label>
              Organisation
              <input
                value={org}
                readOnly={!!school}
                maxLength={90}
                required
                onChange={(e) => edit(e.target.value)}
              />
            </label>
            <small>
              We’ll use {player.email} for this enquiry. We confirm pricing and
              arrange payment by invoice. Access starts when your licence is
              activated.
            </small>
            <button className="button" disabled={busy || !org.trim()}>
              Request {school ? "renewal" : "a quote"} <ArrowRight />
            </button>
          </>
        ) : (
          <>
            <small>
              Sign in to request a quote and arrange payment by invoice.
            </small>
            <a className="button" href={"#login/academy/" + seats}>
              Sign in to enquire <ArrowRight />
            </a>
            <a className="textLink" href={"#register/academy/" + seats}>
              Create a free account →
            </a>
          </>
        )}
      </form>
    </div>
  );
}

function Invitation({
  player,
  code,
  joined,
}: {
  player: Player;
  code: string;
  joined: () => void;
}) {
  const [organisation, setOrg] = useState(""),
    [busy, setBusy] = useState(false),
    [error, say] = useState("");
  useEffect(() => {
    let live = true;
    request<{ organisation: string }>("academy/preview", { code })
      .then((s) => {
        if (live) setOrg(s.organisation);
      })
      .catch((e) => {
        if (live) say(err(e));
      });
    return () => {
      live = false;
    };
  }, [code]);
  async function accept() {
    setBusy(true);
    say("");
    try {
      await request("academy/join", { code });
      joined();
    } catch (e) {
      say(err(e));
      setBusy(false);
    }
  }
  return (
    <div className="classInvite paper">
      <div className="kicker">Show Floor Academy / Invitation</div>
      <h1>{organisation ? "Join " + organisation : "Team invitation"}</h1>
      <p>
        Signed in as <b>{player.name}</b>. The organiser will see your display
        name. You choose whether to share your results after each show. Leaving
        the team removes your report.
      </p>
      {error && <p role="alert">{error}</p>}
      {organisation && (
        <button className="button" onClick={accept} disabled={busy}>
          Join Academy <ArrowRight />
        </button>
      )}
      <a href="#academy" className="textLink">
        Back to Academy
      </a>
    </div>
  );
}

export function Academy({
  initialSeats,
  player,
  code,
}: {
  player: Player | null;
  code: string;
  initialSeats: number;
}) {
  const [data, set] = useState<AcademyState | null>(null),
    [issue, fail] = useState(""),
    [status, say] = useState("");
  const [busy, lock] = useState(false),
    [invite, saveInvite] = useState(""),
    [revision, bump] = useState(0);
  const refresh = () => bump((v) => v + 1);
  useEffect(() => {
    if (!player || code) return;
    let live = true;
    request<AcademyState>("academy")
      .then((d) => {
        if (live) {
          set(d);
          fail("");
        }
      })
      .catch((e) => {
        if (live) fail(err(e));
      });
    return () => {
      live = false;
    };
  }, [player?.id, revision, code]);
  async function perform(path: string, change: string, body = {}) {
    if (busy) return;
    fail("");
    say("");
    lock(true);
    try {
      const result = await request<{ code?: string }>("academy/" + path, body);
      if (path === "invite" && result.code)
        saveInvite(location.origin + "/#academy/join/" + result.code);
      if (["revoke", "remove", "leave"].includes(path)) saveInvite("");
      say(change);
      if (path === "request") window.scrollTo(0, 0);
      refresh();
    } catch (e) {
      fail(err(e));
    } finally {
      lock(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(invite);
      say("Invitation link copied.");
    } catch {
      say("Select the link and copy it from the box below.");
    }
  }
  if (code && player)
    return (
      <Invitation
        player={player}
        code={code}
        joined={() => {
          location.hash = "academy";
        }}
      />
    );
  const school = data?.school ?? null;
  const pending = data?.request;
  const canApply = !pending && (!school || school.isOwner);
  return (
    <section className="classroom">
      {(!school || !school.active) && (
        <div className="classHero">
          <div className="kicker">For event teams and educators</div>
          <h1>
            Show Floor
            <br />
            Academy
          </h1>
        </div>
      )}
      {status && (
        <p role="status" className="notice">
          {status}
        </p>
      )}
      {issue && (
        <p role="alert">
          {issue}{" "}
          <button className="textLink" onClick={refresh}>
            Refresh
          </button>
        </p>
      )}
      {player && !data && !issue && <p>Opening Academy…</p>}
      {school && (
        <div className="classHub">
          <div className="kicker">
            Show Floor Academy / {school.isOwner ? "Organiser" : "Learner"}
          </div>
          <h1>{school.organisation}</h1>
          <p>
            {school.used} of {school.seats} seats in use ·{" "}
            {school.active ? "Pro active until " : "Licence expired on "}
            {date(school.expires)}
          </p>
          {school.active && (
            <a className="button" href="/play/">
              Run a show <ArrowRight />
            </a>
          )}
          {!school.active && !school.isOwner && (
            <p>Contact your organiser about renewal.</p>
          )}
          {school.isOwner && school.active && (
            <div className="inviteTools">
              <h2>Invite learners</h2>
              <p>
                Send the link privately. Anyone with it can take a remaining
                seat. A new link replaces the previous one.
              </p>
              {school.inviteExpires && (
                <p>Current link expires {date(school.inviteExpires)}.</p>
              )}
              <div className="actions">
                <button
                  className="mini"
                  disabled={busy || school.used >= school.seats}
                  onClick={() => perform("invite", "Your invitation is ready.")}
                >
                  {school.inviteExpires
                    ? "Replace invitation link"
                    : "Create invitation link"}
                </button>
                {school.inviteExpires && (
                  <button
                    className="textLink"
                    disabled={busy}
                    onClick={() => perform("revoke", "Invitation cancelled.")}
                  >
                    Cancel link
                  </button>
                )}
              </div>
              {invite && (
                <div className="inviteUrl">
                  <input
                    aria-label="Invitation link"
                    value={invite}
                    readOnly
                    onFocus={(e) => e.target.select()}
                  />
                  <button onClick={copy} aria-label="Copy invitation">
                    <Copy />
                  </button>
                </div>
              )}
            </div>
          )}
          <h2>
            {school.isOwner ? "Learners and results" : "My shared result"}
          </h2>
          <p>
            Share your latest result from the end of an edition. The organiser
            sees self-reported scores and display names. Removing a learner also
            deletes their report.
          </p>
          {data?.members.map((m) => (
            <article className="classPerson" key={m.id}>
              <b>
                {m.name}
                {m.id === school.owner ? " · Organiser" : ""}
              </b>
              {m.report ? (
                <Result r={m.report} />
              ) : (
                <small>No result shared</small>
              )}
              {m.id === player?.id && m.report && (
                <button
                  className="textLink"
                  disabled={busy}
                  onClick={() =>
                    perform("withdraw", "Your result has been withdrawn.")
                  }
                >
                  Withdraw result
                </button>
              )}
              {school.isOwner && m.id !== school.owner && (
                <button
                  className="textLink"
                  disabled={busy}
                  onClick={() =>
                    confirm(
                      "Remove " +
                        m.name +
                        " and their report, and cancel the current invite link?",
                    ) &&
                    perform("remove", "Learner removed and link cancelled.", {
                      id: m.id,
                    })
                  }
                >
                  Remove learner
                </button>
              )}
            </article>
          ))}
          {!school.isOwner && (
            <button
              className="textLink"
              disabled={busy}
              onClick={() =>
                confirm("Leave this Academy and delete your shared report?") &&
                perform("leave", "You left this Academy.")
              }
            >
              Leave Academy
            </button>
          )}
        </div>
      )}
      {pending && (
        <div className="pendingEnquiry">
          <div className="kicker">
            Enquiry received · {date(pending.created)}
          </div>
          <h2>{pending.organisation}</h2>
          <p>
            {title(pending.seats)} · We’ll contact you at {player?.email} to
            confirm pricing and arrange an invoice.
          </p>
          <button
            className="textLink"
            disabled={busy}
            onClick={() => perform("cancel", "Enquiry withdrawn.")}
          >
            Withdraw enquiry
          </button>
        </div>
      )}
      {(!player || data) && canApply && (
        <RequestForm
          key={school?.organisation ?? "new"}
          player={player}
          school={school}
          busy={busy}
          initialSeats={initialSeats}
          submit={(args) =>
            perform("request", "Your request is on file.", args)
          }
        />
      )}
    </section>
  );
}
