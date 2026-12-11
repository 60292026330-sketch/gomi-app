// ── ゴミの名前検索 ────────────────────────────────────────────────────────
// ひらがな・カタカナ・全角/半角・大文字/小文字の違いを気にせず探せるようにする。

import type { UserItem, WasteItem } from "../shared/api.ts";
import { contentAliases, tc } from "./i18n.ts";

/** 比べやすい形にそろえる（カタカナ→ひらがな、全角英数→半角、小文字、空白を除く、
 *  ベトナム語などのアクセント記号を除く: chảo → chao） */
export function normalize(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .normalize("NFC")
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s・･\-ー－]/g, "");
}

export type SearchHit = { type: "item"; item: WasteItem; score: number } | { type: "mine"; item: UserItem; score: number };

function scoreText(query: string, text: string): number {
  const t = normalize(text);
  if (!t) return 0;
  if (t === query) return 100;
  if (t.startsWith(query)) return 80 - Math.min(t.length - query.length, 20);
  if (t.includes(query)) return 50 - Math.min(t.length - query.length, 20);
  // 入力の方が長い（例:「スプレー缶の捨て方」）→ 品目名が含まれていれば当てる
  if (query.length >= 2 && t.length >= 2 && query.includes(t)) return 40;
  return 0;
}

export function searchItems(query: string, items: WasteItem[], mine: UserItem[], limit = 30): SearchHit[] {
  const q = normalize(query);
  if (!q) return [];
  const hits: SearchHit[] = [];
  for (const item of items) {
    // 正式名（日本語と、今の言語の名前）を少し優先。別名は日本語＋今の言語＋英語
    let best = Math.max(scoreText(q, item.name), scoreText(q, tc(item.name))) + 5;
    for (const a of item.aliases) best = Math.max(best, scoreText(q, a));
    for (const a of contentAliases(item.id)) best = Math.max(best, scoreText(q, a));
    if (best > 5) hits.push({ type: "item", item, score: best });
  }
  for (const item of mine) {
    const s = scoreText(q, item.name);
    if (s > 0) hits.push({ type: "mine", item, score: s + 10 });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
