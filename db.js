const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");

// DB_PATH lets two separate folders (e.g. an admin-only copy and a
// student-only copy) point at the exact same database file, so they stay
// in sync even though they're two different running apps. Defaults to
// this folder's own data/careerspark.db when not set.
const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(__dirname, "data", "careerspark.db");

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  is_main INTEGER NOT NULL DEFAULT 0,
  rank_title TEXT,
  permissions TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  service TEXT,
  note TEXT,
  used INTEGER NOT NULL DEFAULT 0,
  used_by INTEGER,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (used_by) REFERENCES participants(id)
);

CREATE TABLE IF NOT EXISTS participants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  school TEXT,
  service TEXT,
  code_id INTEGER,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (code_id) REFERENCES codes(id)
);

CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Direct messages: a participant <-> a specific admin
CREATE TABLE IF NOT EXISTS direct_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  participant_id INTEGER NOT NULL,
  admin_id INTEGER NOT NULL,
  sender TEXT NOT NULL CHECK (sender IN ('admin','participant')),
  body TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  read_by_admin INTEGER NOT NULL DEFAULT 0,
  read_by_participant INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (participant_id) REFERENCES participants(id),
  FOREIGN KEY (admin_id) REFERENCES admins(id)
);

-- Group chats: one per service, one general, one admin-only, plus custom admin-created ones
CREATE TABLE IF NOT EXISTS group_chats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK (type IN ('service','general','admin','custom_admin','custom_students')),
  service TEXT,
  name TEXT NOT NULL,
  created_by INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS group_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_id INTEGER NOT NULL,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('admin','participant')),
  sender_id INTEGER NOT NULL,
  sender_name TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (chat_id) REFERENCES group_chats(id)
);

CREATE TABLE IF NOT EXISTS materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  service TEXT,
  file_path TEXT NOT NULL,
  original_name TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS progress_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  participant_id INTEGER NOT NULL,
  note TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (participant_id) REFERENCES participants(id)
);

-- Login history for both admins and participants
CREATE TABLE IF NOT EXISTS login_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_type TEXT NOT NULL CHECK (user_type IN ('admin','participant')),
  user_id INTEGER NOT NULL,
  user_name TEXT NOT NULL,
  logged_in_at TEXT DEFAULT (datetime('now'))
);

-- Events: sessions (1-on-1) and seminars (group)
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK (type IN ('session','seminar')),
  title TEXT NOT NULL,
  participant_id INTEGER,
  event_time TEXT NOT NULL,
  notes TEXT,
  location TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (participant_id) REFERENCES participants(id)
);

-- Participants removed from a seminar (seminars are open to all by default)
CREATE TABLE IF NOT EXISTS event_removed_participants (
  event_id INTEGER NOT NULL,
  participant_id INTEGER NOT NULL,
  PRIMARY KEY (event_id, participant_id)
);

-- Assessment summaries, modeled on The Success Journey's career report
CREATE TABLE IF NOT EXISTS assessment_summaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  participant_id INTEGER NOT NULL UNIQUE,
  personality TEXT,
  interest TEXT,
  motivator TEXT,
  learning_style TEXT,
  skills_summary TEXT,
  clusters TEXT,
  favorite_path TEXT,
  notes TEXT,
  report_file TEXT,
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (participant_id) REFERENCES participants(id)
);

