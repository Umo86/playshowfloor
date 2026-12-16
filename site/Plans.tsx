import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  FastForward,
  Ticket,
  Users,
  LayoutGrid,
} from "../src/Icons";
import { request, type Player } from "../src/players";
import { money } from "../src/sunset/simulation";
type School = { active: boolean; organisation: string | null };

type Product = "pro" | "photo";
type Access = {
  photo: boolean;
  pro: boolean;
  checkout: boolean;
  proPence: number;
};
const play = "/play/";
const message = (e: unknown) =>
  e instanceof Error ? e.message : "Please try again.";

function usePass(player: Player | null, payment = false) {
  const [access, setAccess] = useState<Access | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [issue, fail] = useState("");
  const [attempt, update] = useState(0);
  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    async function refresh(retries = 0) {
      try {
        const data = await request<Access>("access");
        if (!active) return;
        setAccess(data);
        fail("");
        if (retries > 0 && !(data.pro && data.photo))
          timer = window.setTimeout(() => void refresh(retries - 1), 2500);
      } catch (e) {
        if (active) fail(message(e));
      }
    }
    void refresh(payment ? 4 : 0);
    if (player)
      request<School>("academy/access")
        .then((a) => {
          if (active) setSchool(a);
        })
        .catch(() => {
          /* The Academy page has a dedicated retry action. */
        });
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [player?.id, attempt, payment]);
  return { access, school, issue, retry: () => update((v) => v + 1) };
}

export function PassSummary({
  player,
  page,
}: {
  player: Player;
  page: string;
}) {
  const { access, school, issue, retry } = usePass(
    player,
    page === "account/paid",
  );
  let pending: string | null = null;
  try {
    pending = sessionStorage.getItem("order-product-" + player.id);
  } catch {}
  const confirmed =
    access && (pending === "pro" || pending === "photo") && access[pending];
  return (
    <div className="myPass">
      <div className="kicker">My passes</div>
      {page === "account/paid" && confirmed && (
        <p role="status">
          Payment confirmed. {pending === "pro" ? "Pro" : "Studio"} is ready to
          use.
        </p>
      )}
      {page === "account/paid" && !confirmed && (
        <p role="status">
          Checking your payment. Your pass will update once we receive
          confirmation.{" "}
          <button className="textLink" onClick={retry}>
            Check again
          </button>
        </p>
      )}
      {page === "account/cancelled" && (
        <p role="status">
          Checkout cancelled. You can return to your upgrade at any time.
        </p>
      )}
      {issue && (
        <p role="alert">
          {issue} <button onClick={retry}>Retry</button>
        </p>
      )}
      {access && (
        <div className="passLinks">
          <a href={access.pro || school?.active ? "/play/?careers" : "#pro"}>
            <b>Pro</b>
            {access.pro
              ? "Lifetime access · My careers"
              : school?.active
                ? "Academy access · My careers"
                : "See what’s included"}{" "}
            →
          </a>
          <a href={access.photo ? play : "#studio"}>
            <b>Studio</b>
            {access.photo ? "Unlocked · Open game" : "Photo styling · £6.99"} →
          </a>
          <a href="#academy">
            <b>Academy</b>
            {school?.active ? school.organisation : "Team licences"} →
          </a>
        </div>
      )}
      <small>
        Use this account to restore purchases. Careers stay in this browser.
      </small>
    </div>
  );
}

