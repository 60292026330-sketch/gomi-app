// ── ログインした利用者のデータ（設定・自分で追加したゴミ・収集日・連絡先）──────────

import { Hono } from "hono";
import type { Contacts, MeData, UserDateEntry, UserItem, UserSettings } from "../shared/api.ts";
import { isLang, LIMITS } from "../shared/api.ts";
import { isKind } from "../shared/kinds.ts";
import { endSession, requireUser } from "./auth.ts";
import { districtBelongsTo, municipalityExists } from "./data.ts";
import type { AppContext, AppEnv } from "./util.ts";
import { isYmd, nowIso, parseJsonArray, randomToken, readJson } from "./util.ts";
import { cleanContacts, cleanDate, cleanItem } from "./validate.ts";

export const me = new Hono<AppEnv>();

const bad = (c: AppContext, error = "invalid_request") => c.json({ error }, 400);

export function calendarUrl(c: AppContext, token: string): string {
  return `${new URL(c.req.url).origin}/api/calendar/${token}.ics`;
}

export async function loadMe(c: AppContext, userId: string): Promise<MeData | null> {
  const db = c.env.DB;
  const [u, items, dates, contacts] = await db.batch([
    db.prepare("SELECT lang, municipality_code, district_id, calendar_token FROM users WHERE id = ?").bind(userId),
    db.prepare("SELECT id, name, kind, notes FROM user_items WHERE user_id = ? ORDER BY created_at").bind(userId),
    db.prepare("SELECT date, kind FROM user_dates WHERE user_id = ? ORDER BY date").bind(userId),
    db.prepare("SELECT phone, url, memo FROM user_contacts WHERE user_id = ?").bind(userId),
  ]);
  const user = (u!.results as Array<{
    lang: string;
    municipality_code: string | null;
    district_id: string | null;
    calendar_token: string;
  }>)[0];
  if (!user) return null;
  const c0 = (contacts!.results as Contacts[])[0];
  return {
    settings: {
      lang: isLang(user.lang) ? user.lang : "ja",
      municipalityCode: user.municipality_code,
      districtId: user.district_id,
    },
    calendarUrl: calendarUrl(c, user.calendar_token),
    items: (items!.results as Array<{ id: string; name: string; kind: string; notes: string }>)
      .filter((r) => isKind(r.kind))
      .map((r) => ({ id: r.id, name: r.name, kind: r.kind as UserItem["kind"], notes: parseJsonArray<string>(r.notes) })),
    dates: (dates!.results as Array<{ date: string; kind: string }>).filter(
      (r): r is UserDateEntry => isKind(r.kind),
    ),
    contacts: c0 ?? { phone: "", url: "", memo: "" },
  };
}

/** 設定の検査。自治体と地区の組み合わせが正しいかも確かめる */
async function cleanSettings(c: AppContext, v: unknown, current?: UserSettings): Promise<UserSettings | null> {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const lang = o.lang === undefined ? (current?.lang ?? "ja") : o.lang;
  if (!isLang(lang)) return null;

  let municipalityCode = o.municipalityCode === undefined ? (current?.municipalityCode ?? null) : o.municipalityCode;
  let districtId = o.districtId === undefined ? (current?.districtId ?? null) : o.districtId;
  if (municipalityCode !== null && (typeof municipalityCode !== "string" || !/^\d{5}$/.test(municipalityCode))) return null;
  if (districtId !== null && (typeof districtId !== "string" || districtId.length > 64)) return null;
  if (municipalityCode && !(await municipalityExists(c.env.DB, municipalityCode))) return null;
  if (!municipalityCode) districtId = null;
  if (districtId && municipalityCode && !(await districtBelongsTo(c.env.DB, districtId, municipalityCode))) return null;
  return { lang, municipalityCode: (municipalityCode as string | null) ?? null, districtId: (districtId as string | null) ?? null };
}

me.use("*", requireUser);

me.put("/settings", async (c) => {
  const userId = c.get("userId")!;
  const current = await loadMe(c, userId);
  const s = await cleanSettings(c, await readJson(c), current?.settings);
  if (!s) return bad(c);
  await c.env.DB.prepare(
    "UPDATE users SET lang = ?, municipality_code = ?, district_id = ?, updated_at = ? WHERE id = ?",
  )
    .bind(s.lang, s.municipalityCode, s.districtId, nowIso(), userId)
    .run();
  return c.json({ settings: s });
});

