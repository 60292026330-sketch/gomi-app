// ── data/ の元データを読み込み、検査して、D1 に入れる行データを作る ─────────────
// 「写し間違い・書き間違い」をここで機械的に見つける。問題があれば例外で止める。
// build-seed.mjs（SQL出力）と tests/seed.test.ts（自動テスト）の両方から使う。

import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import items from "../data/items.mjs";
import { MUNICIPALITIES, PREFECTURES } from "../data/municipalities.mjs";
import { ITEM_NAMES, TEXTS } from "../data/translations/index.mjs";
import { LANGS } from "../src/shared/api.ts";
import { GENERIC_LABEL_JA, KINDS } from "../src/shared/kinds.ts";
import { parseRuleJa } from "../src/shared/notation.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
/** 標準ルール（未対応の自治体・自治体データにない品目）に使う自治体コード */
export const STANDARD = "00000";

const YMD = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(s) {
  if (!YMD.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** "青島{1-6}丁目|あおしま{1-6}ちょうめ|minami-a|備考" → 6行に展開 */
export function expandTownLine(line) {
  const [name = "", kana = "", key = "", note = ""] = line.split("|").map((s) => s.trim());
  const re = /\{(\d+)-(\d+)\}/;
  const m = re.exec(name);
  if (!m) return [{ name, kana, key, note }];
  const km = re.exec(kana);
  if (!km || km[0] !== m[0]) throw new Error(`町名とよみの {n-m} が一致しません: ${line}`);
  const rows = [];
  for (let i = Number(m[1]); i <= Number(m[2]); i++) {
    rows.push({ name: name.replace(re, String(i)), kana: kana.replace(re, String(i)), key, note });
  }
  return rows;
}

export async function loadMunicipalityDetails() {
  const dir = join(ROOT, "data", "municipalities");
  const files = readdirSync(dir).filter((f) => f.endsWith(".mjs")).sort();
  const details = [];
  for (const f of files) {
    const mod = await import(pathToFileURL(join(dir, f)).href);
    details.push(mod.default);
  }
  return details;
}

/**
 * すべての表の行を作る。
 * @returns {Promise<{ tables: Record<string, Record<string, unknown>[]>, warnings: string[] }>}
 */
export async function buildSeed() {
  const errors = [];
  const warnings = [];
  const err = (msg) => errors.push(msg);
  const isKind = (k) => KINDS.includes(k);

  const tables = {
    municipalities: [],
    categories: [],
    kind_map: [],
    districts: [],
    collection_rules: [],
    collection_exceptions: [],
    towns: [],
    waste_items: [],
    item_aliases: [],
    item_rules: [],
    translations: [],
  };
  /** 翻訳が必要な日本語の文（品目名以外）→ どこで使われているか */
  const needText = new Map();
  const need = (text, where) => {
    if (text && !needText.has(text)) needText.set(text, where);
  };

  // ── 品目（標準ルール）──
  const itemIds = new Set();
  items.forEach((it, i) => {
    if (!/^[a-z0-9-]+$/.test(it.id)) err(`品目IDの形式: ${it.id}`);
    if (itemIds.has(it.id)) err(`品目IDの重複: ${it.id}`);
    itemIds.add(it.id);
    tables.waste_items.push({ id: it.id, name: it.name, sort: i });
    const aliases = new Set([it.name, ...it.aliases].map((a) => a.trim()).filter(Boolean));
    for (const alias of aliases) tables.item_aliases.push({ item_id: it.id, lang: "ja", alias });
    if (!it.rules?.length) err(`${it.id}: ルールがありません`);
  });

  let ruleId = 1;
  const pushRules = (code, itemId, rules) => {
    rules.forEach((r, seq) => {
      need(r.condition, `${code}/${itemId}`);
      for (const n of r.notes ?? []) need(n, `${code}/${itemId}`);
      if (!isKind(r.kind)) err(`${code}/${itemId}: 不明な種類 ${r.kind}`);
      if (!Array.isArray(r.notes)) err(`${code}/${itemId}: notes は配列にしてください`);
      tables.item_rules.push({
        id: ruleId++,
        item_id: itemId,
        municipality_code: code,
        seq,
        kind: r.kind,
        condition: r.condition ?? "",
        notes: JSON.stringify(r.notes ?? []),
      });
    });
  };
  for (const it of items) pushRules(STANDARD, it.id, it.rules);

  // ── 標準の区分 ──
  KINDS.forEach((kind, i) => {
    tables.categories.push({ municipality_code: STANDARD, kind, label: GENERIC_LABEL_JA[kind], note: null, sort: i });
  });

  // ── 自治体 ──
  const prefByCode = new Map(PREFECTURES.map((p) => [p.code, p]));
  const details = new Map();
  for (const d of await loadMunicipalityDetails()) {
    if (details.has(d.code)) err(`自治体データの重複: ${d.code}`);
    details.set(d.code, d);
  }

  const muniCodes = new Set();
  for (const [code, name, kana, en] of MUNICIPALITIES) {
    if (!/^\d{5}$/.test(code)) err(`自治体コードの形式: ${code}`);
    if (muniCodes.has(code)) err(`自治体コードの重複: ${code}`);
    muniCodes.add(code);
    const pref = prefByCode.get(code.slice(0, 2));
    if (!pref) err(`都道府県が見つかりません: ${code}`);
    const d = details.get(code);
    for (const n of d?.notes ?? []) need(n, `${code}/notes`);
    tables.municipalities.push({
      code,
      pref_code: code.slice(0, 2),
      pref_name: pref?.name ?? "",
      name,
      name_kana: kana,
      name_en: en,
      data_status: d ? "verified" : "none",
      official_url: d?.officialUrl ?? null,
      oversized_phone: d?.oversizedPhone ?? null,
      oversized_url: d?.oversizedUrl ?? null,
      put_out_time: d?.putOutTime ?? null,
      valid_from: d?.validFrom ?? null,
      valid_to: d?.validTo ?? null,
      notes: JSON.stringify(d?.notes ?? []),
      sources: JSON.stringify(d?.sources ?? []),
    });
  }
  for (const code of details.keys()) {
    if (!muniCodes.has(code)) err(`自治体一覧にないコードのデータ: ${code}`);
  }

  // ── 自治体ごとの詳細データ ──
  for (const d of details.values()) {
    const code = d.code;
    const catKinds = new Set();
    d.categories.forEach((c, i) => {
      if (!isKind(c.kind)) err(`${code}: 区分の種類が不明 ${c.kind}`);
      if (catKinds.has(c.kind)) err(`${code}: 区分の重複 ${c.kind}`);
      catKinds.add(c.kind);
      tables.categories.push({ municipality_code: code, kind: c.kind, label: c.label, note: c.note || null, sort: i });
      need(c.note, `${code}/区分 ${c.kind}`);
    });
    const kindMap = d.kindMap ?? {};
    for (const [from, to] of Object.entries(kindMap)) {
      if (!isKind(from) || !isKind(to)) err(`${code}: kindMap が不明 ${from}→${to}`);
      if (catKinds.has(from)) err(`${code}: kindMap の ${from} は区分にあります`);
      if (!catKinds.has(to)) err(`${code}: kindMap の行き先 ${to} が区分にありません`);
      tables.kind_map.push({ municipality_code: code, from_kind: from, to_kind: to });
    }
    const resolve = (k) => kindMap[k] ?? k;

    // 収集地区
    const districtKeys = new Set();
    d.districts.forEach((dist, i) => {
      if (!/^[a-z0-9-]+$/.test(dist.key)) err(`${code}: 地区キーの形式 ${dist.key}`);
      if (districtKeys.has(dist.key)) err(`${code}: 地区キーの重複 ${dist.key}`);
      districtKeys.add(dist.key);
      const id = `${code}-${dist.key}`;
      tables.districts.push({ id, municipality_code: code, name: dist.name, area_note: dist.area || null, sort: i });

      for (const [kind, text] of Object.entries(dist.rules)) {
        if (!isKind(kind)) err(`${id}: 収集日の種類が不明 ${kind}`);
        if (!catKinds.has(kind)) err(`${id}: ${kind} は区分にありません`);
        try {
          const r = parseRuleJa(kind, text);
          tables.collection_rules.push({
            district_id: id,
            kind,
            pattern: r.pattern,
            weekdays: JSON.stringify(r.weekdays),
            nths: r.nths ? JSON.stringify(r.nths) : null,
            label_ja: r.label,
          });
        } catch (e) {
          err(`${id}/${kind}: ${e.message}`);
        }
      }

      const exKeys = new Set();
      for (const [date, kind, action] of dist.exceptions ?? []) {
        if (!isValidDate(date)) err(`${id}: 日付が不正 ${date}`);
        if (kind !== "*" && !isKind(kind)) err(`${id}: 例外の種類が不明 ${kind}`);
        if (action !== "skip" && action !== "add") err(`${id}: 例外の動作が不明 ${action}`);
        if (d.validFrom && date < d.validFrom) err(`${id}: ${date} は有効期間より前`);
        if (d.validTo && date > d.validTo) err(`${id}: ${date} は有効期間より後`);
        const k = `${date}|${kind}`;
        if (exKeys.has(k)) err(`${id}: 例外の重複 ${k}`);
        exKeys.add(k);
        tables.collection_exceptions.push({ district_id: id, date, kind, action });
      }
    });

    // 町名 → 地区
    const townKeys = new Set();
    const lines = String(d.towns ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#"));
    for (const line of lines) {
      let rows;
      try {
        rows = expandTownLine(line);
      } catch (e) {
        err(`${code}: ${e.message}`);
        continue;
      }
      for (const t of rows) {
        if (!t.name || !t.kana || !t.key) err(`${code}: 町名の行が不完全 ${line}`);
        if (!districtKeys.has(t.key)) err(`${code}: 町名 ${t.name} の地区キー ${t.key} がありません`);
        const k = `${t.name}|${t.key}`;
        if (townKeys.has(k)) err(`${code}: 町名の重複 ${k}`);
        townKeys.add(k);
        tables.towns.push({
          municipality_code: code,
          name: t.name,
          kana: t.kana,
          district_id: `${code}-${t.key}`,
          note: t.note || null,
        });
      }
    }

    // 品目ルールの上書き
    for (const [itemId, rules] of Object.entries(d.itemRules ?? {})) {
      if (!itemIds.has(itemId)) {
        err(`${code}: 品目 ${itemId} が品目データにありません`);
        continue;
      }
      for (const r of rules) {
        if (!catKinds.has(resolve(r.kind))) err(`${code}/${itemId}: ${r.kind} はこの自治体の区分にありません`);
      }
      pushRules(code, itemId, rules);
    }

    // 標準ルールの種類が、この自治体の区分で表示できるか
    const missing = new Set();
    for (const it of items) {
      if (d.itemRules?.[it.id]) continue;
      for (const r of it.rules) if (!catKinds.has(resolve(r.kind))) missing.add(r.kind);
    }
    for (const k of missing) warnings.push(`${code}: 標準ルールの種類 ${k} に対応する区分がありません（標準の名前で表示）`);
  }

  // ── 翻訳（data/translations/）──
  const OTHER_LANGS = LANGS.filter((l) => l !== "ja");
  const missing = [];
  const trBy = new Map(); // "lang\0原文" → 訳
  const putTr = (lang, source, text, where) => {
    const k = `${lang}\0${source}`;
    const prev = trBy.get(k);
    if (prev !== undefined && prev !== text) err(`翻訳の食い違い（${lang}）「${source}」: 「${prev}」と「${text}」（${where}）`);
    if (prev === undefined) {
      trBy.set(k, text);
      tables.translations.push({ lang, source, text });
    }
  };
  const checkLangs = (entry, label) => {
    for (const l of Object.keys(entry)) if (!OTHER_LANGS.includes(l)) err(`翻訳の言語コードが不正: ${l}（${label}）`);
    for (const l of OTHER_LANGS) if (entry[l] === undefined) missing.push(`${l}: ${label}`);
  };
  for (const it of items) {
    const entry = ITEM_NAMES[it.id];
    if (!entry) {
      for (const l of OTHER_LANGS) missing.push(`${l}: 品目 ${it.id}`);
      continue;
    }
    checkLangs(entry, `品目 ${it.id}`);
    for (const [lang, names] of Object.entries(entry)) {
      if (!Array.isArray(names) || !names.length || names.some((n) => typeof n !== "string" || !n.trim())) {
        err(`品目 ${it.id} の ${lang}: 名前の配列が空・不正です`);
        continue;
      }
      putTr(lang, it.name, names[0].trim(), `品目 ${it.id}`);
      for (const alias of new Set(names.map((n) => n.trim()))) tables.item_aliases.push({ item_id: it.id, lang, alias });
    }
  }
  for (const id of Object.keys(ITEM_NAMES)) if (!itemIds.has(id)) warnings.push(`翻訳だけある品目: ${id}`);
  for (const [source, where] of needText) {
    const entry = TEXTS[source];
    if (!entry) {
      for (const l of OTHER_LANGS) missing.push(`${l}: 「${source}」（${where}）`);
      continue;
    }
    checkLangs(entry, `「${source}」`);
    for (const [lang, text] of Object.entries(entry)) {
      if (typeof text !== "string" || !text.trim()) err(`「${source}」の ${lang} の訳が空です`);
      else putTr(lang, source, text.trim(), where);
    }
  }
  for (const source of Object.keys(TEXTS)) if (!needText.has(source)) warnings.push(`使われていない翻訳: 「${source}」`);

  if (errors.length) {
    throw new Error(`データに問題があります（${errors.length}件）:\n- ${errors.join("\n- ")}`);
  }
  return { tables, warnings, missingTranslations: missing, textSources: [...needText.keys()] };
}
