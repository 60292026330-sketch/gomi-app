// ── 公開（deploy）の前の確認 ───────────────────────────────────────────────
// wrangler.jsonc の database_id が仮の値のままなら止める（そのまま公開するとデータベースにつながらない）

import { readFileSync } from "node:fs";

const config = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
if (config.includes("00000000-0000-0000-0000-000000000000")) {
  console.error(
    "\n✖ wrangler.jsonc の database_id がまだ仮の値です。\n" +
      "  はじめて公開するときは  npm run setup:cloudflare  を実行してください（docs/DEPLOY.md を参照）。\n",
  );
  process.exit(1);
}
