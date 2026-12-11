// ── パスワード・メールアドレス・復旧コードの取り扱い ─────────────────────────────
// ・パスワードは「秘密の鍵（AUTH_SECRET）で HMAC → PBKDF2-SHA256（ランダムな salt 付き）」で保存する。
//   DB が漏れても、サーバーの秘密の鍵がなければ総当たりで元のパスワードを調べられない。
// ・PBKDF2 の回数は保存値に含めるので、あとから回数を増やしても古い利用者はログイン時に自動で更新される。
// ・メールアドレスはそのまま保存せず、HMAC の値（照合用）だけを保存する。
// ・パスワードを忘れたとき用の「復旧コード」は登録時に1回だけ表示し、ハッシュだけを保存する。

const enc = new TextEncoder();
const ALGO = "pbkdf2-sha256";
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const EMAIL_MAX = 254;

function toB64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromB64(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function hex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** 長さが同じなら比べる時間が一定になる比較（タイミング攻撃対策） */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}

/** 用途（purpose）ごとに分けた HMAC-SHA256 を 16 進で返す */
export async function hmacHex(secret: string, purpose: string, text: string): Promise<string> {
  return hex(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(`${purpose}:${text}`)));
}

/** メールアドレスをそろえる（前後の空白・全角・大文字小文字）。形が正しくなければ null */
export function normalizeEmail(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const s = input.normalize("NFKC").trim().toLowerCase();
  if (s.length < 3 || s.length > EMAIL_MAX) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return null;
  return s;
}

/** パスワードの条件。問題がなければ null、あればエラーコード */
export function checkPassword(input: unknown): "password_too_short" | "password_too_long" | "invalid_request" | null {
  if (typeof input !== "string") return "invalid_request";
  const len = [...input].length;
  if (len < PASSWORD_MIN) return "password_too_short";
  if (len > PASSWORD_MAX) return "password_too_long";
  return null;
}

async function derive(password: string, secret: string, salt: Uint8Array, iterations: number): Promise<string> {
  // 秘密の鍵を先に混ぜる（pepper）。DB だけ漏れても総当たりできない
  const peppered = await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(`password:${password}`));
  const key = await crypto.subtle.importKey("raw", peppered, "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return toB64(bits);
}

export async function hashPassword(password: string, secret: string, iterations: number): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `${ALGO}$${iterations}$${toB64(salt)}$${await derive(password, secret, salt, iterations)}`;
}

export type VerifyResult = { ok: boolean; iterations: number };

export async function verifyPassword(password: string, stored: string, secret: string): Promise<VerifyResult> {
  const [algo, iter, salt, expected] = stored.split("$");
  const iterations = Number(iter);
  if (algo !== ALGO || !Number.isInteger(iterations) || iterations < 1 || !salt || !expected) {
    return { ok: false, iterations: 0 };
  }
  const actual = await derive(password, secret, fromB64(salt), iterations);
  return { ok: safeEqual(actual, expected), iterations };
}

// 復旧コード：読み間違えやすい文字（0/O, 1/I/L など）を使わない 16 文字
const RECOVERY_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function newRecoveryCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let s = "";
  for (const b of bytes) s += RECOVERY_ALPHABET[b % RECOVERY_ALPHABET.length];
  return s.match(/.{4}/g)!.join("-");
}

/** 入力された復旧コードをそろえる（小文字・空白・ハイフンの違いを吸収） */
export function normalizeRecoveryCode(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const s = input.normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return s.length === 16 ? s : null;
}

export async function hashRecoveryCode(code: string, userId: string, secret: string): Promise<string> {
  const normalized = normalizeRecoveryCode(code);
  if (!normalized) throw new Error("invalid recovery code");
  return hmacHex(secret, `recovery:${userId}`, normalized);
}
