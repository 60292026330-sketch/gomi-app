// パスワード・メールアドレス・復旧コードの処理（src/worker/password.ts）のテスト
import { describe, expect, it } from "vitest";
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
} from "../src/worker/password.ts";

const SECRET = "test-secret-0123456789-abcdefghijklmnop";

describe("パスワード", () => {
  it("同じパスワードなら確認できる（回数も返す）", async () => {
    const stored = await hashPassword("correct horse", SECRET, 1000);
    expect(stored).toMatch(/^pbkdf2-sha256\$1000\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
    expect(await verifyPassword("correct horse", stored, SECRET)).toEqual({ ok: true, iterations: 1000 });
  });
  it("違うパスワード・違う秘密の鍵では確認できない", async () => {
    const stored = await hashPassword("correct horse", SECRET, 1000);
    expect((await verifyPassword("correct horsE", stored, SECRET)).ok).toBe(false);
    expect((await verifyPassword("correct horse", stored, `${SECRET}x`)).ok).toBe(false);
  });
  it("同じパスワードでも毎回ちがう値になる（salt）", async () => {
    expect(await hashPassword("same", SECRET, 1000)).not.toBe(await hashPassword("same", SECRET, 1000));
  });
  it("形の正しくない保存値は失敗にする", async () => {
    expect((await verifyPassword("x", "plain-text", SECRET)).ok).toBe(false);
  });
  it("登録のないメール用のダミー値でも例外にならない", async () => {
    const dummy = "pbkdf2-sha256$1000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
    expect((await verifyPassword("anything", dummy, SECRET)).ok).toBe(false);
  });
  it("長さの条件", () => {
    expect(checkPassword("1234567")).toBe("password_too_short");
    expect(checkPassword("12345678")).toBeNull();
    expect(checkPassword("あいうえおかきく")).toBeNull();
    expect(checkPassword("x".repeat(129))).toBe("password_too_long");
    expect(checkPassword(12345678)).toBe("invalid_request");
  });
});

describe("メールアドレス", () => {
  it("前後の空白・大文字・全角をそろえる", () => {
    expect(normalizeEmail("  Taro@Example.COM ")).toBe("taro@example.com");
    expect(normalizeEmail("ｔａｒｏ＠ｅｘａｍｐｌｅ．ｃｏｍ")).toBe("taro@example.com");
  });
  it("形が正しくなければ null", () => {
    expect(normalizeEmail("taro")).toBeNull();
    expect(normalizeEmail("taro@example")).toBeNull();
    expect(normalizeEmail("a b@example.com")).toBeNull();
    expect(normalizeEmail(null)).toBeNull();
  });
  it("保存する値は用途ごとに違う HMAC（元のアドレスは含まない）", async () => {
    const a = await hmacHex(SECRET, "email", "taro@example.com");
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toContain("taro");
    expect(await hmacHex(SECRET, "ip", "taro@example.com")).not.toBe(a);
  });
});

describe("復旧コード", () => {
  it("XXXX-XXXX-XXXX-XXXX（読み間違えやすい文字なし）", () => {
    for (let i = 0; i < 50; i++) expect(newRecoveryCode()).toMatch(/^[A-HJKMNP-Z2-9]{4}(-[A-HJKMNP-Z2-9]{4}){3}$/);
  });
  it("小文字・空白・ハイフンなしでも同じコードとして扱う", async () => {
    const code = newRecoveryCode();
    const loose = ` ${code.toLowerCase().replaceAll("-", " ")} `;
    expect(normalizeRecoveryCode(loose)).toBe(code.replaceAll("-", ""));
    expect(await hashRecoveryCode(loose, "user-1", SECRET)).toBe(await hashRecoveryCode(code, "user-1", SECRET));
  });
  it("利用者ごとに値が変わる", async () => {
    const code = newRecoveryCode();
    expect(await hashRecoveryCode(code, "user-1", SECRET)).not.toBe(await hashRecoveryCode(code, "user-2", SECRET));
  });
  it("桁数が違えば null", () => {
    expect(normalizeRecoveryCode("ABCD-EFGH")).toBeNull();
  });
});

describe("safeEqual", () => {
  it("同じ文字列だけ true", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});
