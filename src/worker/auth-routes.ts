// ── 登録・ログイン・パスワード復旧の API ─────────────────────────────────────
// メールは送らない。パスワードを忘れたときは、登録時に表示した「復旧コード」で再設定する。

import { Hono } from "hono";
import type { AuthResponse } from "../shared/api.ts";
import {
  authSecret,
  clearAttempts,
  countAttempt,
  endSession,
  ipKey,
  isRateLimited,
  LIMIT,
  passwordIterations,
  requireUser,
  startSession,
} from "./auth.ts";
import { loadMe } from "./me.ts";
import {
  checkPassword,
  hashPassword,
  hashRecoveryCode,
  hmacHex,
  newRecoveryCode,
  normalizeEmail,
  normalizeRecoveryCode,
  safeEqual,
  verifyPassword,
} from "./password.ts";
import type { AppContext, AppEnv } from "./util.ts";
import { nowIso, randomToken, readJson } from "./util.ts";

export const auth = new Hono<AppEnv>();

auth.use("*", async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
});

type Body = Record<string, unknown> | undefined;
const fail = (c: AppContext, status: 400 | 401 | 409 | 429 | 503, error: string) => c.json({ error }, status);

// 登録されていないメールアドレスでも同じだけ計算して、応答時間の差から登録の有無がわからないようにする
const DUMMY_SALT = "AAAAAAAAAAAAAAAAAAAAAA==";
const DUMMY_HASH = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

type UserRow = { id: string; password_hash: string; recovery_hash: string };

async function findUser(db: D1Database, emailHash: string): Promise<UserRow | null> {
  return db
    .prepare("SELECT id, password_hash, recovery_hash FROM users WHERE email_hash = ?")
    .bind(emailHash)
    .first<UserRow>();
}

// ── 新規登録 ──
auth.post("/register", async (c) => {
  const secret = authSecret(c.env);
  if (!secret) return fail(c, 503, "login_not_configured");
  const body = (await readJson(c)) as Body;
  const email = normalizeEmail(body?.email);
  if (!email) return fail(c, 400, "invalid_email");
  const pwError = checkPassword(body?.password);
  if (pwError) return fail(c, 400, pwError);
  const password = body!.password as string;

  const db = c.env.DB;
  const ipK = `register-ip:${await ipKey(c, secret)}`;
  if (await isRateLimited(db, [[ipK, LIMIT.registerIp]])) return fail(c, 429, "too_many_attempts");
  await countAttempt(db, [ipK]);

  const emailHash = await hmacHex(secret, "email", email);
  if (await findUser(db, emailHash)) return fail(c, 409, "email_taken");

  const id = crypto.randomUUID();
  const recoveryCode = newRecoveryCode();
  const now = nowIso();
  const result = await db
    .prepare(
      `INSERT INTO users (id, email_hash, password_hash, recovery_hash, lang, calendar_token, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'ja', ?, ?, ?) ON CONFLICT(email_hash) DO NOTHING`,
    )
    .bind(
      id,
      emailHash,
      await hashPassword(password, secret, passwordIterations(c.env)),
      await hashRecoveryCode(recoveryCode, id, secret),
      randomToken(24),
      now,
      now,
    )
    .run();
  // 同時に同じアドレスで登録されたとき
  if (!result.meta.changes) return fail(c, 409, "email_taken");

  await startSession(c, id);
  return c.json<AuthResponse>({ user: await loadMe(c, id), recoveryCode });
});

