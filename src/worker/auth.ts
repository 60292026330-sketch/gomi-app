// ── ログイン（メールアドレス＋パスワード）とセッション ─────────────────────────────
// ・パスワード・メールアドレスの扱いは password.ts を参照
// ・ブラウザには推測できない乱数を HttpOnly Cookie で渡し、DB にはそのハッシュ値だけを置く
//   （DB が漏れても、そこからログイン状態を乗っ取れない）
// ・ログイン・登録・復旧の試行回数を数え、総当たりを防ぐ

import type { MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { hmacHex } from "./password.ts";
import type { AppContext, AppEnv } from "./util.ts";
import { randomToken, sha256Hex } from "./util.ts";

const COOKIE = "gomi_session";
const SESSION_SECONDS = 60 * 60 * 24 * 30; // 30日

// ── 設定 ──
/** サーバーだけが知る秘密の鍵。未設定・短すぎるときはログイン機能を止める */
export function authSecret(env: Env): string | null {
  const s = env.AUTH_SECRET;
  return typeof s === "string" && s.length >= 32 ? s : null;
}

/**
 * PBKDF2 の回数。Workers の無料プランは 1 回の処理の CPU 時間が 10ms までなので、既定は控えめ。
 * 有料プランにしたら PASSWORD_ITERATIONS を増やす（上限 100000）。次回ログイン時に自動で更新される。
 */
export function passwordIterations(env: Env): number {
  const n = Number(env.PASSWORD_ITERATIONS ?? "");
  return Number.isInteger(n) ? Math.min(100_000, Math.max(1_000, n)) : 5_000;
}

// ── 試行回数の制限 ──
const WINDOW_SECONDS = 15 * 60;

export const LIMIT = {
  loginEmail: 10, // 同じメールアドレスへの失敗 15分で10回まで
  loginIp: 100, // 学校などで同じIPを共有するので多め
  registerIp: 30,
  resetEmail: 5,
  resetIp: 30,
  recoveryUser: 10,
} as const;

/** IP アドレスもそのままは保存しない */
export async function ipKey(c: AppContext, secret: string): Promise<string> {
  const ip = c.req.header("cf-connecting-ip") ?? "local";
  return (await hmacHex(secret, "ip", ip)).slice(0, 32);
}

/** どれか1つでも上限に達していれば true */
export async function isRateLimited(db: D1Database, checks: [key: string, limit: number][]): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000);
  const results = await db.batch<{ window_start: number; count: number }>(
    checks.map(([key]) => db.prepare("SELECT window_start, count FROM auth_attempts WHERE key = ?").bind(key)),
  );
  return results.some((r, i) => {
    const row = r.results[0];
    return !!row && row.window_start > now - WINDOW_SECONDS && row.count >= checks[i]![1];
  });
}

export async function countAttempt(db: D1Database, keys: string[]): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  await db.batch([
    db.prepare("DELETE FROM auth_attempts WHERE window_start <= ?").bind(now - WINDOW_SECONDS),
    ...keys.map((key) =>
      db
        .prepare(
          "INSERT INTO auth_attempts (key, window_start, count) VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET count = count + 1",
        )
        .bind(key, now),
    ),
  ]);
}

export async function clearAttempts(db: D1Database, keys: string[]): Promise<void> {
  await db.batch(keys.map((key) => db.prepare("DELETE FROM auth_attempts WHERE key = ?").bind(key)));
}

// ── セッション ──
/** https のときは __Host- 付きの、より安全な Cookie を使う */
function cookieOptions(c: AppContext) {
  const secure = new URL(c.req.url).protocol === "https:";
  return { secure, prefix: secure ? ("host" as const) : undefined };
}

export async function startSession(c: AppContext, userId: string): Promise<void> {
  const token = randomToken(32);
  const hash = await sha256Hex(token);
  const now = Math.floor(Date.now() / 1000);
  await c.env.DB.batch([
    // ついでに期限切れのセッションを片付ける
    c.env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now),
    c.env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)").bind(
      hash,
      userId,
      now + SESSION_SECONDS,
      now,
    ),
  ]);
  const { secure, prefix } = cookieOptions(c);
  setCookie(c, COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: "Lax",
    path: "/",
    maxAge: SESSION_SECONDS,
    ...(prefix ? { prefix } : {}),
  });
}

export async function endSession(c: AppContext): Promise<void> {
  const { secure, prefix } = cookieOptions(c);
  const token = getCookie(c, COOKIE, prefix);
  if (token) {
    await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256Hex(token)).run();
  }
  deleteCookie(c, COOKIE, { path: "/", secure, ...(prefix ? { prefix } : {}) });
}

/** Cookie からログイン中の利用者を調べ、c.get("userId") に入れる */
export const sessionMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  c.set("userId", null);
  const { prefix } = cookieOptions(c);
  const token = getCookie(c, COOKIE, prefix);
  if (token && token.length <= 100) {
    const row = await c.env.DB.prepare("SELECT user_id, expires_at FROM sessions WHERE token_hash = ?")
      .bind(await sha256Hex(token))
      .first<{ user_id: string; expires_at: number }>();
    if (row && row.expires_at > Date.now() / 1000) c.set("userId", row.user_id);
  }
  await next();
};

/** ログインが必要な API の前に置く */
export const requireUser: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!c.get("userId")) return c.json({ error: "login_required" }, 401);
  await next();
};
