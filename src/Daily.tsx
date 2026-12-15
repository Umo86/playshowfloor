import React from "react";
import { type Game, log } from "./engine/game";
import { update, panel } from "./store";
import { pace } from "./data/editions";
const tasks = [
  [
    "Proof the stand numbers",
    "Walk the plan with Operations.",
    "The loudest complaint is usually from the smallest stand number.",
  ],
  [
    "Check the campaign links",
    "Test the registration journey.",
    "One click should lead to a badge, ideally for this year.",
  ],
  [
    "Call the anchor exhibitor",
    "Check the Sales team’s promises.",
    "Find out what “near the entrance” meant on the phone.",
  ],
  [
    "Review the loading schedule",
    "Pair a floor manager with a sales executive.",
    "Two vans, one bay, no telepathy.",
  ],
  [
    "Test the badge printer",
    "Do a dry run with Marketing.",
    "Print the longest surname on the list.",
  ],
  [
    "Check the speaker list",
    "Follow up on missing biographies.",
    "“Details to follow” has had a remarkably long career.",
  ],
  [
    "Protect an hour for the team",
    "Take a proper break together.",
    "Lunch is a meal, even in events.",
  ],
];
export function Daily({ g }: { g: Game }) {
  const day = Math.floor(g.elapsed / pace.day),
    key = (52 - g.week) * 7 + day,
    task = tasks[day];
  const complete = g.brief === key;
  return (
    <>
      <small>
        WEEK {g.week} · DAY {day + 1} OF 7
      </small>
      <h2>{task[0]}</h2>
      <p>{task[2]}</p>
      <p>{task[1]}</p>
      {complete ? (
        <p>Done for today. Tomorrow brings a fresh brief.</p>
      ) : (
        <div className="row">
          <button onClick={() => finish(false)}>Team break · +3 energy</button>
          <button onClick={() => finish(true)}>
            Work on it · +3 focus, +2 recognition
          </button>
        </div>
      )}
      <p>Daily briefs are optional. Skipping them never incurs a penalty.</p>
    </>
  );
  function finish(work: boolean) {
    update((s) => {
      if (s.brief === key) return;
      s.brief = key;
      for (const a of s.team) {
        if (a.off || a.wait) continue;
        if (work) {
          a.needs[3] = Math.min(100, a.needs[3] + 3);
          a.needs[4] = Math.min(100, a.needs[4] + 2);
        } else a.energy = Math.min(100, a.energy + 3);
      }
      log(
        s,
        work
          ? task[0] + " · briefing complete."
          : "The team took a break together.",
      );
    });
    panel("");
  }
}
