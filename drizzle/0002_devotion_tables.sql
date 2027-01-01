DROP TABLE entry_details;
--> statement-breakpoint
DROP TABLE entries;
--> statement-breakpoint
CREATE TABLE day_records (
  date TEXT PRIMARY KEY,
  morning_done INTEGER NOT NULL DEFAULT 0,
  morning_at TEXT NOT NULL DEFAULT '',
  morning_note TEXT NOT NULL DEFAULT '',
  reading_done INTEGER NOT NULL DEFAULT 0,
  reading_at TEXT NOT NULL DEFAULT '',
  reading_ref TEXT NOT NULL DEFAULT '',
  soap_s TEXT NOT NULL DEFAULT '',
  soap_o TEXT NOT NULL DEFAULT '',
  soap_a TEXT NOT NULL DEFAULT '',
  soap_p TEXT NOT NULL DEFAULT '',
  journal TEXT NOT NULL DEFAULT '',
  mood TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '',
  midday_done INTEGER NOT NULL DEFAULT 0,
  midday_at TEXT NOT NULL DEFAULT '',
  midday_note TEXT NOT NULL DEFAULT '',
  evening_done INTEGER NOT NULL DEFAULT 0,
  evening_at TEXT NOT NULL DEFAULT '',
  evening_note TEXT NOT NULL DEFAULT '',
  gratitude TEXT NOT NULL DEFAULT '',
  gratitude_category TEXT NOT NULL DEFAULT '',
  gratitude_shared INTEGER NOT NULL DEFAULT 0,
  gratitude_visibility TEXT NOT NULL DEFAULT 'private',
  extras TEXT NOT NULL DEFAULT '{}',
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE prayer_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '自己',
  note TEXT NOT NULL DEFAULT '',
  visibility TEXT NOT NULL DEFAULT 'private',
  status TEXT NOT NULL DEFAULT 'active',
  created_date TEXT NOT NULL DEFAULT '',
  answered_date TEXT NOT NULL DEFAULT '',
  testimony TEXT NOT NULL DEFAULT '',
  last_prayed_date TEXT NOT NULL DEFAULT '',
  pray_count INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE memorize_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref TEXT NOT NULL,
  text TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 0,
  due_date TEXT NOT NULL DEFAULT '',
  created_date TEXT NOT NULL DEFAULT ''
);
--> statement-breakpoint
CREATE TABLE notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL DEFAULT 'worship',
  date TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  ref TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  application TEXT NOT NULL DEFAULT '',
  prayer TEXT NOT NULL DEFAULT ''
);
--> statement-breakpoint
CREATE TABLE settings (
  id INTEGER PRIMARY KEY,
  json TEXT NOT NULL DEFAULT '{}'
);
