// ── 小さな共通処理 ───────────────────────────────────────────────────────

import type { Context } from "hono";

export type AppEnv = {
  Bindings: Env;
  Variables: { userId: string | null };
};
export type AppContext = Context<AppEnv>;

/** 推測できない乱数の文字列（URLにそのまま使える形） */
export function randomToken(bytes = 32): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return base64url(buf);
}

export function base64url(buf: Uint8Array): string {
  let s = "";
  for (const b of buf) s += String.fromCharCode(b);
  return btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** JSON の本文を読む。JSON 以外は受け付けない（他サイトからのフォーム送信を防ぐ） */
export async function readJson(c: AppContext): Promise<unknown> {
  if (!(c.req.header("content-type") ?? "").includes("application/json")) return undefined;
  try {
    return await c.req.json();
  } catch {
    return undefined;
  }
}

export function parseJsonArray<T>(text: string | null | undefined): T[] {
  if (!text) return [];
  try {
    const v: unknown = JSON.parse(text);
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}

const YMD = /^\d{4}-\d{2}-\d{2}$/;
export function isYmd(v: unknown): v is string {
  if (typeof v !== "string" || !YMD.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** 前後の空白を除き、長さを確かめる。条件に合わなければ null */
export function cleanText(v: unknown, max: number, { allowEmpty = false } = {}): string | null {
  if (typeof v !== "string") return null;
  // 制御文字は取り除く（改行だけは残す）
  const s = v.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "").trim();
  if (!allowEmpty && s.length === 0) return null;
  if (s.length > max) return null;
  return s;
}

/** http / https のURLだけを受け付ける（javascript: などを防ぐ） */
export function cleanUrl(v: unknown, max: number): string | null {
  const s = cleanText(v, max, { allowEmpty: true });
  if (s === null) return null;
  if (s === "") return "";
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export function isLocalhost(url: string): boolean {
  const host = new URL(url).hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

export function nowIso(): string {
  return new Date().toISOString();
}
