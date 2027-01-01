CREATE TABLE prayer_pray_marks (
  prayer_id INTEGER NOT NULL,
  owner_key TEXT NOT NULL,
  date TEXT NOT NULL,
  PRIMARY KEY (prayer_id, owner_key, date)
);
