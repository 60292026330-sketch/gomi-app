// ── search.js: ゴミ名称の検索ロジック ────────────────────────────────────

/**
 * クエリ文字列に対してゴミアイテムを検索する
 * 1. name の完全一致（最優先）
 * 2. aliases の完全一致
 * 3. name / aliases への部分一致（前方一致 > 中間一致の順でスコア付け）
 *
 * @param {string} query
 * @param {object[]} items  WASTE_ITEMS
 * @returns {object[]}  マッチしたアイテムの配列（スコア降順）
 */
function searchWasteItems(query, items) {
  if (!query || query.trim() === "") return [];

  const q = normalize(query);

  const scored = items
    .map((item) => {
      const score = calcScore(q, item);
      return { item, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map(({ item }) => item);
}

/**
 * スコア計算
 * 100: name 完全一致
 *  90: aliases 完全一致
 *  70: name 前方一致
 *  60: aliases 前方一致
 *  40: name 部分一致
 *  30: aliases 部分一致
 */
function calcScore(q, item) {
  const name    = normalize(item.name);
  const aliases = (item.aliases || []).map(normalize);

  if (name === q)                    return 100;
  if (aliases.some((a) => a === q))  return 90;
  if (name.startsWith(q))            return 70;
  if (aliases.some((a) => a.startsWith(q))) return 60;
  if (name.includes(q))              return 40;
  if (aliases.some((a) => a.includes(q)))   return 30;
  return 0;
}

/**
 * 検索用に文字列を正規化
 * - 全角英数→半角
 * - カタカナ→ひらがな
 * - 小文字化
 * - 空白除去
 */
function normalize(str) {
  if (!str) return "";
  return str
    .toLowerCase()
    // 全角英数字・記号→半角
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    // カタカナ→ひらがな
    .replace(/[\u30A1-\u30F6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    // スペース除去
    .replace(/\s+/g, "");
}

/**
 * 検索候補（サジェスト）を返す（最大5件）
 */
function getSuggestions(query, items) {
  if (!query || query.trim().length < 1) return [];
  return searchWasteItems(query, items).slice(0, 5);
}

window.Search = { searchWasteItems, getSuggestions, normalize };
