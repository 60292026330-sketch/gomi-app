// ── カメラのAI判定（Cloudflare Workers AI）─────────────────────────────────────
// 写真に写っているものが「75品目のどれか」をAIに選ばせる。捨て方はAIに答えさせず、
// 自治体のデータ（確認済みのルール）から画面で出す。AIの答えが変でもルールはまちがえない。
//
// モデル: @cf/cloudflare/clef-flash（無料プランで使える。選択肢ごとの確率を返す「判定用」のモデル）
//   ・入力: state（状況の説明）、images（画像）、questions（質問。choice は選択肢2〜255個）
//   ・出力: answers.<質問id> = { choice, probabilities: {選択肢: 確率}, confidence }
//   ・料金: 入力 $0.038/100万トークン、出力は無料。画像は最大1024トークン。
//     選択肢（75品目の英語名と別名）が約1,200トークン＋画像が最大1,024トークン → 1回 約8ニューロン。
//     無料枠は1日10,000ニューロン（日本時間 9:00 にリセット）なので、全体で1日800回（約6,500）までにしている。
// 写真は保存しない（ログにも出さない）。

import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { ClassifyResponse } from "../shared/api.ts";
import { authSecret } from "./auth.ts";
import { hmacHex } from "./password.ts";
import type { AppContext, AppEnv } from "./util.ts";
import { isLocalhost, readJson, sha256Hex } from "./util.ts";

export const MODEL = "@cf/cloudflare/clef-flash";
/** 写真（data URL）の文字数の上限。画面側で 640px の JPEG にしてから送るので、ふつうは 100KB 前後 */
export const MAX_IMAGE_CHARS = 1_400_000;
const NONE = "none";

// ── 写真の確認 ──
const DATA_URL = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/;

/** data URL の形と、中身が本当に画像か（先頭のバイト）を確かめる */
export function checkImage(v: unknown): { ok: true; dataUrl: string } | { ok: false; error: "invalid_image" | "too_large" } {
  if (typeof v !== "string") return { ok: false, error: "invalid_image" };
  if (v.length > MAX_IMAGE_CHARS) return { ok: false, error: "too_large" };
  const m = DATA_URL.exec(v);
  if (!m) return { ok: false, error: "invalid_image" };
  let head: string;
  try {
    head = atob(m[2]!.slice(0, 16));
  } catch {
    return { ok: false, error: "invalid_image" };
  }
  const bytes = [...head].map((c) => c.charCodeAt(0));
  const is = (sig: number[], at = 0) => sig.every((b, i) => bytes[at + i] === b);
  const valid =
    (m[1] === "jpeg" && is([0xff, 0xd8, 0xff])) ||
    (m[1] === "png" && is([0x89, 0x50, 0x4e, 0x47])) ||
    (m[1] === "webp" && is([0x52, 0x49, 0x46, 0x46]) && is([0x57, 0x45, 0x42, 0x50], 8));
  return valid ? { ok: true, dataUrl: v } : { ok: false, error: "invalid_image" };
}

// ── AIへの質問 ──
export interface ItemOption {
  id: string;
  /** 英語の名前と別名（対応言語が公表されていないので英語にする。日本語名は料金が増えるだけなので付けない） */
  description: string;
}

export function buildInput(options: ItemOption[], dataUrl: string) {
  const criteria: Record<string, string> = {};
  for (const o of options) criteria[o.id] = o.description;
  criteria[NONE] = "None of these: not a household item, several different items, or the photo is too dark or blurry to tell";
  return {
    model: "clef-flash",
    state:
      "A resident in Japan took this photo of one household item they want to throw away. " +
      "Identify the main object in the photo so the app can show the local garbage sorting rule.",
    images: [dataUrl],
    questions: {
      item: {
        type: "choice",
        instructions: "Which item category best matches the main object in the photo?",
        criteria,
      },
    },
  };
}

/** AIの答えから、確率の高い品目を最大3つ取り出す。形がおかしければ null */
export function readAnswer(output: unknown, ids: ReadonlySet<string>): Omit<ClassifyResponse, "remaining"> | null {
  const probs = (output as { answers?: { item?: { probabilities?: unknown } } } | null)?.answers?.item?.probabilities;
  if (!probs || typeof probs !== "object") return null;
  const entries = Object.entries(probs as Record<string, unknown>).filter(
    (e): e is [string, number] => typeof e[1] === "number" && Number.isFinite(e[1]) && e[1] >= 0 && e[1] <= 1,
  );
  if (!entries.length) return null;
  const none = entries.find(([id]) => id === NONE)?.[1] ?? 0;
  const candidates = entries
    .filter(([id, p]) => ids.has(id) && p >= 0.05)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, p]) => ({ id, p: Math.round(p * 1000) / 1000 }));
  return { candidates, none: Math.round(none * 1000) / 1000 };
}

// ── 回数の制限（ai_usage 表）──
function limitOf(v: string | undefined, fallback: number): number {
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
}

export function limits(env: Env): { perClient: number; total: number } {
  return { perClient: limitOf(env.AI_DAILY_LIMIT_PER_USER, 30), total: limitOf(env.AI_DAILY_LIMIT_TOTAL, 800) };
}

