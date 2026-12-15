import { openDatabase } from "./db.mjs";
const [mode, id] = process.argv.slice(2);
const db = openDatabase();
try {
  if (mode === "list")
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
  } else throw Error("Use list, grant PLAYER_ID or revoke PLAYER_ID.");
} finally {
  db.close();
}
