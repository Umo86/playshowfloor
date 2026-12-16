import { openDatabase } from "./db.mjs";
import { activate, requests, stop } from "./academy.mjs";
const [mode, id, invoice, enterpriseSeats, ...extra] = process.argv.slice(2);
const db = openDatabase();
try {
  // Verify payment outside the game before processing annual Academy orders.
  if (mode === "academy-list") console.table(requests(db));
  else if (mode === "academy-activate" && !extra.length) {
    const licence = activate(
      db,
      Number(id),
      invoice,
      enterpriseSeats === undefined ? undefined : Number(enterpriseSeats),
    );
    console.log("Academy licence activated.", {
      ...licence,
      expires: new Date(licence.expires).toISOString(),
    });
  } else if (mode === "academy-stop" && invoice === undefined) {
    stop(db, Number(id));
    console.log("Academy access stopped for owner " + id);
  } else if (mode === "list")
    console.table(
      db
        .prepare("SELECT id,name,email,reviewer FROM players ORDER BY id")
        .all(),
    );
  else if (
    ["grant", "revoke"].includes(mode) &&
    Number.isSafeInteger(Number(id))
  ) {
    const result = db
      .prepare("UPDATE players SET reviewer=? WHERE id=?")
      .run(Number(mode === "grant"), Number(id));
    if (!result.changes) throw Error("No player with that ID.");
    console.log("Updated reviewer access for player " + id);
  } else
    throw Error(
      "Use list, grant PLAYER_ID, revoke PLAYER_ID, academy-list, academy-activate PLAYER_ID INVOICE_REFERENCE [ENTERPRISE_SEATS] or academy-stop PLAYER_ID.",
    );
} finally {
  db.close();
}
