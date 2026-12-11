// ── 自治体・収集日・品目データの読み出し（だれでも見られるデータ）──────────────

import type {
  CategoryInfo,
  DistrictInfo,
  ItemRule,
  Lang,
  TranslationsResponse,
  MunicipalityDetail,
  MunicipalitySummary,
  TownInfo,
  WasteItem,
} from "../shared/api.ts";
import { isKind, KINDS, type Kind } from "../shared/kinds.ts";
import type { CollectionException, CollectionRule } from "../shared/schedule.ts";
import { parseJsonArray } from "./util.ts";

/** 標準ルールの自治体コード */
export const STANDARD = "00000";

interface MuniRow {
  code: string;
  pref_code: string;
  pref_name: string;
  name: string;
  name_kana: string;
  name_en: string;
  data_status: "verified" | "none";
  official_url: string | null;
  oversized_phone: string | null;
  oversized_url: string | null;
  put_out_time: string | null;
  valid_from: string | null;
  valid_to: string | null;
  notes: string;
  sources: string;
}

function toSummary(r: MuniRow): MunicipalitySummary {
  return {
    code: r.code,
    prefCode: r.pref_code,
    prefName: r.pref_name,
    name: r.name,
    kana: r.name_kana,
    en: r.name_en,
    verified: r.data_status === "verified",
  };
}

export async function listMunicipalities(db: D1Database): Promise<MunicipalitySummary[]> {
  const { results } = await db
    .prepare(
      "SELECT code, pref_code, pref_name, name, name_kana, name_en, data_status FROM municipalities ORDER BY code",
    )
    .all<MuniRow>();
  return results.map(toSummary);
}

export async function municipalityExists(db: D1Database, code: string): Promise<boolean> {
  return (await db.prepare("SELECT 1 FROM municipalities WHERE code = ?").bind(code).first()) !== null;
}

export async function districtBelongsTo(db: D1Database, districtId: string, code: string): Promise<boolean> {
  const row = await db
    .prepare("SELECT 1 FROM districts WHERE id = ? AND municipality_code = ?")
    .bind(districtId, code)
    .first();
  return row !== null;
}

const kindOrder = (k: string) => KINDS.indexOf(k as Kind);

export async function getMunicipality(db: D1Database, code: string): Promise<MunicipalityDetail | null> {
  const m = await db.prepare("SELECT * FROM municipalities WHERE code = ?").bind(code).first<MuniRow>();
  if (!m) return null;
  const categoryCode = m.data_status === "verified" ? code : STANDARD;

  const [cats, kmap, dists, rules, exs, towns] = await db.batch([
    db.prepare("SELECT kind, label, note FROM categories WHERE municipality_code = ? ORDER BY sort").bind(categoryCode),
    db.prepare("SELECT from_kind, to_kind FROM kind_map WHERE municipality_code = ?").bind(code),
    db.prepare("SELECT id, name, area_note FROM districts WHERE municipality_code = ? ORDER BY sort").bind(code),
    db
      .prepare(
        `SELECT r.district_id, r.kind, r.pattern, r.weekdays, r.nths, r.label_ja
           FROM collection_rules r JOIN districts d ON d.id = r.district_id
          WHERE d.municipality_code = ?`,
      )
      .bind(code),
    db
      .prepare(
        `SELECT e.district_id, e.date, e.kind, e.action
           FROM collection_exceptions e JOIN districts d ON d.id = e.district_id
          WHERE d.municipality_code = ? ORDER BY e.date`,
      )
      .bind(code),
    db.prepare("SELECT name, kana, district_id, note FROM towns WHERE municipality_code = ? ORDER BY kana, name").bind(code),
  ]);

  const categories: CategoryInfo[] = (cats!.results as Array<{ kind: string; label: string; note: string | null }>)
    .filter((r) => isKind(r.kind))
    .map((r) => ({ kind: r.kind as Kind, label: r.label, note: r.note }));

  const kindMap: Partial<Record<Kind, Kind>> = {};
  for (const r of kmap!.results as Array<{ from_kind: string; to_kind: string }>) {
    if (isKind(r.from_kind) && isKind(r.to_kind)) kindMap[r.from_kind] = r.to_kind;
  }

  const rulesBy = new Map<string, CollectionRule[]>();
  for (const r of rules!.results as Array<{
    district_id: string;
    kind: string;
    pattern: "weekly" | "nth";
    weekdays: string;
    nths: string | null;
    label_ja: string;
  }>) {
    const list = rulesBy.get(r.district_id) ?? [];
    list.push({
      kind: r.kind,
      pattern: r.pattern,
      weekdays: parseJsonArray<number>(r.weekdays),
      ...(r.nths ? { nths: parseJsonArray<number>(r.nths) } : {}),
      label: r.label_ja,
    });
    rulesBy.set(r.district_id, list);
  }

  const exBy = new Map<string, CollectionException[]>();
  for (const r of exs!.results as Array<{ district_id: string; date: string; kind: string; action: "skip" | "add" }>) {
    const list = exBy.get(r.district_id) ?? [];
    list.push({ date: r.date, kind: r.kind, action: r.action });
    exBy.set(r.district_id, list);
  }

  const districts: DistrictInfo[] = (dists!.results as Array<{ id: string; name: string; area_note: string | null }>).map(
    (d) => ({
      id: d.id,
      name: d.name,
      areaNote: d.area_note,
      rules: (rulesBy.get(d.id) ?? []).sort((a, b) => kindOrder(a.kind) - kindOrder(b.kind)),
      exceptions: exBy.get(d.id) ?? [],
    }),
  );

  const townList: TownInfo[] = (
    towns!.results as Array<{ name: string; kana: string; district_id: string; note: string | null }>
  ).map((t) => ({ name: t.name, kana: t.kana, districtId: t.district_id, note: t.note }));

  return {
    ...toSummary(m),
    officialUrl: m.official_url,
    oversizedPhone: m.oversized_phone,
    oversizedUrl: m.oversized_url,
    putOutTime: m.put_out_time,
    validFrom: m.valid_from,
    validTo: m.valid_to,
    notes: parseJsonArray<string>(m.notes),
    sources: parseJsonArray<string>(m.sources),
    categories,
    kindMap,
    districts,
    towns: townList,
  };
}

