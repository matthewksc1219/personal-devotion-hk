CREATE TABLE day_records_new (
  owner_key TEXT NOT NULL DEFAULT 'owner',
  date TEXT NOT NULL,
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
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (owner_key, date)
);
--> statement-breakpoint
INSERT INTO day_records_new (owner_key, date, morning_done, morning_at, morning_note, reading_done, reading_at, reading_ref, soap_s, soap_o, soap_a, soap_p, journal, mood, tags, midday_done, midday_at, midday_note, evening_done, evening_at, evening_note, gratitude, gratitude_category, gratitude_shared, gratitude_visibility, extras, updated_at)
SELECT 'owner', date, morning_done, morning_at, morning_note, reading_done, reading_at, reading_ref, soap_s, soap_o, soap_a, soap_p, journal, mood, tags, midday_done, midday_at, midday_note, evening_done, evening_at, evening_note, gratitude, gratitude_category, gratitude_shared, gratitude_visibility, extras, updated_at FROM day_records;
--> statement-breakpoint
DROP TABLE day_records;
--> statement-breakpoint
ALTER TABLE day_records_new RENAME TO day_records;
--> statement-breakpoint
ALTER TABLE prayer_items ADD COLUMN owner_key TEXT NOT NULL DEFAULT 'owner';
--> statement-breakpoint
ALTER TABLE memorize_items ADD COLUMN owner_key TEXT NOT NULL DEFAULT 'owner';
--> statement-breakpoint
ALTER TABLE notes ADD COLUMN owner_key TEXT NOT NULL DEFAULT 'owner';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN owner_key TEXT NOT NULL DEFAULT 'owner';
--> statement-breakpoint
CREATE UNIQUE INDEX settings_owner_key_idx ON settings (owner_key);
