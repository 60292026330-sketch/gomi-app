// ── データの文の翻訳をまとめる ─────────────────────────────────────────────
// 画面の言葉（ボタンなど）は src/client/locales/ にある。ここは「データの文」の訳：
//   items.mjs        … 品目名と検索用の別名（最初が表示名）
//   text-*.mjs       … 捨て方の条件・注意、区分の説明、自治体の注意（日本語の原文 → 各言語）
// 訳は AI（Claude）で作成したもの。ネイティブの人に確認してもらったら、ここを直す。
// scripts/seed-data.mjs が「訳がない文」「使われていない訳」を検査する。

import ITEMS from "./items.mjs";
import STANDARD1 from "./text-standard-1.mjs";
import STANDARD2 from "./text-standard-2.mjs";
import MEGURO from "./text-13110.mjs";
import MIYAZAKI from "./text-45201.mjs";
import NOBEOKA from "./text-45203.mjs";

export const ITEM_NAMES = ITEMS;

/** 同じ原文が複数のファイルにあるときは、訳が同じでなければならない */
function merge(...parts) {
  const out = {};
  for (const part of parts) {
    for (const [source, entry] of Object.entries(part)) {
      if (out[source] && JSON.stringify(out[source]) !== JSON.stringify(entry)) {
        throw new Error(`翻訳の重複（訳が違う）: 「${source}」`);
      }
      out[source] = entry;
    }
  }
  return out;
}

export const TEXTS = merge(STANDARD1, STANDARD2, MEGURO, MIYAZAKI, NOBEOKA);
