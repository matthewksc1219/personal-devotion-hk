import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import * as schema from "./schema";

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const shortText = z.string().max(500);
const longText = z.string().max(20000);

const dayShape = z.object({
  date: dateStr,
  morningDone: z.number().int().min(0).max(1),
  morningAt: shortText,
  morningNote: longText,
  readingDone: z.number().int().min(0).max(1),
  readingAt: shortText,
  readingRef: shortText,
  soapS: longText,
  soapO: longText,
  soapA: longText,
  soapP: longText,
  journal: longText,
  mood: shortText,
  tags: shortText,
  middayDone: z.number().int().min(0).max(1),
  middayAt: shortText,
  middayNote: longText,
  eveningDone: z.number().int().min(0).max(1),
  eveningAt: shortText,
  eveningNote: longText,
  gratitude: longText,
  gratitudeCategory: shortText,
  gratitudeShared: z.number().int().min(0).max(1),
  gratitudeVisibility: z.enum(["private", "shareable"]),
  extras: z.string().max(5000),
});

const prayerShape = z.object({
  id: z.number().int(),
  title: z.string(),
  category: z.string(),
  note: z.string(),
  visibility: z.string(),
  status: z.enum(["active", "answered"]),
  createdDate: z.string(),
  answeredDate: z.string(),
  testimony: z.string(),
  lastPrayedDate: z.string(),
  prayCount: z.number().int(),
});

const memorizeShape = z.object({
  id: z.number().int(),
  ref: z.string(),
  text: z.string(),
  level: z.number().int(),
  dueDate: z.string(),
  createdDate: z.string(),
});

const noteShape = z.object({
  id: z.number().int(),
  kind: z.enum(["worship", "group"]),
  date: z.string(),
  title: z.string(),
  ref: z.string(),
  body: z.string(),
  application: z.string(),
  prayer: z.string(),
});

const ok = z.object({ ok: z.literal(true) });
const okCounted = z.object({ ok: z.literal(true), counted: z.boolean() });

// --- Viewer scoping -------------------------------------------------------
// Records belong to one verified viewer. The owner keeps the pre-existing
// rows ("owner"); each collaborator gets their own records keyed by their
// verified Muse ID. Identity always comes from ctx.viewer, never arguments.
// A caller with no verified identity (e.g. a share-link guest) reads nothing
// at all — not even shareable items — and cannot write. Shareable items are
// visible only to verified members of this Space, in redacted form.
function viewerKey(ctx: Ctx): string | null {
  const viewer = ctx.viewer;
  if (!viewer) return null;
  if (viewer.isOwner === true) return "owner";
  if (viewer.source === "peer") return `peer:${viewer.museId}`;
  if (viewer.source === "local" && viewer.onBehalfOf) {
    return `peer:${viewer.onBehalfOf.museId}`;
  }
  return null;
}

function requireKey(ctx: Ctx): string {
  const key = viewerKey(ctx);
  if (!key) throw new Error("需要登入先可以保存記錄");
  return key;
}

function requireOwner(ctx: Ctx): void {
  if (ctx.viewer?.isOwner !== true) {
    throw new Error("呢個操作只限空間擁有人");
  }
}