-- Worksheet submissions from participants
CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  participant_id INTEGER NOT NULL,
  file_path TEXT NOT NULL,
  original_name TEXT,
  submitted_at TEXT DEFAULT (datetime('now')),
  feedback TEXT,
  feedback_at TEXT,
  FOREIGN KEY (participant_id) REFERENCES participants(id)
);
`);

// ---- Lightweight migrations for columns added after the initial release ----
function ensureColumn(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
  if (!cols.includes(column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}
ensureColumn("materials", "type", "TEXT DEFAULT 'resource'");
ensureColumn("submissions", "material_id", "INTEGER");
ensureColumn("participants", "last_seen_resources_at", "TEXT");
ensureColumn("participants", "last_seen_announcements_at", "TEXT");
ensureColumn("announcements", "publish_at", "TEXT");

// group_chats originally only allowed type IN ('service','general','admin').
// Custom admin-created groups need two more types, which SQLite CHECK
// constraints can't be altered in place — rebuild the table if needed.
(function migrateGroupChatsTypes() {
  const row = db
    .prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='group_chats'")
    .get();
  if (row && row.sql && !row.sql.includes("custom_admin")) {
    db.exec(`
      ALTER TABLE group_chats RENAME TO group_chats_old;
      CREATE TABLE group_chats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL CHECK (type IN ('service','general','admin','custom_admin','custom_students')),
        service TEXT,
        name TEXT NOT NULL,
        created_by INTEGER,
        created_at TEXT DEFAULT (datetime('now'))
      );
      INSERT INTO group_chats (id, type, service, name) SELECT id, type, service, name FROM group_chats_old;
      DROP TABLE group_chats_old;
    `);
  }
})();
ensureColumn("group_chats", "created_by", "INTEGER");
ensureColumn("group_chats", "created_at", "TEXT DEFAULT (datetime('now'))");

// All permission sections a non-main admin can be granted or restricted from.
const ALL_SECTIONS = [
  "students",
  "assessments",
  "events",
  "resources",
  "announcements",
  "codes",
  "messages",
  "submissions",
];

function seedAdmin() {
  const count = db.prepare("SELECT COUNT(*) AS c FROM admins").get().c;
  if (count > 0) return;

  const name = process.env.ADMIN_NAME || "Admin";
  const email = (process.env.ADMIN_EMAIL || "admin@careerspark.com").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "changeme123";
  const hash = bcrypt.hashSync(password, 10);

  db.prepare(
    `INSERT INTO admins (name, email, password_hash, is_main, rank_title, permissions)
     VALUES (?, ?, ?, 1, 'Main Administrator', ?)`
  ).run(name, email, hash, ALL_SECTIONS.join(","));

  console.log("─────────────────────────────────────────────");
  console.log(" First admin account created:");
  console.log("   Email:    " + email);
  console.log("   Password: " + password);
  console.log(" (This came from your .env file. Change it there any time.)");
  console.log("─────────────────────────────────────────────");
}

function seedGroupChats(services) {
  const insert = db.prepare(
    "INSERT INTO group_chats (type, service, name) VALUES (?, ?, ?)"
  );
  const exists = (type, service) =>
    db
      .prepare("SELECT 1 FROM group_chats WHERE type = ? AND service IS ?")
      .get(type, service || null);

  if (!exists("general", null)) insert.run("general", null, "General");
  if (!exists("admin", null)) insert.run("admin", null, "Admin Team");

  services.forEach((s) => {
    if (!exists("service", s)) insert.run("service", s, s);
  });
}

// Optional, for local testing only: if STUDENT_EMAIL/STUDENT_PASSWORD are
// set in .env, seed a ready-to-use student account (bypassing the normal
// invitation-code sign-up) so you can log into the student side directly
// without generating a code first. Leave these blank in production.
function seedTestStudent() {
  const email = (process.env.STUDENT_EMAIL || "").trim().toLowerCase();
  const password = process.env.STUDENT_PASSWORD || "";
  if (!email || !password) return;

  const existing = db.prepare("SELECT id FROM participants WHERE email = ?").get(email);
  if (existing) return;

  const name = process.env.STUDENT_NAME || "Test Student";
  const school = process.env.STUDENT_SCHOOL || "Test School";
  const service = process.env.STUDENT_SERVICE || require("./config").SERVICES[0];
  const hash = bcrypt.hashSync(password, 10);

  db.prepare(
    `INSERT INTO participants (name, email, password_hash, school, service, active)
     VALUES (?, ?, ?, ?, ?, 1)`
  ).run(name, email, hash, school, service);

  console.log("─────────────────────────────────────────────");
  console.log(" Test student account created:");
  console.log("   Email:    " + email);
  console.log("   Password: " + password);
  console.log(" (From STUDENT_EMAIL / STUDENT_PASSWORD in your .env.)");
  console.log("─────────────────────────────────────────────");
}

seedAdmin();
seedTestStudent();
seedGroupChats(require("./config").SERVICES);

module.exports = db;
module.exports.ALL_SECTIONS = ALL_SECTIONS;
