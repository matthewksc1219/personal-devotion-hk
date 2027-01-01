import { integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

// Every row belongs to one verified viewer: "owner" for the Space owner,
// "peer:<museId>" for a collaborator. Existing rows default to the owner.
// Only rows explicitly marked shareable (gratitude / prayer items) are ever
// returned to other viewers, and then only in redacted form.

// One row per viewer per calendar day (user's local date string YYYY-MM-DD).
export const dayRecords = sqliteTable(
  "day_records",
  {
    ownerKey: text("owner_key").notNull().default("owner"),
    date: text("date").notNull(),
    morningDone: integer("morning_done").notNull().default(0),
    morningAt: text("morning_at").notNull().default(""),
    morningNote: text("morning_note").notNull().default(""),
    readingDone: integer("reading_done").notNull().default(0),
    readingAt: text("reading_at").notNull().default(""),
    readingRef: text("reading_ref").notNull().default(""),
    soapS: text("soap_s").notNull().default(""),
    soapO: text("soap_o").notNull().default(""),
    soapA: text("soap_a").notNull().default(""),
    soapP: text("soap_p").notNull().default(""),
    journal: text("journal").notNull().default(""),
    mood: text("mood").notNull().default(""),
    tags: text("tags").notNull().default(""),
    middayDone: integer("midday_done").notNull().default(0),
    middayAt: text("midday_at").notNull().default(""),
    middayNote: text("midday_note").notNull().default(""),
    eveningDone: integer("evening_done").notNull().default(0),
    eveningAt: text("evening_at").notNull().default(""),
    eveningNote: text("evening_note").notNull().default(""),
    gratitude: text("gratitude").notNull().default(""),
    gratitudeCategory: text("gratitude_category").notNull().default(""),
    gratitudeShared: integer("gratitude_shared").notNull().default(0),
    gratitudeVisibility: text("gratitude_visibility").notNull().default("private"),
    // JSON: { worship, memorize, intercede, kindness, rest } booleans + notes
    extras: text("extras").notNull().default("{}"),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [primaryKey({ columns: [t.ownerKey, t.date] })],
);

export const prayerItems = sqliteTable("prayer_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ownerKey: text("owner_key").notNull().default("owner"),
  title: text("title").notNull(),
  category: text("category").notNull().default("自己"),
  note: text("note").notNull().default(""),
  visibility: text("visibility").notNull().default("private"),
  status: text("status", { enum: ["active", "answered"] })
    .notNull()
    .default("active"),
  createdDate: text("created_date").notNull().default(""),
  answeredDate: text("answered_date").notNull().default(""),
  testimony: text("testimony").notNull().default(""),
  lastPrayedDate: text("last_prayed_date").notNull().default(""),
  prayCount: integer("pray_count").notNull().default(0),
});

export const memorizeItems = sqliteTable("memorize_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ownerKey: text("owner_key").notNull().default("owner"),
  ref: text("ref").notNull(),
  text: text("text").notNull(),
  level: integer("level").notNull().default(0),
  dueDate: text("due_date").notNull().default(""),
  createdDate: text("created_date").notNull().default(""),
});

// Worship-service notes and small-group Bible-study notes.
export const notes = sqliteTable("notes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ownerKey: text("owner_key").notNull().default("owner"),
  kind: text("kind", { enum: ["worship", "group"] }).notNull().default("worship"),
  date: text("date").notNull().default(""),
  title: text("title").notNull().default(""),
  ref: text("ref").notNull().default(""),
  body: text("body").notNull().default(""),
  application: text("application").notNull().default(""),
  prayer: text("prayer").notNull().default(""),
});

// One mark per viewer per prayer item per day, so "I prayed" on another
// member's shareable item counts at most once a day per person.
export const prayerPrayMarks = sqliteTable(
  "prayer_pray_marks",
  {
    prayerId: integer("prayer_id").notNull(),
    ownerKey: text("owner_key").notNull(),
    date: text("date").notNull(),
  },
  (t) => [primaryKey({ columns: [t.prayerId, t.ownerKey, t.date] })],
);

// One JSON settings row per viewer (mode, language, theme, reminders, links…).
export const settings = sqliteTable(
  "settings",
  {
    id: integer("id").primaryKey(),
    ownerKey: text("owner_key").notNull().default("owner"),
    json: text("json").notNull().default("{}"),
  },
  (t) => [uniqueIndex("settings_owner_key_idx").on(t.ownerKey)],
);
