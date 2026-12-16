import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Expo } from "../src/Expo";
import { Wordmark } from "../src/Wordmark";
import { FaceCrop } from "../src/FaceEditor";
import { Portrait } from "../src/Portrait";
import { ArrowRight, Users, Ticket, Building2, LayoutGrid } from "../src/Icons";
import { Portrait as PersonPhoto } from "../src/sunset/Portrait";
import {
  departments as teamNames,
  people,
  character,
  money,
} from "../src/sunset/simulation";
const departments = ["Sales", "Marketing", "Operations", "Content"];
const slot = (d: number, i: number) => character([0, 2, 1, 3][d] * 6 + i);
import { request, type Player, type Nomination } from "../src/players";
import "./club.css";
import "./sunset.css";

const play = "/play/";
const route = () => location.hash.slice(1) || "home";
const go = (page: string) => (location.hash = page);
const message = (e: unknown) =>
  e instanceof Error ? e.message : "Try again in a moment.";
function Stamp() {
  return (
    <span className="stamp">
      <i />
      <i />
      <i />
    </span>
  );
}
function Home() {
  const [d, change] = useState(0),
    [selected, pick] = useState(0);
  const candidate = people[selected];
  return (
    <>
      <section className="sunHero">
        <div>
          <small>THE EVENT MANAGEMENT GAME</small>
          <h1>
            SHOW
            <br />
            FLOOR
          </h1>
          <p>
            Pick your team and try an eight-decision show. Can you turn a
            £50,000 profit before the doors close?
          </p>
          <div className="actions">
            <a className="button" href={play}>
              Play free <ArrowRight />
            </a>
            <a
              href="#cast"
              onClick={(e) => {
                e.preventDefault();
                document
                  .getElementById("cast")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              Meet the team ↓
            </a>
          </div>
        </div>
      </section>
      <section id="cast">
        <div className="kicker">24 candidates / 12 seats</div>
        <h2>Who’s at your table?</h2>
        <p>
          Choose up to three people from each department. Select a portrait to
          compare the offer.
        </p>
        <div className="departmentTabs">
          {teamNames.map((name, i) => (
            <button
              key={name}
              aria-pressed={i === d}
              onClick={() => {
                change(i);
                pick(6 * i);
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="castSplit">
          <div className="castGrid">
            {people.slice(6 * d, 6 * d + 6).map((m, i) => (
              <button
                key={m.id}
                onClick={() => pick(d * 6 + i)}
                aria-pressed={selected === d * 6 + i}
              >
                <PersonPhoto person={character(d * 6 + i)} />
                <b>{m.name}</b>
              </button>
            ))}
          </div>
          <div className="castBio">
            <small>
              {candidate.role} / {money(candidate.annualGBP)} per year
            </small>
            <h3>{candidate.name}</h3>
            <p>{candidate.tradeOff}.</p>
            {Object.entries(candidate.attributes).map(([name, value]) => (
              <label key={name}>
                {name}
                <progress max="40" value={value} />
                <b>{value}</b>
              </label>
            ))}
            <a className="button" href={play}>
              Build your team →
            </a>
          </div>
        </div>
      </section>
      <section className="boardAd">
        <div>
          <div className="kicker">From the boardroom to the show floor</div>
          <h2>18 minutes to open.</h2>
          <p>
            Your sponsor just walked away from £42,000. Julie has a rival on
            speed dial. Will you risk upsetting your best exhibitor?
          </p>
          <a className="button" href={play}>
            Make the call →
          </a>
        </div>
      </section>
      <section className="join3">
        <div>
          <h2>Be in the game</h2>
          <p>
            Nominate yourself or a colleague for a place on the team. Every
            submission is reviewed.
          </p>
          <a className="button" href="#submit">
            Submit a character <ArrowRight />
          </a>
        </div>
        <div>
          <h3>Make it yours</h3>
          <p>
            Design your character free. Optional photo styling costs £6.99
            separately from Pro. Pro adds faster time, extra funding and
            sponsorship deals.
          </p>
          <a href="#register">Create an account →</a>
        </div>
      </section>
    </>
  );
}
function Purchases() {
  const [access, set] = useState({
      photo: false,
      pro: false,
      checkout: false,
      proPence: 0,
    }),
    [msg, say] = useState("");
  useEffect(() => {
    request<typeof access>("access")
      .then(set)
      .catch((e) => say(e.message));
  }, []);
  async function buy(product: string) {
    try {
      let { url } = await request<{ url: string }>("checkout", { product });
      location.assign(url);
    } catch (e) {
      say(message(e));
    }
  }
  return (
    <div className="purchases">
      <h3>Game access</h3>
      <p>
        {access.photo
          ? "Photo styling unlocked"
          : "Style an upper-body photo · £6.99 once"}
      </p>
      {access.checkout && !access.photo && (
        <button className="button" onClick={() => buy("photo")}>
          Buy photo styling · £6.99
        </button>
      )}
      <p>
        {access.pro
          ? "Pro unlocked"
          : "Pro · more funding, fast-forward and sponsorships"}
      </p>
      {!!access.proPence && !access.pro && (
        <button className="button" onClick={() => buy("pro")}>
          Get Pro · {money(access.proPence / 100)}
        </button>
      )}
      {!access.checkout && (
        <p>Checkout is unavailable. Manual character design is free.</p>
      )}
      <small>
        Sign in with the purchasing account to restore access. If you just
        checked out, refresh once payment clears.
      </small>
      {msg && <p role="alert">{msg}</p>}
    </div>
  );
}
function Auth({
  register,
  finish,
  next,
}: {
  register: boolean;
  finish: (p: Player) => void;
  next: string;
}) {
  const [error, say] = useState(""),
    [busy, wait] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    wait(true);
    say("");
    try {
      const body = Object.fromEntries(new FormData(e.currentTarget));
      const { player } = await request<{ player: Player }>(
        register ? "register" : "login",
        body,
      );
      finish(player);
      go(next);
    } catch (e) {
      say(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <section className="splitPage">
      <div className="formLead">
        <div className="kicker">
          <Ticket size={19} />
          Player access
        </div>
        <h1>{register ? "Get your pass." : "Welcome back."}</h1>
        <p>
          {next === "submit"
            ? register
              ? "Register to nominate yourself or a colleague for the game."
              : "Sign in to put yourself or a colleague forward for the game."
            : "Manage your nominations and hire community characters in your shows."}
        </p>
        <p className="fine">
          Your game saves stay in this browser, separate for each player and
          guest.
        </p>
        <a className="textLink" href={play}>
          Play as a guest →
        </a>
      </div>
      <form onSubmit={submit} className="paper">
        <h2>{register ? "Create your account" : "Sign in"}</h2>
        {register && (
          <label>
            Display name
            <input
              name="name"
              required
              autoComplete="nickname"
              maxLength={48}
            />
          </label>
        )}
        <label>
          Email address
          <input
            name="email"
            required
            autoComplete="email"
            type="email"
            maxLength={254}
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            required
            minLength={12}
            maxLength={128}
          />
          <small>12 to 128 characters</small>
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="button" disabled={busy}>
          {busy ? "One moment…" : register ? "Register" : "Sign in"}{" "}
          <ArrowRight />
        </button>
        <p className="fine">
          {register ? "Already a player?" : "New to Show Floor?"}{" "}
          <a className="textLink" href={register ? "#login" : "#register"}>
            {register ? "Sign in" : "Register"}
          </a>
        </p>
      </form>
    </section>
  );
}
function Submit({
  player,
  submitted,
}: {
  player: Player;
  submitted: () => void;
}) {
  const [who, choose] = useState<"self" | "colleague">("self");
  const [name, setName] = useState(player.name),
    [title, setTitle] = useState("");
  const [portrait, pick] = useState(1),
    [department, assign] = useState(0);
  const [shareFace, share] = useState(false),
    [crop, setCrop] = useState("");
  const [photo, preview] = useState(""),
    [error, say] = useState(""),
    [busy, wait] = useState(false);
  const [consent, agree] = useState(false),
    [skills, describe] = useState("");
  const list = skills
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  const upload = useRef<FileReader | null>(null);
  useEffect(() => () => upload.current?.abort(), []);
  function addPhoto(file?: File) {
    upload.current?.abort();
    preview("");
    share(false);
    setCrop("");
    say("");
    agree(false);
    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      say("Use a JPG, PNG or WebP file up to 5 MB.");
      return;
    }
    const reader = (upload.current = new FileReader());
    reader.onerror = () =>
      say("Couldn’t read the photo. Please choose another one.");
    reader.onload = () => preview(String(reader.result));
    reader.readAsDataURL(file);
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!list.length || list.length > 6 || list.some((v) => v.length > 42))
      return say("Enter one to six skills, up to 42 characters each.");
    if (!photo) return say("Please choose a photo and wait for the preview.");
    wait(true);
    say("");
    try {
      await request("characters", {
        name,
        title,
        department,
        skills: list,
        avatar: portrait,
        subject: who,
        permission: consent,
        photo: shareFace ? crop : photo,
        shareFace,
      });
      submitted();
    } catch (e) {
      say(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <section className="splitPage submitPage">
      <div className="formLead">
        <div className="kicker">
          <Users size={18} />
          Open casting
        </div>
        <h1>Be in the game.</h1>
        <p>
          Nominate yourself or a colleague. Choose how they’ll look on the
          hiring list. The show team reviews every entry.
        </p>
        <div className="candidate">
          <PersonPhoto
            person={{
              ...slot(department, portrait),
              face: shareFace ? crop : "",
            }}
          />
          <div>
            <small>{departments[department]}</small>
            <h2>{name || "Character name"}</h2>
            <p>{title || "Job title"}</p>
            <small>{list.slice(0, 6).join(" · ") || "Skills"}</small>
          </div>
        </div>
      </div>
      <form className="paper" onSubmit={submit}>
        <fieldset>
          <legend>Who are you submitting?</legend>
          <div className="switch">
            {(["self", "colleague"] as const).map((t) => (
              <button
                type="button"
                key={t}
                aria-pressed={t === who}
                onClick={() => {
                  if (t === who) return;
                  choose(t);
                  setName(t === "self" ? player.name : "");
                  setTitle("");
                  describe("");
                  addPhoto();
                }}
              >
                {t === "self" ? "Myself" : "A colleague"}
              </button>
            ))}
          </div>
        </fieldset>
        <label>
          Character name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={60}
            placeholder="Name shown in the game"
          />
        </label>
        <div className="pair">
          <label>
            Job title
            <input
              value={title}
              required
              maxLength={72}
              placeholder="Floor manager"
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            Department
            <select
              value={department}
              onChange={(e) => assign(+e.target.value)}
            >
              {departments.map((d, i) => (
                <option key={i} value={i}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Skills
          <input
            value={skills}
            required
            maxLength={262}
            onChange={(e) => describe(e.target.value)}
            placeholder="Logistics, negotiation, scheduling"
          />
          <small>Separate up to six skills with commas.</small>
        </label>
        <fieldset>
          <legend>Character style</legend>
          <div className="faces">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                aria-pressed={portrait === i}
                aria-label={"Portrait " + (i + 1)}
                type="button"
                onClick={() => pick(i)}
              >
                <PersonPhoto person={slot(department, i)} />
              </button>
            ))}
          </div>
        </fieldset>
        <label className="photo">
          Photo for review
          <div>
            {photo && (
              <img
                src={photo}
                alt="Selected photo"
                onError={() => {
                  preview("");
                  say("Select a valid photo file.");
                }}
              />
            )}
            <input
              key={who}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              onChange={(e) => addPhoto(e.target.files?.[0])}
            />
          </div>
          <small>
            JPG, PNG or WebP up to 5 MB and 25 megapixels. Review photos are
            deleted after review. Only you and reviewers can see them.
          </small>
        </label>
        {photo && (
          <>
            <label className="consent">
              <input
                type="checkbox"
                checked={shareFace}
                onChange={(e) => {
                  share(e.target.checked);
                  setCrop("");
                  agree(false);
                }}
              />
              <span>
                {who === "self"
                  ? "Use my cropped face on the animated character"
                  : "I have permission to use my colleague’s cropped face on the animated character"}
                . If approved, signed-in players can see the crop until
                withdrawal.
              </span>
            </label>
            {shareFace && (
              <FaceCrop key={photo} source={photo} onChange={setCrop} />
            )}
          </>
        )}
        <label className="consent">
          <input
            type="checkbox"
            required
            checked={consent}
            onChange={(e) => agree(e.target.checked)}
          />
          <span>
            {who === "self"
              ? "I consent to sharing my"
              : "I have my colleague’s permission to share their"}{" "}
            photo for review and publish {who === "self" ? "my" : "their"} name,
            job title, department, skills and portrait in Show Floor. I have
            permission to use the photo.{" "}
            {shareFace && "This includes the in-game face crop."}
          </span>
        </label>
        <small>
          Withdrawing removes the listing. Characters already hired can remain
          in players’ local saves.
        </small>
        {error && <p role="alert">{error}</p>}
        <button
          className="button"
          disabled={busy || !photo || !consent || (shareFace && !crop)}
        >
          {busy ? "Submitting…" : "Submit for review"} <ArrowRight />
        </button>
      </form>
    </section>
  );
}
function Dashboard({
  player,
  review,
  notice,
}: {
  player: Player;
  review: boolean;
  notice: string;
}) {
  const [items, show] = useState<Nomination[] | null>(null);
  const [error, say] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    request<Nomination[]>(review ? "review" : "characters")
      .then(show)
      .catch((e) => say(message(e)));
  }, [review]);
  async function action(row: Nomination, status?: string) {
    if (
      !status &&
      !confirm(
        "Withdraw this character and remove any stored review photo? Existing saves are unchanged.",
      )
    )
      return;
    wait(true);
    say("");
    try {
      if (status) await request("review/" + row.id, { status });
      else await request("characters/" + row.id, {}, "DELETE");
      show((all) => all?.filter((v) => v.id !== row.id) ?? []);
    } catch (e) {
      say(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <section className="dashboard">
      <div className="kicker">
        <Stamp />
        {review ? "Reviewer desk" : "Player pass"}
      </div>
      <h1>{review ? "Review queue" : player.name}</h1>
      <div className="actions">
        {!review && (
          <a className="button" href="#submit">
            Submit a character <ArrowRight />
          </a>
        )}
        <a className="textLink" href={play}>
          Play the game →
        </a>
        {player.reviewer === 1 && (
          <a className="textLink" href={review ? "#account" : "#review"}>
            {review ? "My submissions" : "Review submissions"}
          </a>
        )}
      </div>
      <>{!review && <Purchases />}</>
      <h2>{review ? "Pending characters" : "My submissions"}</h2>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {items === null && !error && <p>Loading…</p>}
      {items?.length === 0 && (
        <p>
          {review
            ? "No nominations from other players are waiting for review."
            : "No submissions yet. Nominate yourself or a colleague to join the game."}
        </p>
      )}
      {items?.map((r) => (
        <article key={r.id} className="nominee">
          {r.hasPhoto ? (
            <img
              src={"/api/characters/" + r.id + "/photo"}
              alt={"Review photo for " + r.name}
            />
          ) : (
            <PersonPhoto
              person={{
                ...slot(r.department, r.avatar),
                face: r.hasFace ? "/api/characters/" + r.id + "/face" : "",
              }}
            />
          )}
          <div>
            <small>
              {r.subject === "self" ? "Self" : "Colleague"} ·{" "}
              {departments[r.department]} ·{" "}
              {new Date(r.consent).toLocaleDateString("en-GB")}
            </small>
            <h3>{r.name}</h3>
            <b>{r.title}</b>
            <p>{r.skills.join(" · ")}</p>
            {r.hasFace && <small>In-game face sharing authorised</small>}
            {review && (
              <small>
                Permission confirmed by submitter. Review their details before
                making them available to players.
              </small>
            )}
          </div>
          <div className="actions">
            {review ? (
              <>
                <button
                  className="mini"
                  disabled={busy}
                  onClick={() => action(r, "approved")}
                >
                  Approve
                </button>
                <button disabled={busy} onClick={() => action(r, "declined")}>
                  Decline
                </button>
              </>
            ) : (
              <>
                <strong className={"status " + r.status}>{r.status}</strong>
                <button disabled={busy} onClick={() => action(r)}>
                  Withdraw
                </button>
              </>
            )}
          </div>
        </article>
      ))}
      {!review && (
        <p className="fine">
          Approved characters are available under a candidate’s Design character
          menu. Game progress is saved in this browser.
        </p>
      )}
    </section>
  );
}
function App() {
  const [page, view] = useState(route()),
    [player, identify] = useState<Player | null>(null),
    [ready, done] = useState(false);
  const [notice, say] = useState(""),
    [error, alert] = useState(""),
    [next, after] = useState(page === "submit" ? "submit" : "account");
  useEffect(() => {
    request<{ player: Player | null }>("session")
      .then((r) => identify(r.player))
      .catch((e) => alert(message(e)))
      .finally(() => done(true));
    function change() {
      const name = route();
      view(name);
      if (name !== "account") say("");
      if (!["login", "register"].includes(name))
        after(name === "submit" ? "submit" : "account");
      window.scrollTo(0, 0);
    }
    addEventListener("hashchange", change);
    return () => removeEventListener("hashchange", change);
  }, []);
  async function logout() {
    try {
      await request("logout", {});
      identify(null);
      say("");
      go("home");
    } catch (e) {
      alert(message(e));
    }
  }
  const home = page === "home";
  return (
    <div className="shell">
      <header>
        <a className="logo" href="#home">
          <Stamp />
          Show Floor
        </a>
        <nav>
          <a className="submitNav" href="#submit">
            Submit a character
          </a>
          {player ? (
            <>
              <a href="#account">My account</a>
              <button className="mini" onClick={logout}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <a href="#login">Sign in</a>
              <a className="mini" href="#register">
                Register
              </a>
            </>
          )}
        </nav>
      </header>
      {error && <p role="alert">{error}</p>}
      <main>
        {home ? (
          <Home />
        ) : !ready ? (
          <p>Opening your pass…</p>
        ) : !player ? (
          <Auth
            register={page === "register" || page === "submit"}
            key={page}
            finish={identify}
            next={next}
          />
        ) : page === "submit" ? (
          <Submit
            player={player}
            submitted={() => {
              say("Character submitted. You can track the review here.");
              go("account");
            }}
          />
        ) : (
          <Dashboard
            key={page}
            player={player}
            review={page === "review" && !!player.reviewer}
            notice={notice}
          />
        )}
      </main>
      <footer>
        <span>Show Floor · Exhibition Tycoon</span>
        <a href="#submit">Submit a character</a>
        <a href={play}>Play free ↗</a>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("website")!).render(<App />);
