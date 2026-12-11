// ── Cloudflare への初回セットアップ（npm run setup:cloudflare）────────────────────
// 先に `npx wrangler login` で Cloudflare にログインしておくこと（ログインは本人が行う）。
//
//  1. ログインしているか確認
//  2. データベース（D1）gomi-db を作り、wrangler.jsonc の database_id を書きかえる
//  3. 表を作る（migrations）
//  4. ゴミ・収集日のデータを入れる（seed）
//  5. テスト → ビルド → 公開（deploy）
//  6. ログイン用の秘密の鍵 AUTH_SECRET を登録（乱数で作り、画面には出さない）
//
// 何度実行しても大丈夫（済んでいる手順は飛ばす）。途中で止まったら、原因を直してもう一度実行する。
// AUTH_SECRET はメールアドレスの照合にも使うので、一度登録したら変えない（変えると全員ログインできなくなる）。

import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const WRANGLER = path.join(root, "node_modules", "wrangler", "bin", "wrangler.js");
const CONFIG = path.join(root, "wrangler.jsonc");
const PLACEHOLDER = "00000000-0000-0000-0000-000000000000";
const DB = "gomi-db";
const TOTAL = 6;

function step(n, title) {
  console.log(`\n[${n}/${TOTAL}] ${title}`);
}

function fail(message) {
  console.error(`\n✖ ${message}\n  原因を直してから、もう一度 npm run setup:cloudflare を実行してください。`);
  process.exit(1);
}

/** wrangler を動かす。capture のときは出力を受け取る。input は標準入力に渡す（画面には出ない） */
function wrangler(args, { capture = false, input, interactive = true } = {}) {
  const r = spawnSync(process.execPath, [WRANGLER, ...args, "-c", CONFIG], {
    cwd: root,
    input,
    encoding: "utf8",
    stdio: [input !== undefined ? "pipe" : interactive ? "inherit" : "ignore", capture ? "pipe" : "inherit", "inherit"],
  });
  return { ok: r.status === 0, out: r.stdout ?? "" };
}

function npm(script) {
  const r = spawnSync(`npm run ${script}`, { cwd: root, shell: true, stdio: "inherit" });
  return r.status === 0;
}

/** wrangler の出力から JSON の部分だけを取り出す（前に案内の文字が付くことがあるため） */
function parseJson(text) {
  const start = text.search(/[[{]/);
  if (start < 0) return null;
  try {
    return JSON.parse(text.slice(start));
  } catch {
    return null;
  }
}

function findDatabaseId() {
  const r = wrangler(["d1", "list", "--json"], { capture: true, interactive: false });
  const list = r.ok ? parseJson(r.out) : null;
  if (!Array.isArray(list)) return null;
  const db = list.find((d) => d?.name === DB);
  const id = db?.uuid ?? db?.id ?? db?.database_id;
  return typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id) ? id : null;
}

// 1. ログイン
step(1, "Cloudflare にログインしているか確認");
const who = wrangler(["whoami", "--json"], { capture: true, interactive: false });
if (!who.ok) fail("Cloudflare にログインしていません。先に  npx wrangler login  を実行し、ブラウザでログインしてください。");
const accounts = parseJson(who.out)?.accounts;
if (Array.isArray(accounts) && accounts.length > 1) {
  console.log("  ※ アカウントが複数あります。このあと wrangler がどれを使うか聞いてきたら、学校のアカウントを選んでください。");
}
console.log("  ログインを確認しました");

// 2. D1
step(2, "データベース（D1）を用意");
const original = readFileSync(CONFIG, "utf8");
if (original.includes(PLACEHOLDER)) {
  let id = findDatabaseId();
  if (id) {
    console.log(`  ${DB} はすでにあります`);
  } else {
    console.log(`  ${DB} を作ります（場所：アジア太平洋）`);
    if (!wrangler(["d1", "create", DB, "--location", "apac"], { interactive: false }).ok) fail("D1 データベースを作れませんでした。");
    id = findDatabaseId();
  }
  if (!id) fail(`${DB} の ID を確認できませんでした。npx wrangler d1 list で ID を調べ、wrangler.jsonc の database_id に書いてください。`);
  // wrangler が設定ファイルを書きかえていても、元のファイルの database_id だけを置きかえる
  writeFileSync(CONFIG, original.replace(PLACEHOLDER, id));
  console.log(`  wrangler.jsonc の database_id を設定しました（${id}）`);
} else {
  console.log("  wrangler.jsonc に database_id が設定済みです");
}

// 3. 表
step(3, "表を作る（migrations）");
if (!wrangler(["d1", "migrations", "apply", DB, "--remote"]).ok) fail("表を作れませんでした。");

// 4. データ
step(4, "ゴミ・収集日のデータを入れる（seed）");
if (!npm("seed:build")) fail("データ（seed/seed.sql）を作れませんでした。");
if (!wrangler(["d1", "execute", DB, "--remote", "--file", "seed/seed.sql", "--yes"]).ok) fail("データを入れられませんでした。");

// 5. 公開
step(5, "テスト → ビルド → 公開（deploy）");
if (!npm("deploy")) fail("公開できませんでした。");

// 6. AUTH_SECRET
step(6, "ログイン用の秘密の鍵（AUTH_SECRET）を登録");
const secrets = wrangler(["secret", "list", "--format", "json"], { capture: true, interactive: false });
const names = secrets.ok ? parseJson(secrets.out) : null;
if (!Array.isArray(names)) fail("登録済みの秘密の鍵の一覧を確認できませんでした。");
if (names.some((s) => s?.name === "AUTH_SECRET")) {
  console.log("  登録済みなので、そのままにします（変えると、登録した人が全員ログインできなくなります）");
} else {
  const secret = randomBytes(48).toString("base64url");
  if (!wrangler(["secret", "put", "AUTH_SECRET"], { input: secret, capture: true }).ok) fail("AUTH_SECRET を登録できませんでした。");
  console.log("  登録しました（値は Cloudflare の中だけにあり、画面やファイルには残しません）");
}

console.log(`
✔ セットアップが終わりました。
  公開URLは、手順5の出力にある https://gomi-app.○○○.workers.dev です。
  次に、公開したアプリを確かめます：
    npm run check:deploy -- https://gomi-app.○○○.workers.dev
  本物のAIも1回だけ試すとき（無料枠を約8ニューロン使います）：
    npm run check:deploy -- https://gomi-app.○○○.workers.dev --ai
`);