/** ログイン中は利用者ごと、ログインしていなければ IP アドレス（ハッシュ値）ごとに数える */
async function clientKey(c: AppContext): Promise<string> {
  const userId = c.get("userId");
  if (userId) return `u:${userId}`;
  const ip = c.req.header("cf-connecting-ip") ?? "local";
  const secret = authSecret(c.env);
  return `ip:${(secret ? await hmacHex(secret, "ai-ip", ip) : await sha256Hex(`ai-ip:${ip}`)).slice(0, 32)}`;
}

/** 1回分を数えて、使ったあとの回数を返す（AIを呼ぶ前に数えるので、同時に送られても上限を超えない） */
async function countUse(db: D1Database, key: string): Promise<{ client: number; total: number }> {
  // 無料枠のリセット（00:00 UTC）に合わせて、日付は UTC で数える
  const day = new Date().toISOString().slice(0, 10);
  const old = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10);
  const upsert = db.prepare(
    `INSERT INTO ai_usage (day, client_key, count) VALUES (?, ?, 1)
     ON CONFLICT (day, client_key) DO UPDATE SET count = count + 1 RETURNING count`,
  );
  const [client, total] = await db.batch<{ count: number }>([
    upsert.bind(day, key),
    upsert.bind(day, "total"),
    db.prepare("DELETE FROM ai_usage WHERE day < ?").bind(old),
  ]);
  return { client: client!.results[0]?.count ?? 0, total: total!.results[0]?.count ?? 0 };
}

// ── 選択肢（品目の一覧）はデータの版ごとに作り直す ──
let cached: { version: string; options: ItemOption[] } | null = null;

async function itemOptions(db: D1Database): Promise<ItemOption[]> {
  const version = (await db.prepare("SELECT value FROM meta WHERE key = 'data_version'").first<{ value: string }>())?.value ?? "";
  if (cached?.version === version) return cached.options;
  const [items, names, aliases] = await db.batch<Record<string, string>>([
    db.prepare("SELECT id, name FROM waste_items ORDER BY sort"),
    db.prepare("SELECT source, text FROM translations WHERE lang = 'en'"),
    db.prepare("SELECT item_id, alias FROM item_aliases WHERE lang = 'en'"),
  ]);
  const en = new Map(names!.results.map((r) => [r.source!, r.text!]));
  const extra = new Map<string, string[]>();
  for (const r of aliases!.results) (extra.get(r.item_id!) ?? extra.set(r.item_id!, []).get(r.item_id!)!).push(r.alias!);
  const options = items!.results.map((r) => {
    const name = en.get(r.name!) ?? r.name!;
    const more = (extra.get(r.id!) ?? []).filter((a) => a.toLowerCase() !== name.toLowerCase());
    return { id: r.id!, description: `${name}${more.length ? ` (${more.join(", ")})` : ""}` };
  });
  cached = { version, options };
  return options;
}

/** 開発用：ログインせずに画面を確かめるための作り物の答え（localhost で AI_FAKE=1 のときだけ） */
function fakeOutput(options: ItemOption[], dataUrl: string): unknown {
  let h = 0;
  for (let i = dataUrl.length - 200; i < dataUrl.length; i++) h = (h * 31 + dataUrl.charCodeAt(i)) >>> 0;
  const pick = (n: number) => options[(h + n * 7) % options.length]!.id;
  return { answers: { item: { probabilities: { [pick(0)]: 0.62, [pick(1)]: 0.21, [pick(2)]: 0.07, [NONE]: 0.1 } } } };
}

export function aiAvailable(env: Env): boolean {
  return typeof env.AI?.run === "function";
}

// ── API ──
export const classify = new Hono<AppEnv>();

classify.post(
  "/",
  bodyLimit({ maxSize: MAX_IMAGE_CHARS + 1024, onError: (c) => c.json({ error: "too_large" }, 413) }),
  async (c) => {
    c.header("Cache-Control", "no-store");
    const body = (await readJson(c)) as { image?: unknown } | undefined;
    const image = checkImage(body?.image);
    if (!image.ok) return c.json({ error: image.error }, image.error === "too_large" ? 413 : 400);

    const fake = (c.env as { AI_FAKE?: string }).AI_FAKE === "1" && isLocalhost(c.req.url);
    if (!fake && !aiAvailable(c.env)) return c.json({ error: "ai_unavailable" }, 503);

    const limit = limits(c.env);
    const used = await countUse(c.env.DB, await clientKey(c));
    if (used.client > limit.perClient || used.total > limit.total) return c.json({ error: "ai_limit" }, 429);

    const options = await itemOptions(c.env.DB);
    let output: unknown;
    try {
      output = fake
        ? fakeOutput(options, image.dataUrl)
        : await (c.env.AI as unknown as { run(model: string, input: unknown): Promise<unknown> }).run(
            MODEL,
            buildInput(options, image.dataUrl),
          );
    } catch (e) {
      // 写真の中身はログに出さない（エラーの内容だけ）
      console.error("ai_error", e instanceof Error ? e.message : String(e));
      return c.json({ error: "ai_unavailable" }, 503);
    }
    const answer = readAnswer(output, new Set(options.map((o) => o.id)));
    if (!answer) {
      console.error("ai_bad_answer", JSON.stringify(output).slice(0, 300));
      return c.json({ error: "ai_error" }, 502);
    }
    return c.json<ClassifyResponse>({ ...answer, remaining: Math.max(0, limit.perClient - used.client), ...(fake ? { fake } : {}) });
  },
);
