// 多言語対応のテスト：画面の言葉（src/client/locales/）と、データの文の訳（data/translations/）
import { beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error -- JavaScript のスクリプト（型定義なし）
import { buildSeed } from "../scripts/seed-data.mjs";
import { LANGS, type Lang, type TranslationsResponse, type WasteItem } from "../src/shared/api.ts";
import { formatDate, formatMonth, formatTime, ja, loadDictionary, setContent, t, tc, useLang, weekdayNames, type Dict } from "../src/client/i18n.ts";
import { searchItems } from "../src/client/search.ts";

type Row = Record<string, string>;
const OTHER_LANGS = LANGS.filter((l): l is Exclude<Lang, "ja"> => l !== "ja");

let tables: Record<string, Row[]>;
let missing: string[];

beforeAll(async () => {
  ({ tables, missingTranslations: missing } = await buildSeed());
  // useLang() が <html lang> を書きかえるので、テストでは入れ物だけ用意する
  (globalThis as { document?: unknown }).document = { documentElement: {} };
});

/** {name} のような差し込み位置を集める */
function placeholders(s: string): string[] {
  return [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
}

describe("画面の言葉（8言語の辞書）", () => {
  it.each(OTHER_LANGS)("%s：空の訳がなく、差し込み位置 {x} が日本語と同じ", async (lang) => {
    const dict = ((await import(`../src/client/locales/${lang}.ts`)) as { default: Dict }).default;
    const problems: string[] = [];
    for (const [key, source] of Object.entries(ja)) {
      const text = dict[key as keyof Dict];
      if (!text?.trim()) problems.push(`${key}: 空`);
      else if (placeholders(text).join() !== placeholders(source).join()) problems.push(`${key}: ${text}`);
    }
    expect(problems).toEqual([]);
  });
});

describe("データの文の訳", () => {
  it("訳のない文がない（全言語）", () => {
    expect(missing).toEqual([]);
  });

  it("すべての文・品目名に 8 言語の訳がある", () => {
    const byLang = new Map<string, Set<string>>();
    for (const r of tables.translations!) (byLang.get(r.lang!) ?? byLang.set(r.lang!, new Set()).get(r.lang!)!).add(r.source!);
    const sizes = OTHER_LANGS.map((l) => byLang.get(l)?.size ?? 0);
    expect(new Set(sizes).size).toBe(1);
    expect(sizes[0]).toBeGreaterThan(400);
    for (const item of tables.waste_items!) {
      for (const lang of OTHER_LANGS) expect(byLang.get(lang)!.has(item.name!), `${lang} ${item.name}`).toBe(true);
    }
  });

  it("訳で数字（サイズ・時刻・電話番号など）が変わっていない", () => {
    // 単1〜単5 は国によって呼び方が違う（AA など）、「家電4品目」は英語で four と書く
    const exempt = new Set(["乾電池（単1〜単5）"]);
    const problems: string[] = [];
    for (const r of tables.translations!) {
      if (exempt.has(r.source!) || r.source!.startsWith("家電4品目")) continue;
      const numbers = (s: string) => (s.normalize("NFKC").match(/\d+/g) ?? []).map(Number); // 08 と 8 は同じ
      for (const n of numbers(r.source!)) {
        if (!numbers(r.text!).includes(n)) problems.push(`${r.lang} 「${r.source}」→「${r.text}」（${n}）`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("袋や容器に書く言葉（「キケン」など）は日本語のまま残す", () => {
    const marks = ["「ワレモノ」", "「キケン」", "「金属類」", "「まぜるな危険」"];
    const problems: string[] = [];
    for (const r of tables.translations!) {
      for (const m of marks) if (r.source!.includes(m) && !r.text!.includes(m.slice(1, -1))) problems.push(`${r.lang} 「${r.source}」`);
    }
    expect(problems).toEqual([]);
  });
});

/** サーバー（getTranslations）と同じ形の応答を、シードの表から作る */
function response(lang: Lang): TranslationsResponse {
  const out: TranslationsResponse = { lang, text: {}, aliases: {} };
  for (const r of tables.translations!) if (r.lang === lang) out.text[r.source!] = r.text!;
  for (const r of tables.item_aliases!) {
    if (r.lang === lang || r.lang === "en") (out.aliases[r.item_id!] ??= []).push(r.alias!);
  }
  return out;
}

function items(): WasteItem[] {
  return tables.waste_items!.map((i) => ({
    id: i.id!,
    name: i.name!,
    aliases: tables.item_aliases!.filter((a) => a.item_id === i.id && a.lang === "ja").map((a) => a.alias!),
    rules: [],
    official: false,
  }));
}

async function searchIn(lang: Lang, query: string): Promise<string | undefined> {
  expect(await loadDictionary(lang)).toBe(true);
  setContent(response(lang));
  expect(useLang(lang)).toBe(true);
  const hit = searchItems(query, items(), [])[0];
  return hit?.type === "item" ? hit.item.id : undefined;
}

describe("ほかの言語で品目を探す", () => {
  it.each([
    ["en", "battery", "battery"],
    ["en", "fridge", "refrigerator"],
    ["zh-CN", "电池", "battery"],
    ["ko", "프라이팬", "frying-pan"],
    ["vi", "chao", "frying-pan"], // アクセント記号なしで入力しても見つかる
    ["vi", "pin", "battery"],
    ["id", "kardus", "cardboard"],
    ["ne", "ब्याट्री", "battery"],
    ["my", "ဓာတ်ခဲ", "battery"],
    ["ja-easy", "でんち", "battery"],
    ["ko", "battery", "battery"], // どの言語でも英語の名前で探せる
  ] as const)("%s「%s」→ %s", async (lang, query, id) => {
    expect(await searchIn(lang, query)).toBe(id);
  });

  it("品目名と条件の文は、その言語で表示される", async () => {
    await searchIn("en", "x");
    expect(tc("フライパン")).toBe("Frying pan");
    expect(tc("袋に入れて出す")).toBe("Put it in a bag");
    expect(tc("訳のない文")).toBe("訳のない文"); // 訳がなければ日本語のまま
  });
});

describe("日付・時刻の表示", () => {
  it("ビルマ語・ネパール語はブラウザのデータに頼らず、同じ形で出す", async () => {
    await searchIn("my", "x");
    expect(formatDate("2026-12-23")).toBe("ဒီဇင်ဘာ 23 (ဗုဒ္ဓဟူး)");
    expect(formatMonth(2026, 12)).toBe("2026 ဒီဇင်ဘာ");
    expect(new Set(weekdayNames()).size).toBe(7); // 日曜と月曜が同じ字にならない
    await searchIn("ne", "x");
    expect(formatDate("2026-12-23", { year: true })).toBe("2026 डिसेम्बर 23, बुध");
  });
  it("時刻は24時間制（「朝」と「AM」が重ならない）、区切りの記号は言語に合わせる", async () => {
    await searchIn("en", "x");
    expect(t("home.putOut", { time: formatTime("8:30") })).toBe("Put it out by 08:30 in the morning");
    expect(t("format.paren", { text: "x" })).toBe(" (x)");
    await searchIn("zh-CN", "x");
    expect(formatTime("8:30")).toBe("8:30");
    expect(t("format.paren", { text: "x" })).toBe("（x）");
  });
});