// ── ログイン ──
auth.post("/login", async (c) => {
  const secret = authSecret(c.env);
  if (!secret) return fail(c, 503, "login_not_configured");
  const body = (await readJson(c)) as Body;
  const email = normalizeEmail(body?.email);
  const password = body?.password;
  if (!email || typeof password !== "string" || password.length > 1000) return fail(c, 401, "invalid_login");

  const db = c.env.DB;
  const emailHash = await hmacHex(secret, "email", email);
  const emailK = `login-email:${emailHash.slice(0, 32)}`;
  const ipK = `login-ip:${await ipKey(c, secret)}`;
  if (await isRateLimited(db, [[emailK, LIMIT.loginEmail], [ipK, LIMIT.loginIp]])) {
    return fail(c, 429, "too_many_attempts");
  }

  const iterations = passwordIterations(c.env);
  const user = await findUser(db, emailHash);
  const stored = user?.password_hash ?? `pbkdf2-sha256$${iterations}$${DUMMY_SALT}$${DUMMY_HASH}`;
  const { ok, iterations: used } = await verifyPassword(password, stored, secret);
  if (!user || !ok) {
    await countAttempt(db, [emailK, ipK]);
    return fail(c, 401, "invalid_login");
  }
  await clearAttempts(db, [emailK]);
  // 回数の設定を増やしたときは、ここで新しい回数に作り直す
  if (used < iterations) {
    await db
      .prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?")
      .bind(await hashPassword(password, secret, iterations), nowIso(), user.id)
      .run();
  }
  await startSession(c, user.id);
  return c.json<AuthResponse>({ user: await loadMe(c, user.id) });
});

// ── パスワードを忘れたとき（復旧コードで再設定）──
auth.post("/reset", async (c) => {
  const secret = authSecret(c.env);
  if (!secret) return fail(c, 503, "login_not_configured");
  const body = (await readJson(c)) as Body;
  const email = normalizeEmail(body?.email);
  const code = normalizeRecoveryCode(body?.recoveryCode);
  if (!email || !code) return fail(c, 401, "invalid_recovery");
  const pwError = checkPassword(body?.password);
  if (pwError) return fail(c, 400, pwError);
  const password = body!.password as string;

  const db = c.env.DB;
  const emailHash = await hmacHex(secret, "email", email);
  const emailK = `reset-email:${emailHash.slice(0, 32)}`;
  const ipK = `reset-ip:${await ipKey(c, secret)}`;
  if (await isRateLimited(db, [[emailK, LIMIT.resetEmail], [ipK, LIMIT.resetIp]])) {
    return fail(c, 429, "too_many_attempts");
  }

  const user = await findUser(db, emailHash);
  const expected = user ? await hashRecoveryCode(code, user.id, secret) : "";
  if (!user || !safeEqual(expected, user.recovery_hash)) {
    await countAttempt(db, [emailK, ipK]);
    return fail(c, 401, "invalid_recovery");
  }

  // 復旧コードは使い切り。新しいコードを発行し、ほかの端末のログインはすべて終わらせる
  const recoveryCode = newRecoveryCode();
  await db.batch([
    db
      .prepare("UPDATE users SET password_hash = ?, recovery_hash = ?, updated_at = ? WHERE id = ?")
      .bind(
        await hashPassword(password, secret, passwordIterations(c.env)),
        await hashRecoveryCode(recoveryCode, user.id, secret),
        nowIso(),
        user.id,
      ),
    db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(user.id),
  ]);
  await clearAttempts(db, [emailK]);
  await startSession(c, user.id);
  return c.json<AuthResponse>({ user: await loadMe(c, user.id), recoveryCode });
});

// ── 復旧コードの再発行（ログイン中。パスワードの確認が必要）──
auth.post("/recovery", requireUser, async (c) => {
  const secret = authSecret(c.env);
  if (!secret) return fail(c, 503, "login_not_configured");
  const userId = c.get("userId")!;
  const body = (await readJson(c)) as Body;
  const password = body?.password;
  if (typeof password !== "string" || password.length > 1000) return fail(c, 401, "invalid_login");

  const db = c.env.DB;
  const userK = `recovery-user:${userId}`;
  if (await isRateLimited(db, [[userK, LIMIT.recoveryUser]])) return fail(c, 429, "too_many_attempts");
  const row = await db.prepare("SELECT password_hash FROM users WHERE id = ?").bind(userId).first<{ password_hash: string }>();
  if (!row || !(await verifyPassword(password, row.password_hash, secret)).ok) {
    await countAttempt(db, [userK]);
    return fail(c, 401, "invalid_login");
  }
  const recoveryCode = newRecoveryCode();
  await db
    .prepare("UPDATE users SET recovery_hash = ?, updated_at = ? WHERE id = ?")
    .bind(await hashRecoveryCode(recoveryCode, userId, secret), nowIso(), userId)
    .run();
  await clearAttempts(db, [userK]);
  return c.json({ recoveryCode });
});

auth.post("/logout", async (c) => {
  await endSession(c);
  return c.body(null, 204);
});
