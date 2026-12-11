// カメラのAI判定（サーバー側）のテスト
// ・本物の D1 の代わりに Node の node:sqlite で同じ SQL（migrations）を動かす
// ・本物の Workers AI の代わりに、答えを決めておける作り物を使う

import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { Hono } from "hono";
import { beforeEach, describe, expect, it } from "vitest";
import { buildInput, checkImage, MAX_IMAGE_CHARS, readAnswer } from "../src/worker/classify.ts";
import { classify } from "../src/worker/classify.ts";

// ── 写真の見本（先頭のバイトだけ本物と同じ）──
const b64 = (bytes: number[]) => Buffer.from(Uint8Array.from(bytes)).toString("base64");
const JPEG = `data:image/jpeg;base64,${b64([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 1, 0, 72, 0, 72])}`;
const PNG = `data:image/png;base64,${b64([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13])}`;
const WEBP = `data:image/webp;base64,${b64([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50])}`;

describe("checkImage", () => {
  it("JPEG / PNG / WebP の data URL を受け付ける", () => {
    for (const img of [JPEG, PNG, WEBP]) expect(checkImage(img)).toEqual({ ok: true, dataUrl: img });
  });
  it("形式と中身が合わないもの・画像でないものは受け付けない", () => {
    const bad = [
      undefined,
      123,
      "",
      JPEG.replace("image/jpeg", "image/png"), // 中身は JPEG
      `data:image/svg+xml;base64,${Buffer.from("<svg/>").toString("base64")}`,
      `data:text/html;base64,${Buffer.from("<script>").toString("base64")}`,
      "https://example.com/a.jpg", // URL は受け付けない
      `${JPEG}\n`,
      JPEG.replace("base64,", "base64,@@"),
    ];
    for (const v of bad) expect(checkImage(v)).toEqual({ ok: false, error: "invalid_image" });
  });
  it("大きすぎる写真は too_large", () => {
    expect(checkImage(JPEG + "A".repeat(MAX_IMAGE_CHARS))).toEqual({ ok: false, error: "too_large" });
  });
});

describe("buildInput", () => {
  it("品目すべてと「どれでもない」を選択肢にし、写真を1枚つける", () => {
    const input = buildInput(
      [
        { id: "battery", description: "Battery / 乾電池" },
        { id: "pet-bottle", description: "PET bottle" },
      ],
      JPEG,
    );
    expect(input.model).toBe("clef-flash");
    expect(input.images).toEqual([JPEG]);
    expect(input.questions.item.type).toBe("choice");
    expect(Object.keys(input.questions.item.criteria)).toEqual(["battery", "pet-bottle", "none"]);
  });
});

describe("readAnswer", () => {
  const ids = new Set(["a", "b", "c", "d"]);
  it("確率の高い順に3つまで。知らない品目・5%未満・おかしな値は除く", () => {
    const out = {
      answers: {
        item: {
          type: "choice",
          choice: "b",
          probabilities: { a: 0.1, b: 0.55, c: 0.2, d: 0.04, x: 0.3, none: 0.08, e: Number.NaN, f: 2 },
          confidence: 0.6,
        },
      },
    };
    expect(readAnswer(out, ids)).toEqual({
      candidates: [
        { id: "b", p: 0.55 },
        { id: "c", p: 0.2 },
        { id: "a", p: 0.1 },
      ],
      none: 0.08,
    });
  });
  it("答えの形がおかしければ null", () => {
    for (const v of [null, {}, { answers: {} }, { answers: { item: { probabilities: "x" } } }, { answers: { item: { probabilities: { a: "1" } } } }])
      expect(readAnswer(v, ids)).toBeNull();
  });
});