export function Plans({
  player,
  focus = "",
}: {
  player: Player | null;
  focus?: string;
}) {
  const { access, school, issue, retry } = usePass(player);
  const [busy, buyNow] = useState<Product | null>(null);
  const [error, fail] = useState("");
  const proPrice = money((access?.proPence || 1499) / 100);
  async function buy(product: Product) {
    if (busy) return;
    buyNow(product);
    fail("");
    try {
      const { url } = await request<{ url: string }>("checkout", { product });
      try {
        sessionStorage.setItem("order-product-" + player?.id, product);
      } catch {
        /* access always comes from the server */
      }
      location.assign(url);
    } catch (e) {
      fail(message(e));
      buyNow(null);
    }
  }
  function action(product: Product) {
    const pro = product === "pro",
      title = pro ? "Pro" : "Studio",
      price = pro ? proPrice : "£6.99";
    if (access?.[product])
      return (
        <a className="button" href={pro ? "/play/?careers" : play}>
          {title} unlocked <ArrowRight />
        </a>
      );
    if (pro && school?.active)
      return (
        <a className="button" href="/play/?careers">
          Play with Academy <ArrowRight />
        </a>
      );
    if (!access)
      return (
        <span>{issue ? "Pass check unavailable" : "Checking access…"}</span>
      );
    if (!access.checkout || (pro && !access.proPence))
      return <span className="closedPass">Checkout unavailable</span>;
    if (!player)
      return (
        <a className="button" href={pro ? "#login/pro" : "#login/studio"}>
          Sign in for {title} <ArrowRight />
        </a>
      );
    return (
      <button className="button" disabled={!!busy} onClick={() => buy(product)}>
        {busy === product
          ? "Opening checkout…"
          : "Buy " + title + " · " + price}
      </button>
    );
  }
  const Label = focus === "home" ? "h2" : "h1";
  return (
    <section className="passShop" aria-label="Show Floor passes">
      <div className="kicker">Show Floor / Passes</div>
      <Label>
        {focus === "studio"
          ? "Step into the game."
          : focus === "pro"
            ? "Run a bigger show."
            : "Choose your pass."}
      </Label>
      <p>
        Run an exhibition for free. Add Pro for more control or Studio for a
        personalised portrait. Each upgrade is sold separately.
      </p>
      {issue && (
        <p role="alert">
          {issue} <button onClick={retry}>Retry</button>
        </p>
      )}
      <div className={"passGrid focus-" + focus}>
        <article className="passFree">
          <div className="passTop">
            Player <Ticket />
          </div>
          <h3>Free</h3>
          <div className="passPrice">
            £0 <small>Forever</small>
          </div>
          <ul>
            <li>£500,000 starting budget</li>
            <li>Design a CEO and hire your team</li>
            <li>Build a floor plan and manage the show</li>
            <li>Earn a CEO performance certificate</li>
          </ul>
          <div className="tear">
            <a href={play} className="button">
              Play free <ArrowRight />
            </a>
          </div>
        </article>
        <article className="passPro">
          <div className="passTop">
            Upgrade <FastForward />
          </div>
          <h3>Pro</h3>
          <div className="passPrice">
            {proPrice} <small>Once · lifetime access</small>
          </div>
          <ul>
            <li>£750,000 for new careers</li>
            <li>Fast-forward and save three careers on this device</li>
            <li>International venues, office themes and custom workers</li>
            <li>Extra sponsorship deals and detailed reports</li>
          </ul>
          <div className="tear">{action("pro")}</div>
        </article>
        <article className="passStudio">
          <div className="passTop">
            Portrait <LayoutGrid />
          </div>
          <h3>Studio</h3>
          <div className="passPrice">
            £6.99 <small>One-time purchase</small>
          </div>
          <ul>
            <li>Upload your own upper-body photo</li>
            <li>Preview a sunset colour filter with ink outlines</li>
            <li>Use the result as your CEO portrait</li>
            <li>Works with Free and Pro</li>
          </ul>
          <div className="tear">{action("photo")}</div>
        </article>
        <article className="passAcademy">
          <div className="passTop">
            Teams <Users />
          </div>
          <h3>Academy</h3>
          <div className="passPrice">
            £499 <small>10 seats / year</small>
          </div>
          <ul>
            <li>Train a team on the same simulation</li>
            <li>Pro access for active members</li>
            <li>Invite learners and manage seats</li>
            <li>Discuss results they choose to share</li>
          </ul>
          <div className="tear">
            <a className="button" href="#academy">
              {school?.active ? "My Academy" : "Team licences"} <ArrowRight />
            </a>
          </div>
        </article>
      </div>
      {error && <p role="alert">{error}</p>}
      <small>
        {access && !access.checkout
          ? "Online checkout is currently closed. Free play and Academy enquiries are available."
          : "Purchases are linked to your player account. Careers are saved on this device."}
      </small>
    </section>
  );
}

export function CertificatePitch() {
  return (
    <section className="certPitch">
      <div>
        <div className="kicker">Included with every pass</div>
        <h2>What did your show earn?</h2>
        <p>
          Close an exhibition to earn your CEO performance certificate. Download
          it or share your results on LinkedIn and challenge a colleague to beat
          your score.
        </p>
        <a className="textLink" href="/play/">
          Start a show →
        </a>
      </div>
      <div className="sampleCert" aria-label="Example certificate">
        <div className="certBrand">
          <span>Show Floor</span>
          <span>Sample</span>
        </div>
        <strong>CEO performance</strong>
        <span>Wave Expo · Spring 2027</span>
        <div className="certScores">
          <b>
            £64,820<small>Profit</small>
          </b>
          <b>
            84%<small>Team</small>
          </b>
          <b>
            81%<small>Exhibitors</small>
          </b>
        </div>
      </div>
    </section>
  );
}
