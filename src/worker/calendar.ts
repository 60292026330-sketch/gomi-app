// ── カレンダー購読（.ics）──────────────────────────────────────────────────
// URL に含まれる推測できない乱数（calendar_token）だけで利用者を見分ける。
// 中身は「どの日に何のごみか」だけで、個人を特定できる情報は入れない。

import { Hono } from "hono";
import { GENERIC_LABEL_JA, isKind, KINDS, type Kind } from "../shared/kinds.ts";
import { addDays, kindsOn, todayInJapan, type UserDate } from "../shared/schedule.ts";
import { getMunicipality } from "./data.ts";
import { buildIcs, type IcsEvent } from "./ics.ts";
import type { AppEnv } from "./util.ts";
import { sha256Hex } from "./util.ts";

export const calendar = new Hono<AppEnv>();

const PAST_DAYS = 31;
const FUTURE_DAYS = 183;

calendar.get("/:token", async (c) => {
  const token = c.req.param("token").replace(/\.ics$/, "");
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return c.text("Not Found", 404);

  const db = c.env.DB;
  const user = await db
    .prepare("SELECT id, municipality_code, district_id FROM users WHERE calendar_token = ?")
    .bind(token)
    .first<{ id: string; municipality_code: string | null; district_id: string | null }>();
  if (!user) return c.text("Not Found", 404);

  const muni = user.municipality_code ? await getMunicipality(db, user.municipality_code) : null;
  const district = muni?.districts.find((d) => d.id === user.district_id) ?? null;
  const { results } = await db
    .prepare("SELECT date, kind FROM user_dates WHERE user_id = ?")
    .bind(user.id)
    .all<UserDate>();
  const userDates = results.filter((d) => isKind(d.kind));

  const labelOf = (kind: string): string => {
    const k = (muni?.kindMap[kind as Kind] ?? kind) as Kind;
    return muni?.categories.find((cat) => cat.kind === k)?.label ?? GENERIC_LABEL_JA[k] ?? kind;
  };
  const order = (k: string) => KINDS.indexOf(k as Kind);

  const description = [
    muni?.putOutTime ? `朝${muni.putOutTime.replace(":", "時")}分までに出してください。` : "",
    muni?.officialUrl ? `公式の情報: ${muni.officialUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n")
    .replace("時00分", "時");

  const today = todayInJapan();
  const from = addDays(today, -PAST_DAYS);
  const to = addDays(today, FUTURE_DAYS);
  const events: IcsEvent[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    // 自治体データの有効期間（年度）の外は、曜日のルールから予想しない
    const inValid =
      district !== null &&
      (!muni?.validFrom || date >= muni.validFrom) &&
      (!muni?.validTo || date <= muni.validTo);
    const kinds = kindsOn(date, inValid ? district.rules : [], inValid ? district.exceptions : [], userDates);
    if (!kinds.length) continue;
    const labels = [...new Set(kinds.sort((a, b) => order(a) - order(b)).map(labelOf))];
    events.push({ date, summary: `🗑 ${labels.join("・")}`, ...(description ? { description } : {}) });
  }

  const name = muni ? `ごみ収集日（${muni.name}${district ? ` ${district.name}` : ""}）` : "ごみ収集日";
  // UID は利用者ごとに変える（購読URLの文字列は入れない）
  const uidDomain = `${(await sha256Hex(user.id)).slice(0, 12)}.gomi-app`;
  const ics = buildIcs({ name, uidDomain, events });
  return c.body(ics, 200, {
    "Content-Type": "text/calendar; charset=utf-8",
    "Content-Disposition": 'inline; filename="gomi.ics"',
    "Cache-Control": "private, max-age=3600",
  });
});