// ── API 全体（D1 は node:sqlite で代用）──
type Row = Record<string, unknown>;
function fakeD1(db: DatabaseSync) {
  const plain = (r: unknown) => ({ ...(r as Row) });
  const stmt = (sql: string, args: unknown[] = []) => ({
    sql,
    args,
    bind: (...a: unknown[]) => stmt(sql, a),
    first: async () => {
      const r = db.prepare(sql).get(...(args as never[]));
      return r ? plain(r) : null;
    },
    all: async () => ({ results: db.prepare(sql).all(...(args as never[])).map(plain) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...(args as never[])).changes) } }),
  });
  return {
    prepare: (sql: string) => stmt(sql),
    batch: async (list: ReturnType<typeof stmt>[]) => {
      db.exec("BEGIN");
      try {
        const out = list.map((s) => {
          const p = db.prepare(s.sql);
          if (p.columns().length) return { results: p.all(...(s.args as never[])).map(plain) };
          p.run(...(s.args as never[]));
          return { results: [] };
        });
        db.exec("COMMIT");
        return out;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
}

function setupDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../migrations/0001_init.sql", import.meta.url), "utf8"));
  db.exec(`
    INSERT INTO meta (key, value) VALUES ('data_version', 'test-1');
    INSERT INTO waste_items (id, name, sort) VALUES ('battery', '乾電池', 1), ('pet-bottle', 'ペットボトル', 2), ('frying-pan', 'フライパン', 3);
    INSERT INTO translations (lang, source, text) VALUES ('en', '乾電池', 'Dry-cell battery'), ('en', 'ペットボトル', 'PET bottle');
    INSERT INTO item_aliases (item_id, lang, alias) VALUES ('battery', 'en', 'battery'), ('battery', 'en', 'AA battery'), ('battery', 'ja', 'でんち');
  `);
  return db;
}

type AiCall = { model: string; input: ReturnType<typeof buildInput> };
function fakeAi(answer: (input: AiCall["input"]) => unknown) {
  const calls: AiCall[] = [];
  return {
    calls,
    run: async (model: string, input: AiCall["input"]) => {
      calls.push({ model, input });
      return answer(input);
    },
  };
}
const goodAnswer = () => ({
  answers: { item: { type: "choice", choice: "battery", probabilities: { battery: 0.7, "pet-bottle": 0.2, "frying-pan": 0.02, none: 0.08 }, confidence: 0.7 } },
});

function makeApp() {
  const app = new Hono<{ Bindings: Row; Variables: { userId: string | null } }>();
  app.use("*", async (c, next) => {
    c.set("userId", c.req.header("x-test-user") ?? null);
    await next();
  });
  app.route("/api/classify", classify as never);
  return app;
}

describe("POST /api/classify", () => {
  let db: DatabaseSync;
  let env: Row;
  const app = makeApp();
  const send = (body: unknown, { user = "user-1", host = "https://gomi.example", headers = {} as Record<string, string> } = {}) =>
    app.request(
      `${host}/api/classify`,
      {
        method: "POST",
        headers: { "content-type": "application/json", ...(user ? { "x-test-user": user } : {}), ...headers },
        body: typeof body === "string" ? body : JSON.stringify(body),
      },
      env,
    );
  const usage = () => db.prepare("SELECT client_key, count FROM ai_usage ORDER BY client_key").all().map((r) => ({ ...r }));

  beforeEach(() => {
    db = setupDb();
    env = { DB: fakeD1(db), AI: fakeAi(goodAnswer), AI_DAILY_LIMIT_PER_USER: "30", AI_DAILY_LIMIT_TOTAL: "800", AUTH_SECRET: "x".repeat(40) };
  });

  it("候補を返し、AIには写真と品目の一覧（英語名・別名。英語名がなければ日本語名）を渡す", async () => {
    const res = await send({ image: JPEG });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({
      candidates: [
        { id: "battery", p: 0.7 },
        { id: "pet-bottle", p: 0.2 },
      ],
      none: 0.08,
      remaining: 29,
    });
    const ai = env.AI as ReturnType<typeof fakeAi>;
    expect(ai.calls).toHaveLength(1);
    expect(ai.calls[0]!.model).toBe("@cf/cloudflare/clef-flash");
    expect(ai.calls[0]!.input.images).toEqual([JPEG]);
    expect(ai.calls[0]!.input.questions.item.criteria).toEqual({
      battery: "Dry-cell battery (battery, AA battery)",
      "pet-bottle": "PET bottle",
      "frying-pan": "フライパン",
      none: expect.any(String),
    });
    expect(usage()).toEqual([
      { client_key: "total", count: 1 },
      { client_key: "u:user-1", count: 1 },
    ]);
  });

  it("写真がおかしいときは AI を呼ばず、回数も数えない", async () => {
    for (const body of [{ image: "data:image/png;base64,AAAA" }, {}, "not json"]) {
      const res = await send(body);
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "invalid_image" });
    }
    const res = await app.request("https://gomi.example/api/classify", { method: "POST", body: JSON.stringify({ image: JPEG }) }, env);
    expect(res.status).toBe(400); // Content-Type がない
    expect((env.AI as ReturnType<typeof fakeAi>).calls).toHaveLength(0);
    expect(usage()).toEqual([]);
  });

  it("大きすぎる送信は 413", async () => {
    const res = await send({ image: JPEG + "A".repeat(MAX_IMAGE_CHARS + 2048) });
    expect(res.status).toBe(413);
    expect(usage()).toEqual([]);
  });

  it("1人あたりの回数を超えたら 429。ほかの人は使える", async () => {
    env.AI_DAILY_LIMIT_PER_USER = "2";
    expect((await send({ image: JPEG })).status).toBe(200);
    const second = await send({ image: JPEG });
    expect(((await second.json()) as { remaining: number }).remaining).toBe(0);
    const third = await send({ image: JPEG });
    expect(third.status).toBe(429);
    expect(await third.json()).toEqual({ error: "ai_limit" });
    expect((await send({ image: JPEG }, { user: "user-2" })).status).toBe(200);
    expect((env.AI as ReturnType<typeof fakeAi>).calls).toHaveLength(3);
  });

  it("全体の回数を超えたら 429", async () => {
    env.AI_DAILY_LIMIT_TOTAL = "1";
    expect((await send({ image: JPEG }, { user: "a" })).status).toBe(200);
    expect((await send({ image: JPEG }, { user: "b" })).status).toBe(429);
  });

  it("ログインしていなければ IP アドレスのハッシュ値で数える（IP そのものは保存しない）", async () => {
    env.AI_DAILY_LIMIT_PER_USER = "1";
    const ip = { "cf-connecting-ip": "203.0.113.7" };
    expect((await send({ image: JPEG }, { user: "", headers: ip })).status).toBe(200);
    expect((await send({ image: JPEG }, { user: "", headers: ip })).status).toBe(429);
    expect((await send({ image: JPEG }, { user: "", headers: { "cf-connecting-ip": "203.0.113.8" } })).status).toBe(200);
    const keys = usage().map((r) => String(r.client_key));
    expect(keys.filter((k) => k.startsWith("ip:"))).toHaveLength(2);
    expect(keys.join()).not.toContain("203.0.113");
  });

  it("AI が使えない・失敗したときは 503、答えがおかしいときは 502", async () => {
    delete env.AI;
    expect((await send({ image: JPEG })).status).toBe(503);
    env.AI = fakeAi(() => {
      throw new Error("quota");
    });
    const failed = await send({ image: JPEG });
    expect(failed.status).toBe(503);
    expect(await failed.json()).toEqual({ error: "ai_unavailable" });
    env.AI = fakeAi(() => ({ answers: {} }));
    expect((await send({ image: JPEG })).status).toBe(502);
  });

  it("作り物の答え（AI_FAKE=1）は localhost のときだけ", async () => {
    delete env.AI;
    env.AI_FAKE = "1";
    expect((await send({ image: JPEG })).status).toBe(503); // 本番のドメインでは使えない
    const res = await send({ image: JPEG }, { host: "http://localhost:5173" });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { fake?: boolean; candidates: unknown[] };
    expect(body.fake).toBe(true);
    expect(body.candidates).toHaveLength(3);
  });
});
