// Conexión a SQLite usando el módulo integrado de Node (node:sqlite), sin instalar nada extra.
// En la semana 3 cambiaremos esto por PostgreSQL en Docker: solo cambian los repositorios.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { config } from '../config.js';

if (config.dbFile !== ':memory:') {
  mkdirSync(dirname(config.dbFile), { recursive: true });
}

export const db = new DatabaseSync(config.dbFile);

db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tours (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    title          TEXT    NOT NULL,
    description    TEXT    NOT NULL DEFAULT '',
    location       TEXT    NOT NULL,
    price          REAL    NOT NULL CHECK (price > 0),
    duration_hours REAL    NOT NULL CHECK (duration_hours > 0),
    capacity       INTEGER NOT NULL CHECK (capacity > 0),
    image_url      TEXT,
    created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    tour_id     INTEGER NOT NULL REFERENCES tours(id) ON DELETE RESTRICT,
    tour_date   TEXT    NOT NULL,
    people      INTEGER NOT NULL CHECK (people > 0),
    total_price REAL    NOT NULL,
    status      TEXT    NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_bookings_tour_date ON bookings (tour_id, tour_date);
  CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id);
`);
