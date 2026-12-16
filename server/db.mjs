import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

export function openDatabase(dir = process.env.SHOWFLOOR_DATA || ".showfloor") {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(resolve(dir, "players.sqlite"));
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 3000;
    PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE, password TEXT NOT NULL,
      reviewer INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, owner INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS by_expiry ON sessions(expires);
    CREATE TABLE IF NOT EXISTS characters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      subject TEXT NOT NULL CHECK(subject IN ('self','colleague')),
      name TEXT NOT NULL, title TEXT NOT NULL, department INTEGER NOT NULL,
      skills TEXT NOT NULL, avatar INTEGER NOT NULL, photo BLOB,
      consent INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending'
        CHECK(status IN ('pending','approved','declined')),
      reviewed_by INTEGER REFERENCES players(id) ON DELETE SET NULL, reviewed INTEGER
    );
    CREATE TABLE IF NOT EXISTS character_faces (
      character INTEGER PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
      image BLOB NOT NULL
    );
    CREATE INDEX IF NOT EXISTS by_owner ON characters(owner);
    CREATE INDEX IF NOT EXISTS by_review ON characters(status);
    CREATE TABLE IF NOT EXISTS academy_requests (
      owner INTEGER PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
      organisation TEXT NOT NULL, seats INTEGER NOT NULL CHECK(seats IN (0,10,50,100)),
      created INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS academy_licences (
      owner INTEGER PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
      organisation TEXT NOT NULL, seats INTEGER NOT NULL CHECK(seats BETWEEN 10 AND 1000),
      expires INTEGER NOT NULL, invitation TEXT UNIQUE, invite_expires INTEGER
    );
    CREATE TABLE IF NOT EXISTS academy_seats (
      player INTEGER PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
      owner INTEGER NOT NULL REFERENCES academy_licences(owner) ON DELETE CASCADE,
      report TEXT
    );
    CREATE INDEX IF NOT EXISTS academy_roster ON academy_seats(owner);
    CREATE TABLE IF NOT EXISTS academy_invoices (
      reference TEXT PRIMARY KEY COLLATE NOCASE,
      owner INTEGER REFERENCES players(id) ON DELETE SET NULL,
      seats INTEGER NOT NULL, activated INTEGER NOT NULL, expires INTEGER NOT NULL
    );
  `);
  return db;
}
