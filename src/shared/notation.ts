// ── 収集日の日本語表記 ⇔ データ の変換 ─────────────────────────────────
// 自治体のカレンダーに書かれた表記（"月・木" "第1・3火" "第1〜4金" など）を
// そのままデータとして書けるようにし、読み間違い・写し間違いを防ぐ。

import type { CollectionRule } from "./schedule.ts";

const WEEKDAY_CHARS = "日月火水木金土";

function weekdayIndex(ch: string): number {
  const i = WEEKDAY_CHARS.indexOf(ch);
  if (i < 0) throw new Error(`曜日として読めない文字: ${ch}`);
  return i;
}

function toHalfWidth(s: string): string {
  return s
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[①-⑤]/g, (c) => String(c.charCodeAt(0) - 0x2460 + 1));
}

/**
 * 例:
 *   "月・木"     → { pattern: "weekly", weekdays: [1, 4] }
 *   "毎週金"     → { pattern: "weekly", weekdays: [5] }
 *   "第1水"      → { pattern: "nth", weekdays: [3], nths: [1] }
 *   "第1・3火"   → { pattern: "nth", weekdays: [2], nths: [1, 3] }
 *   "第1〜4金"   → { pattern: "nth", weekdays: [5], nths: [1, 2, 3, 4] }
 */
export function parseRuleJa(kind: string, text: string): CollectionRule {
  const label = text.trim();
  // "第１・第３土曜日" のように「第」が繰り返される書き方も受け付ける
  const s = toHalfWidth(label)
    .replace(/曜日?/g, "")
    .replace(/\s+/g, "")
    .replace(/([・,、])第/g, "$1");

  const nth = /^第([0-9・,、〜~\-]+)([日月火水木金土])$/.exec(s);
  if (nth) {
    const spec = nth[1]!;
    let nths: number[];
    const range = /^(\d)[〜~\-](\d)$/.exec(spec);
    if (range) {
      nths = [];
      for (let i = Number(range[1]); i <= Number(range[2]); i++) nths.push(i);
    } else {
      nths = spec.split(/[・,、]/).filter(Boolean).map(Number);
    }
    if (nths.some((n) => !Number.isInteger(n) || n < 1 || n > 5)) {
      throw new Error(`第n週の指定が不正: ${label}`);
    }
    return { kind, pattern: "nth", weekdays: [weekdayIndex(nth[2]!)], nths, label };
  }

  const weekly = /^(?:毎週)?([日月火水木金土](?:[・,、]?[日月火水木金土])*)$/.exec(s);
  if (weekly) {
    const days = [...weekly[1]!.replace(/[・,、]/g, "")].map(weekdayIndex);
    return { kind, pattern: "weekly", weekdays: [...new Set(days)].sort((a, b) => a - b), label };
  }

  throw new Error(`収集日の表記を読み取れません: ${label}`);
}
