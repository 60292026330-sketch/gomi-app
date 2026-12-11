// ── 公開したアプリの確認（npm run check:deploy -- https://○○○.workers.dev [--ai]）──────────
// 画面・セキュリティのヘッダー・API・データ・ログインの設定を外から確かめる。
// --ai を付けると、小さなテスト画像で本物のAI判定を1回だけ試す（無料枠を約8ニューロン使う）。

const args = process.argv.slice(2);
const base = args.find((a) => /^https?:\/\//.test(a));
const withAi = args.includes("--ai");
if (!base) {
  console.error("使い方: npm run check:deploy -- https://gomi-app.○○○.workers.dev [--ai]");
  process.exit(1);
}
const origin = new URL(base).origin;

// 64×64 の小さなテスト画像（白地に青いボトルの形）
const TEST_JPEG =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCABAAEADASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAAAAcF/8QAIRAAAgEEAQUBAAAAAAAAAAAAAAECAwQFERMGBxIxQWH/xAAWAQEBAQAAAAAAAAAAAAAAAAAAAwT/xAAeEQACAQQDAQAAAAAAAAAAAAAAAwECBBFBEhMhMf/aAAwDAQACEQMRAD8AswAABk5XqjDYS5jbZG84KsoKajxTluLbW9pP6maxJ+4cnlc/Qr2NOrcU42sYOUKctJ+U3r1+oslcV1Yki5krpzH0oWK6ow2buZW2OvOerGDm48U46imlvbS+tGsSft5J4rP1699Tq29OVrKClOnLTflB69fjKwHLiirEBLJZTmfoABEsAAACcFHJwarbZjutAo5OCji50LXYABlNgAAAJwUcnBqttmO60Cjk4KOLnQtdgAGU2AAAAnBRwVWzhnwi1XZj0nBRwAxnPHgUrrz6AASLH//Z";

let failed = 0;
function check(label, ok, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "✔" : "✖"} ${label}${detail ? `  … ${detail}` : ""}`);
}

async function get(path, init) {
  try {
    const res = await fetch(origin + path, { redirect: "manual", ...init });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {}
    return { res, text, json };
  } catch (e) {
    return { res: null, text: String(e), json: null };
  }
}

console.log(`確認する場所: ${origin}\n`);

// ── 画面とセキュリティのヘッダー ──
const top = await get("/");
check("画面が開ける", top.res?.status === 200 && top.text.includes("ゴミ分別ガイド"), top.res ? `HTTP ${top.res.status}` : top.text);
const h = top.res?.headers;
check("セキュリティのヘッダー（CSP）", !!h?.get("content-security-policy")?.includes("default-src 'self'"));
check("ほかのサイトに埋め込ませない", h?.get("x-frame-options") === "DENY");
check("カメラの使用を許可（このサイトだけ）", !!h?.get("permissions-policy")?.includes("camera=(self)"));
const deep = await get("/some/page");
check("どのURLでも画面を返す（SPA）", deep.res?.status === 200 && deep.text.includes('id="app"'));
const sw = await get("/sw.js");
check("オフライン用の Service Worker", sw.res?.status === 200 && !!sw.res.headers.get("cache-control")?.includes("no-cache"));
check("アプリとして追加（manifest）", (await get("/manifest.webmanifest")).res?.status === 200);

// ── API とデータ ──
check("API が動いている", (await get("/api/health")).json?.ok === true);
const config = (await get("/api/config")).json;
check("データが入っている（seed）", !!config?.dataVersion, config?.dataVersion ? `版 ${config.dataVersion}` : "npm run db:seed:remote を実行");
check("ログインが使える（AUTH_SECRET）", config?.authEnabled === true, config?.authEnabled ? "" : "npm run setup:cloudflare の手順6を実行");
check("AI判定が使える設定", config?.aiEnabled === true);
const munis = (await get("/api/municipalities")).json?.municipalities;
check("自治体の一覧", Array.isArray(munis) && munis.length === 88, `${Array.isArray(munis) ? munis.length : 0} 件（宮崎県26＋東京都62＝88）`);
const items = (await get("/api/items?muni=45203")).json?.items;
check("延岡市のゴミの品目", Array.isArray(items) && items.length === 75, `${Array.isArray(items) ? items.length : 0} 品目`);
const en = (await get("/api/translations/en")).json;
check("翻訳（英語）", !!en && typeof en === "object");
const notFound = await get("/api/does-not-exist");
check("ないAPIは 404", notFound.res?.status === 404);
const noOrigin = await get("/api/classify", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
check("ほかのサイトからの送信を断る", noOrigin.res?.status === 403);

// ── 本物のAI（--ai のときだけ）──
if (withAi) {
  const ai = await get("/api/classify", {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify({ image: TEST_JPEG }),
  });
  const s = ai.res?.status;
  const hint =
    s === 503
      ? "AIを呼べませんでした（無料枠の上限、または一時的なエラー。Cloudflare のログを確認）"
      : s === 502
        ? "AIの答えの形が想定と違います（src/worker/classify.ts の readAnswer を確認）"
        : s === 429
          ? "今日の回数の上限です"
          : "";
  check("本物のAI判定", s === 200 && Array.isArray(ai.json?.candidates), hint || `HTTP ${s}`);
  if (s === 200) {
    const list = ai.json.candidates.map((c) => `${c.id} ${Math.round(c.p * 100)}%`).join(", ") || "候補なし";
    console.log(`    候補: ${list} ／ どれでもない ${Math.round(ai.json.none * 100)}% ／ 今日の残り ${ai.json.remaining} 回`);
    console.log("    （テスト画像は単純な図形なので、候補が合っていなくても問題ありません。答えが返ってくれば OK）");
    if (ai.json.fake) console.log("    ※ これは作り物の答えです（localhost で .dev.vars の AI_FAKE=1 が有効）。本物のAIは使っていません");
  }
}

console.log(failed ? `\n✖ ${failed} 件の問題があります。` : "\n✔ すべて問題ありません。");
process.exit(failed ? 1 : 0);
