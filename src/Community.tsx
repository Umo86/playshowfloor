import React, { useEffect, useState } from "react";
import { type Recruit, gamePlayer, request } from "./players";
import { avatar } from "./models";
import { candidate, type Game } from "./engine/game";
import { edit } from "./store";
import { Portrait } from "./Portrait";
import { departments } from "./data/config";
// Use the submitted job title for pay. The nomination id only identifies the hire.
function roleFor(person: Recruit) {
  const title = person.title.toLowerCase();
  if (person.department === 0 && /sponsor|partnership/.test(title)) return 2;
  if (person.department === 1 && /producer|content/.test(title)) return 2;
  if (person.department === 2) {
    if (/safety|hse/.test(title)) return 3;
    if (/floor|stage|site/.test(title)) return 2;
  }
  return /manager|lead|head|director/.test(title) ? 1 : 0;
}
export function Community({
  g,
  onHire,
}: {
  g: Game;
  onHire?: (s: Game["team"][number]) => void;
}) {
  const [roster, show] = useState<Recruit[]>([]);
  const [note, message] = useState("Loading community characters…");
  const [signed, login] = useState(false);
  useEffect(() => {
    let active = true;
    gamePlayer
      .then(async (player) => {
        if (!active) return;
        login(!!player);
        if (!player) {
          message("Sign in to hire community characters.");
          return;
        }
        const list = await request<Recruit[]>("roster");
        if (active) {
          show(list);
          message(list.length ? "" : "New recruits appear here after review.");
        }
      })
      .catch(() => {
        if (active) message("Sign in again to view community characters.");
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <details className="community">
      <summary>Community characters · {roster.length}</summary>
      {note && <p>{note}</p>}
      {roster.map((person) => {
        const id = 1000000 + person.id;
        if (g.dismissed.includes(id)) return null;
        const hired = g.team.some((s) => s.id === id);
        const recruit = {
          ...candidate(id, person.department, 60, roleFor(person)),
          look: avatar(person.avatar),
          face: person.hasFace ? "/api/characters/" + person.id + "/face" : "",
          customName: person.name,
          communityTitle: person.title,
          bio: person.skills.join(" · "),
          wait: g.phase === "setup" ? 0 : 3,
        };
        return (
          <div className="recruit" key={id}>
            <Portrait id={id} look={recruit.look} photo={recruit.face} />
            <div>
              <b>{person.name}</b>
              <small>
                {person.title} · {departments[person.department]}
              </small>
              <small>{recruit.bio}</small>
            </div>
            <button
              disabled={hired}
              onClick={() => {
                edit({ team: [...g.team, recruit] });
                onHire?.(recruit);
              }}
            >
              {hired
                ? "Hired"
                : "Hire · £" + recruit.pay.toLocaleString("en-GB") + "/yr"}
            </button>
          </div>
        );
      })}
      <a className="playerLink" href={signed ? "/#submit" : "/#login"}>
        {signed ? "Submit a character" : "Sign in or register"} →
      </a>
    </details>
  );
}