export const Actions = {
  getState: defineAction({
    description:
      "Loads the viewer's own devotion data plus other members' shareable gratitude and prayer items in redacted form.",
    request: z.object({}),
    response: z.object({
      days: z.array(dayShape),
      prayers: z.array(prayerShape),
      memorize: z.array(memorizeShape),
      notes: z.array(noteShape),
      settingsJson: z.string(),
      isOwner: z.boolean(),
      sharedGratitude: z.array(
        z.object({ date: z.string(), gratitude: z.string(), category: z.string() }),
      ),
      sharedPrayers: z.array(prayerShape),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const verifiedKey = viewerKey(ctx);
      const key = verifiedKey ?? "__no_viewer__";
      const days = await db
        .select()
        .from(schema.dayRecords)
        .where(eq(schema.dayRecords.ownerKey, key))
        .orderBy(asc(schema.dayRecords.date));
      const prayers = await db
        .select()
        .from(schema.prayerItems)
        .where(eq(schema.prayerItems.ownerKey, key))
        .orderBy(desc(schema.prayerItems.id));
      const memorize = await db
        .select()
        .from(schema.memorizeItems)
        .where(eq(schema.memorizeItems.ownerKey, key))
        .orderBy(asc(schema.memorizeItems.dueDate), asc(schema.memorizeItems.id));
      const notes = await db
        .select()
        .from(schema.notes)
        .where(eq(schema.notes.ownerKey, key))
        .orderBy(desc(schema.notes.date), desc(schema.notes.id));
      const settingRows = await db
        .select()
        .from(schema.settings)
        .where(eq(schema.settings.ownerKey, key));
      // Other members' explicitly shareable items only, redacted: gratitude
      // text + category, prayer title/category/status/testimony. Journal,
      // SOAP, prayer notes, mood and private items never leave their owner.
      // Guests with no verified identity get none of this either.
      const sharedDays = !verifiedKey ? [] : await db
        .select()
        .from(schema.dayRecords)
        .where(
          and(
            ne(schema.dayRecords.ownerKey, key),
            eq(schema.dayRecords.gratitudeVisibility, "shareable"),
          ),
        )
        .orderBy(asc(schema.dayRecords.date));
      const sharedPrayerRows = !verifiedKey ? [] : await db
        .select()
        .from(schema.prayerItems)
        .where(
          and(
            ne(schema.prayerItems.ownerKey, key),
            eq(schema.prayerItems.visibility, "shareable"),
          ),
        )
        .orderBy(desc(schema.prayerItems.id));
      return {
        days: days.map(({ ownerKey: _ownerKey, updatedAt: _updatedAt, ...d }) => ({
          ...d,
          gratitudeVisibility:
            d.gratitudeVisibility === "shareable"
              ? ("shareable" as const)
              : ("private" as const),
        })),
        prayers: prayers.map(({ ownerKey: _ownerKey, ...p }) => p),
        memorize: memorize.map(({ ownerKey: _ownerKey, ...m }) => m),
        notes: notes.map(({ ownerKey: _ownerKey, ...n }) => n),
        settingsJson: settingRows[0]?.json ?? "{}",
        isOwner: ctx.viewer?.isOwner === true,
        sharedGratitude: sharedDays
          .filter((d) => d.gratitude.trim())
          .map((d) => ({
            date: d.date,
            gratitude: d.gratitude.trim(),
            category: d.gratitudeCategory,
          })),
        sharedPrayers: sharedPrayerRows.map(({ ownerKey: _ownerKey, ...p }) => ({
          ...p,
          note: "",
          lastPrayedDate: "",
        })),
      };
    },
  }),

  saveDay: defineAction({
    description:
      "Creates or updates the viewer's own day record (tasks, journal, gratitude, extras) keyed by local date.",
    request: dayShape,
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const key = requireKey(ctx);
      const db = ctx.db<typeof schema>();
      const values = { ...args, ownerKey: key, updatedAt: new Date() };
      await db
        .insert(schema.dayRecords)
        .values(values)
        .onConflictDoUpdate({
          target: [schema.dayRecords.ownerKey, schema.dayRecords.date],
          set: values,
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteDay: defineAction({
    description: "Deletes one of the viewer's own day records entirely.",
    request: z.object({ date: dateStr }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const key = requireKey(ctx);
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.dayRecords)
        .where(
          and(
            eq(schema.dayRecords.ownerKey, key),
            eq(schema.dayRecords.date, args.date),
          ),
        );
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addPrayer: defineAction({
    description: "Adds an intercession prayer item to the viewer's own list.",
    request: z.object({
      title: z.string().trim().min(1).max(500),
      category: shortText,
      note: longText,
      visibility: z.enum(["private", "shareable"]),
      createdDate: dateStr,
    }),
    response: z.object({ id: z.number().int() }),
    async handler(ctx, args) {
      const key = requireKey(ctx);
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .insert(schema.prayerItems)
        .values({ ...args, ownerKey: key })
        .returning({ id: schema.prayerItems.id });
      ctx.invalidateQueries();
      return { id: row?.id ?? 0 };
    },
  }),

  updatePrayer: defineAction({
    description:
      "Updates the viewer's own prayer item, or marks another member's shareable prayer item as prayed.",
    request: prayerShape,
    response: okCounted,
    async handler(ctx, args): Promise<z.infer<typeof okCounted>> {
      const key = requireKey(ctx);
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.prayerItems)
        .where(eq(schema.prayerItems.id, args.id));
      if (!row || (row.ownerKey !== key && row.visibility !== "shareable")) {
        throw new Error("搵唔到呢項代禱");
      }
      if (row.ownerKey === key) {
        const { id, ...rest } = args;
        await db
          .update(schema.prayerItems)
          .set(rest)
          .where(
            and(
              eq(schema.prayerItems.id, id),
              eq(schema.prayerItems.ownerKey, key),
            ),
          );
        ctx.invalidateQueries();
        return { ok: true, counted: true };
      }
      // Someone else's shareable item: only "I prayed" may change, by one,
      // and at most once per person per day (repeat taps don't inflate it).
      if (!/^\d{4}-\d{2}-\d{2}$/.test(args.lastPrayedDate)) {
        throw new Error("代禱日期唔正確");
      }
      const [mark] = await db
        .select()
        .from(schema.prayerPrayMarks)
        .where(
          and(
            eq(schema.prayerPrayMarks.prayerId, args.id),
            eq(schema.prayerPrayMarks.ownerKey, key),
            eq(schema.prayerPrayMarks.date, args.lastPrayedDate),
          ),
        );
      if (mark) return { ok: true, counted: false };
      await db.insert(schema.prayerPrayMarks).values({
        prayerId: args.id,
        ownerKey: key,
        date: args.lastPrayedDate,
      });
      await db
        .update(schema.prayerItems)
        .set({
          prayCount: row.prayCount + 1,
          lastPrayedDate: args.lastPrayedDate,
        })
        .where(eq(schema.prayerItems.id, args.id));
      ctx.invalidateQueries();
      return { ok: true, counted: true };
    },
  }),

  deletePrayer: defineAction({
    description: "Deletes one of the viewer's own prayer items.",
    request: z.object({ id: z.number().int() }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const key = requireKey(ctx);
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.prayerItems)
        .where(
          and(
            eq(schema.prayerItems.id, args.id),
            eq(schema.prayerItems.ownerKey, key),
          ),
        );
      if (!row) throw new Error("搵唔到呢項代禱");
      await db
        .delete(schema.prayerPrayMarks)
        .where(eq(schema.prayerPrayMarks.prayerId, args.id));
      await db
        .delete(schema.prayerItems)
        .where(
          and(
            eq(schema.prayerItems.id, args.id),
            eq(schema.prayerItems.ownerKey, key),
          ),
        );
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addMemorize: defineAction({
    description: "Adds a verse to the viewer's own memorization flash-card list.",
    request: z.object({
      ref: z.string().trim().min(1).max(200),
      text: z.string().trim().min(1).max(2000),
      dueDate: dateStr,
      createdDate: dateStr,
    }),
    response: z.object({ id: z.number().int() }),
    async handler(ctx, args) {
      const key = requireKey(ctx);
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .insert(schema.memorizeItems)
        .values({ ...args, ownerKey: key })
        .returning({ id: schema.memorizeItems.id });
      ctx.invalidateQueries();
      return { id: row?.id ?? 0 };
    },
  }),

  updateMemorize: defineAction({
    description: "Updates the viewer's own memorization card's review level and next due date.",
    request: memorizeShape,
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const key = requireKey(ctx);
      const db = ctx.db<typeof schema>();
      const { id, ...rest } = args;
      await db
        .update(schema.memorizeItems)
        .set(rest)
        .where(
          and(
            eq(schema.memorizeItems.id, id),
            eq(schema.memorizeItems.ownerKey, key),
          ),
        );
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteMemorize: defineAction({
    description: "Deletes one of the viewer's own memorization cards.",
    request: z.object({ id: z.number().int() }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const key = requireKey(ctx);
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.memorizeItems)
        .where(
          and(
            eq(schema.memorizeItems.id, args.id),
            eq(schema.memorizeItems.ownerKey, key),
          ),
        );
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addNote: defineAction({
    description: "Adds a worship-service or small-group Bible-study note to the viewer's own notes.",
    request: noteShape.omit({ id: true }),
    response: z.object({ id: z.number().int() }),
    async handler(ctx, args) {
      const key = requireKey(ctx);
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .insert(schema.notes)
        .values({ ...args, ownerKey: key })
        .returning({ id: schema.notes.id });
      ctx.invalidateQueries();
      return { id: row?.id ?? 0 };
    },
  }),

  updateNote: defineAction({
    description: "Updates one of the viewer's own worship or group-study notes.",
    request: noteShape,
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const key = requireKey(ctx);
      const db = ctx.db<typeof schema>();
      const { id, ...rest } = args;
      await db
        .update(schema.notes)
        .set(rest)
        .where(and(eq(schema.notes.id, id), eq(schema.notes.ownerKey, key)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteNote: defineAction({
    description: "Deletes one of the viewer's own worship or group-study notes.",
    request: z.object({ id: z.number().int() }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const key = requireKey(ctx);
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.notes)
        .where(and(eq(schema.notes.id, args.id), eq(schema.notes.ownerKey, key)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveSettings: defineAction({
    description:
      "Saves the viewer's own app settings JSON (mode, language, theme, font size, reminders, custom links, reading plan, challenge).",
    request: z.object({ json: z.string().max(50000) }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const key = requireKey(ctx);
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.settings)
        .values({ ownerKey: key, json: args.json })
        .onConflictDoUpdate({
          target: schema.settings.ownerKey,
          set: { json: args.json },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  importData: defineAction({
    description:
      "Owner only: restores a JSON backup previously exported from this app, replacing the owner's records after validation.",
    request: z.object({
      days: z.array(dayShape).max(5000),
      prayers: z.array(prayerShape.omit({ id: true })).max(5000),
      memorize: z.array(memorizeShape.omit({ id: true })).max(2000),
      notes: z.array(noteShape.omit({ id: true })).max(2000),
      settingsJson: z.string().max(50000),
    }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      requireOwner(ctx);
      // Validate everything before deleting anything: a malformed backup
      // must never wipe existing records. Duplicate dates keep the last row.
      try {
        const parsed: unknown = JSON.parse(args.settingsJson || "{}");
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("bad settings");
        }
      } catch {
        throw new Error("備份設定損壞，未有還原，現有記錄冇變");
      }
      const dayByDate = new Map(args.days.map((d) => [d.date, d]));
      const db = ctx.db<typeof schema>();
      // Replace only the owner's rows; collaborators' records are untouched.
      // Pray marks pointing at the owner's old prayer items go with them.
      const oldPrayers = await db
        .select({ id: schema.prayerItems.id })
        .from(schema.prayerItems)
        .where(eq(schema.prayerItems.ownerKey, "owner"));
      for (const p of oldPrayers) {
        await db
          .delete(schema.prayerPrayMarks)
          .where(eq(schema.prayerPrayMarks.prayerId, p.id));
      }
      await db
        .delete(schema.dayRecords)
        .where(eq(schema.dayRecords.ownerKey, "owner"));
      await db
        .delete(schema.prayerItems)
        .where(eq(schema.prayerItems.ownerKey, "owner"));
      await db
        .delete(schema.memorizeItems)
        .where(eq(schema.memorizeItems.ownerKey, "owner"));
      await db.delete(schema.notes).where(eq(schema.notes.ownerKey, "owner"));
      for (const d of dayByDate.values()) {
        await db
          .insert(schema.dayRecords)
          .values({ ...d, ownerKey: "owner", updatedAt: new Date() });
      }
      for (const p of args.prayers) {
        await db.insert(schema.prayerItems).values({ ...p, ownerKey: "owner" });
      }
      for (const m of args.memorize) {
        await db.insert(schema.memorizeItems).values({ ...m, ownerKey: "owner" });
      }
      for (const n of args.notes) {
        await db.insert(schema.notes).values({ ...n, ownerKey: "owner" });
      }
      await db
        .insert(schema.settings)
        .values({ ownerKey: "owner", json: args.settingsJson })
        .onConflictDoUpdate({
          target: schema.settings.ownerKey,
          set: { json: args.settingsJson },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