/** ログイン前に端末で使っていたデータを、アカウントに移す */
me.post("/import", async (c) => {
  const userId = c.get("userId")!;
  const body = (await readJson(c)) as Record<string, unknown> | undefined;
  if (!body || typeof body !== "object") return bad(c);
  const current = await loadMe(c, userId);
  if (!current) return bad(c);
  const db = c.env.DB;
  const stmts: D1PreparedStatement[] = [];

  // 設定：アカウント側でまだ地域を決めていなければ、端末の設定を使う
  if (body.settings && !current.settings.municipalityCode) {
    const s = await cleanSettings(c, body.settings, current.settings);
    if (s) {
      stmts.push(
        db
          .prepare("UPDATE users SET lang = ?, municipality_code = ?, district_id = ?, updated_at = ? WHERE id = ?")
          .bind(s.lang, s.municipalityCode, s.districtId, nowIso(), userId),
      );
    }
  }

  const items = Array.isArray(body.items) ? body.items : [];
  const known = new Set(current.items.map((i) => `${i.name}|${i.kind}`));
  let room = LIMITS.userItems - current.items.length;
  for (const raw of items) {
    if (room <= 0) break;
    const it = cleanItem(raw);
    if (!it || known.has(`${it.name}|${it.kind}`)) continue;
    known.add(`${it.name}|${it.kind}`);
    room--;
    stmts.push(
      db
        .prepare("INSERT INTO user_items (id, user_id, name, kind, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(crypto.randomUUID(), userId, it.name, it.kind, JSON.stringify(it.notes), nowIso()),
    );
  }

  const dates = Array.isArray(body.dates) ? body.dates : [];
  let dateRoom = LIMITS.userDates - current.dates.length;
  for (const raw of dates) {
    if (dateRoom <= 0) break;
    const d = cleanDate(raw);
    if (!d) continue;
    dateRoom--;
    stmts.push(
      db.prepare("INSERT OR IGNORE INTO user_dates (user_id, date, kind) VALUES (?, ?, ?)").bind(userId, d.date, d.kind),
    );
  }

  const hasContacts = current.contacts.phone || current.contacts.url || current.contacts.memo;
  if (body.contacts && !hasContacts) {
    const ct = cleanContacts(body.contacts);
    if (ct) {
      stmts.push(
        db
          .prepare("INSERT OR REPLACE INTO user_contacts (user_id, phone, url, memo) VALUES (?, ?, ?, ?)")
          .bind(userId, ct.phone, ct.url, ct.memo),
      );
    }
  }

  if (stmts.length) await db.batch(stmts);
  return c.json({ user: await loadMe(c, userId) });
});

me.post("/items", async (c) => {
  const userId = c.get("userId")!;
  const it = cleanItem(await readJson(c));
  if (!it) return bad(c);
  const count = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM user_items WHERE user_id = ?")
    .bind(userId)
    .first<{ n: number }>();
  if ((count?.n ?? 0) >= LIMITS.userItems) return bad(c, "too_many");
  const id = crypto.randomUUID();
  await c.env.DB.prepare(
    "INSERT INTO user_items (id, user_id, name, kind, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  )
    .bind(id, userId, it.name, it.kind, JSON.stringify(it.notes), nowIso())
    .run();
  return c.json({ item: { id, ...it } satisfies UserItem }, 201);
});

me.delete("/items/:id", async (c) => {
  const id = c.req.param("id");
  if (!/^[0-9a-f-]{36}$/.test(id)) return bad(c);
  await c.env.DB.prepare("DELETE FROM user_items WHERE id = ? AND user_id = ?").bind(id, c.get("userId")!).run();
  return c.body(null, 204);
});

me.post("/dates", async (c) => {
  const userId = c.get("userId")!;
  const d = cleanDate(await readJson(c));
  if (!d) return bad(c);
  const count = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM user_dates WHERE user_id = ?")
    .bind(userId)
    .first<{ n: number }>();
  if ((count?.n ?? 0) >= LIMITS.userDates) return bad(c, "too_many");
  await c.env.DB.prepare("INSERT OR IGNORE INTO user_dates (user_id, date, kind) VALUES (?, ?, ?)")
    .bind(userId, d.date, d.kind)
    .run();
  return c.json({ date: d }, 201);
});

me.delete("/dates/:date/:kind", async (c) => {
  const date = c.req.param("date");
  const kind = c.req.param("kind");
  if (!isYmd(date) || !isKind(kind)) return bad(c);
  await c.env.DB.prepare("DELETE FROM user_dates WHERE user_id = ? AND date = ? AND kind = ?")
    .bind(c.get("userId")!, date, kind)
    .run();
  return c.body(null, 204);
});

me.put("/contacts", async (c) => {
  const ct = cleanContacts(await readJson(c));
  if (!ct) return bad(c);
  await c.env.DB.prepare("INSERT OR REPLACE INTO user_contacts (user_id, phone, url, memo) VALUES (?, ?, ?, ?)")
    .bind(c.get("userId")!, ct.phone, ct.url, ct.memo)
    .run();
  return c.json({ contacts: ct });
});

/** カレンダー購読URLを作り直す（URLを人に知られてしまったときなど） */
me.post("/calendar/rotate", async (c) => {
  const token = randomToken(24);
  await c.env.DB.prepare("UPDATE users SET calendar_token = ?, updated_at = ? WHERE id = ?")
    .bind(token, nowIso(), c.get("userId")!)
    .run();
  return c.json({ calendarUrl: calendarUrl(c, token) });
});

/** アカウントの削除。この利用者のデータをすべて消す */
me.delete("/", async (c) => {
  const userId = c.get("userId")!;
  const db = c.env.DB;
  await db.batch([
    db.prepare("DELETE FROM user_items WHERE user_id = ?").bind(userId),
    db.prepare("DELETE FROM user_dates WHERE user_id = ?").bind(userId),
    db.prepare("DELETE FROM user_contacts WHERE user_id = ?").bind(userId),
    db.prepare("DELETE FROM ai_usage WHERE client_key = ?").bind(userId),
    db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(userId),
    db.prepare("DELETE FROM users WHERE id = ?").bind(userId),
  ]);
  await endSession(c);
  return c.body(null, 204);
});