/**
 * 品目と捨て方。自治体の資料にある品目はそのルールを、ない品目は標準ルールを返す。
 */
export async function getItems(db: D1Database, municipalityCode: string | null): Promise<WasteItem[]> {
  const code = municipalityCode ?? STANDARD;
  const [items, aliases, rules] = await db.batch([
    db.prepare("SELECT id, name FROM waste_items ORDER BY sort"),
    db.prepare("SELECT item_id, alias FROM item_aliases WHERE lang = 'ja'"),
    db
      .prepare(
        `SELECT item_id, municipality_code, kind, condition, notes FROM item_rules
          WHERE municipality_code IN (?, ?) ORDER BY item_id, municipality_code, seq`,
      )
      .bind(STANDARD, code),
  ]);

  const aliasBy = new Map<string, string[]>();
  for (const a of aliases!.results as Array<{ item_id: string; alias: string }>) {
    const list = aliasBy.get(a.item_id) ?? [];
    list.push(a.alias);
    aliasBy.set(a.item_id, list);
  }

  const standardBy = new Map<string, ItemRule[]>();
  const localBy = new Map<string, ItemRule[]>();
  for (const r of rules!.results as Array<{
    item_id: string;
    municipality_code: string;
    kind: string;
    condition: string;
    notes: string;
  }>) {
    if (!isKind(r.kind)) continue;
    const target = r.municipality_code === STANDARD ? standardBy : localBy;
    const list = target.get(r.item_id) ?? [];
    list.push({ kind: r.kind, condition: r.condition, notes: parseJsonArray<string>(r.notes) });
    target.set(r.item_id, list);
  }

  const isStandard = code === STANDARD;
  return (items!.results as Array<{ id: string; name: string }>).map((it) => {
    const local = isStandard ? undefined : localBy.get(it.id);
    return {
      id: it.id,
      name: it.name,
      aliases: aliasBy.get(it.id) ?? [],
      rules: local ?? standardBy.get(it.id) ?? [],
      official: local !== undefined,
    };
  });
}

/** データの文の翻訳（日本語の原文 → 訳）と、品目の別名（その言語と英語） */
export async function getTranslations(db: D1Database, lang: Lang): Promise<TranslationsResponse> {
  const [text, aliases] = await db.batch([
    db.prepare("SELECT source, text FROM translations WHERE lang = ?").bind(lang),
    db.prepare("SELECT item_id, alias FROM item_aliases WHERE lang IN (?, 'en') ORDER BY item_id, lang").bind(lang),
  ]);
  const out: TranslationsResponse = { lang, text: {}, aliases: {} };
  for (const r of text!.results as Array<{ source: string; text: string }>) out.text[r.source] = r.text;
  for (const r of aliases!.results as Array<{ item_id: string; alias: string }>) (out.aliases[r.item_id] ??= []).push(r.alias);
  return out;
}
