// ── サーバー（Cloudflare Workers）の入り口 ─────────────────────────────────
// /api/* だけをここで処理し、それ以外（画面のファイル）は静的ファイルとして配信する。

import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import { isLang, type AppConfig, type ItemsResponse, type MeResponse, type TranslationsResponse } from "../shared/api.ts";
import { authSecret, sessionMiddleware } from "./auth.ts";
import { auth } from "./auth-routes.ts";
import { calendar } from "./calendar.ts";
import { aiAvailable, classify } from "./classify.ts";
import { getItems, getMunicipality, getTranslations, listMunicipalities } from "./data.ts";
import { loadMe, me } from "./me.ts";
import { PASSWORD_MIN } from "./password.ts";
import type { AppEnv } from "./util.ts";

const app = new Hono<AppEnv>().basePath("/api");

app.use("*", secureHeaders({ crossOriginResourcePolicy: false }));

// 他のサイトから勝手にデータを書き換えられないように、送信元（Origin）を確かめる
app.use("*", async (c, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(c.req.method)) {
    const origin = c.req.header("origin");
    if (!origin || origin !== new URL(c.req.url).origin) return c.json({ error: "forbidden" }, 403);
  }
  await next();
});

// 送られてくるデータの大きさの上限。写真を送る /classify だけは、そちらで別の上限を決める
const smallBody = bodyLimit({ maxSize: 64 * 1024, onError: (c) => c.json({ error: "too_large" }, 413) });
app.use("*", (c, next) => (c.req.path === "/api/classify" ? next() : smallBody(c, next)));
app.use("*", sessionMiddleware);

// ── だれでも使えるAPI ──
app.get("/health", (c) => c.json({ ok: true }));

app.get("/config", async (c) => {
  // データの版がなくても（seed 前など）アプリは動くようにする
  const row = await c.env.DB.prepare("SELECT value FROM meta WHERE key = 'data_version'")
    .first<{ value: string }>()
    .catch(() => null);
  c.header("Cache-Control", "no-store");
  return c.json<AppConfig>({
    authEnabled: authSecret(c.env) !== null,
    passwordMin: PASSWORD_MIN,
    aiEnabled: aiAvailable(c.env),
    dataVersion: row?.value ?? "",
  });
});

// データの版（?v=）が付いていれば、その版の内容は変わらないので長く保存してよい
const publicCache = (v: string | undefined) => ({
  "Cache-Control": v ? "public, max-age=604800, immutable" : "public, max-age=60",
});

app.get("/municipalities", async (c) => {
  return c.json({ municipalities: await listMunicipalities(c.env.DB) }, 200, publicCache(c.req.query("v")));
});

app.get("/municipalities/:code", async (c) => {
  const code = c.req.param("code");
  if (!/^\d{5}$/.test(code)) return c.json({ error: "not_found" }, 404);
  const m = await getMunicipality(c.env.DB, code);
  if (!m) return c.json({ error: "not_found" }, 404);
  return c.json({ municipality: m }, 200, publicCache(c.req.query("v")));
});

app.get("/items", async (c) => {
  const muni = c.req.query("muni") ?? null;
  if (muni !== null && !/^\d{5}$/.test(muni)) return c.json({ error: "invalid_request" }, 400);
  const items = await getItems(c.env.DB, muni);
  return c.json<ItemsResponse>({ municipalityCode: muni, items }, 200, publicCache(c.req.query("v")));
});

app.get("/translations/:lang", async (c) => {
  const lang = c.req.param("lang");
  if (!isLang(lang)) return c.json({ error: "not_found" }, 404);
  return c.json<TranslationsResponse>(await getTranslations(c.env.DB, lang), 200, publicCache(c.req.query("v")));
});

// ── 登録・ログイン ──
app.route("/auth", auth);

// ── 利用者のデータ ──
app.get("/me", async (c) => {
  const userId = c.get("userId");
  c.header("Cache-Control", "no-store");
  return c.json<MeResponse>({ user: userId ? await loadMe(c, userId) : null });
});
app.route("/me", me);

// ── カメラのAI判定 ──
app.route("/classify", classify);

// ── カレンダー購読 ──
app.route("/calendar", calendar);

app.notFound((c) => c.json({ error: "not_found" }, 404));
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "internal_error" }, 500);
});

export default app;
