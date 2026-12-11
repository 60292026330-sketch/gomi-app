// ── seed/seed.sql を作る ─────────────────────────────────────────────────
// 使い方: npm run seed:build
// できた SQL は `npm run db:seed:local`（手元）/ `npm run db:seed:remote`（本番）で D1 に入れる。
// 何度実行しても同じ結果になるように、先にマスタデータを消してから入れ直す。
// （利用者のデータ users / sessions などには触れない）

import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSeed } from "./seed-data.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "seed", "seed.sql");

// 入れる順番（親 → 子）。消すときは逆順。
const ORDER = [
  "municipalities",
  "categories",
  "kind_map",
  "districts",
  "collection_rules",
  "collection_exceptions",
  "towns",
  "waste_items",
  "item_aliases",
  "item_rules",
  "translations",
];

const CHUNK = 100;

function sqlValue(v) {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new Error(`数値が不正: ${v}`);
    return String(v);
  }
  return `'${String(v).replaceAll("'", "''")}'`;
}

const { tables, warnings } = await buildSeed();

const lines = [
  "-- このファイルは scripts/build-seed.mjs が自動で作ります。直接編集しないでください。",
  "",
];
for (const t of [...ORDER].reverse()) lines.push(`DELETE FROM ${t};`);
lines.push("");

for (const t of ORDER) {
  const rows = tables[t];
  if (!rows.length) continue;
  const cols = Object.keys(rows[0]);
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    const values = chunk.map((r) => `(${cols.map((c) => sqlValue(r[c])).join(", ")})`).join(",\n  ");
    lines.push(`INSERT INTO ${t} (${cols.join(", ")}) VALUES\n  ${values};`);
  }
  lines.push("");
}

// データの版：中身が変われば値も変わる
const dataVersion = createHash("sha256").update(JSON.stringify(tables)).digest("hex").slice(0, 12);
lines.push("DELETE FROM meta WHERE key = 'data_version';");
lines.push(`INSERT INTO meta (key, value) VALUES ('data_version', '${dataVersion}');`);
lines.push("");

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, lines.join("\n"), "utf8");

for (const w of warnings) console.warn(`注意: ${w}`);
for (const t of ORDER) console.log(`${t.padEnd(22)} ${String(tables[t].length).padStart(5)} 行`);
console.log(`→ ${OUT}`);
