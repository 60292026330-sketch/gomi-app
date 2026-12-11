// ── 現在地・郵便番号から地域を探す ──────────────────────────────────────────
// 位置情報や郵便番号は、このアプリのサーバーには送らない。
// ブラウザから直接、公的・公開のサービスに問い合わせる。
//   ・現在地 → 国土地理院「逆ジオコーダー」（緯度経度 → 市区町村コード・町名）
//   ・郵便番号 → zipcloud（郵便番号 → 住所）

import type { MunicipalitySummary, TownInfo } from "../shared/api.ts";
import { normalize } from "./search.ts";

export interface FoundPlace {
  municipalityCode: string;
  /** 町名（例: 橘通東三丁目 / 橘通東）。わからなければ空 */
  town: string;
}

function getPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("no geolocation"));
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 15000,
      maximumAge: 5 * 60 * 1000,
    });
  });
}

export async function findByLocation(): Promise<FoundPlace> {
  const pos = await getPosition();
  const { latitude, longitude } = pos.coords;
  const url = `https://mreversegeocoder.gsi.go.jp/reverse-geocoder/LonLatToAddress?lat=${latitude.toFixed(6)}&lon=${longitude.toFixed(6)}`;
  const res = await fetch(url, { referrerPolicy: "no-referrer", credentials: "omit" });
  if (!res.ok) throw new Error("reverse geocoder error");
  const data = (await res.json()) as { results?: { muniCd?: string; lv01Nm?: string } };
  const code = data.results?.muniCd?.padStart(5, "0");
  if (!code) throw new Error("not found");
  const town = data.results?.lv01Nm && data.results.lv01Nm !== "－" ? data.results.lv01Nm : "";
  return { municipalityCode: code, town };
}

export async function findByZip(zip: string, municipalities: MunicipalitySummary[]): Promise<FoundPlace | null> {
  const z = zip.normalize("NFKC").replace(/[^0-9]/g, "");
  if (z.length !== 7) return null;
  const res = await fetch(`https://zipcloud.ibsnet.co.jp/api/search?zipcode=${z}`, {
    referrerPolicy: "no-referrer",
    credentials: "omit",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    results?: Array<{ address1: string; address2: string; address3: string; prefcode: string }> | null;
  };
  const r = data.results?.[0];
  if (!r) return null;
  // address2 は「東臼杵郡門川町」のように郡名が付くことがあるので、末尾で比べる
  const muni = municipalities.find((m) => m.prefCode === r.prefcode.padStart(2, "0") && r.address2.endsWith(m.name));
  if (!muni) return { municipalityCode: "", town: "" };
  return { municipalityCode: muni.code, town: r.address3 };
}

const KANJI_DIGITS: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

function kanjiToNumber(s: string): number | null {
  if (s === "十") return 10;
  const m = /^([一二三四五六七八九])?(十)?([一二三四五六七八九])?$/.exec(s);
  if (!m) return null;
  const tens = m[2] ? (m[1] ? KANJI_DIGITS[m[1]]! : 1) : 0;
  const ones = m[3] ? KANJI_DIGITS[m[3]]! : m[2] ? 0 : m[1] ? KANJI_DIGITS[m[1]]! : 0;
  return tens * 10 + ones;
}

/** 「三丁目」→「3丁目」、ケ/ヶ・祗/祇 の違いをそろえる */
export function normalizeTown(s: string): string {
  const replaced = s
    .normalize("NFKC")
    .replace(/([一二三四五六七八九十]+)丁目/g, (all, k: string) => {
      const n = kanjiToNumber(k);
      return n === null ? all : `${n}丁目`;
    })
    .replace(/[ヶケが]/g, "ケ")
    .replace(/祗/g, "祇");
  return normalize(replaced);
}

/**
 * 町名の候補。
 * 1. 完全一致があればそれだけ
 * 2. 町名・よみの前方一致
 * 3. 町名・備考の部分一致（例：「曽木」→ 北方町曽木、「下塚」→ 北川町の備考）
 * 4. 位置情報などで細かい町名が来たとき（例：「北川町長井」）は、その先頭に合ういちばん長い町名
 */
export function matchTowns(query: string, towns: TownInfo[]): TownInfo[] {
  const q = normalizeTown(query);
  if (!q) return [];
  const name = (t: TownInfo) => normalizeTown(t.name);
  const exact = towns.filter((t) => name(t) === q);
  if (exact.length) return exact;
  const byName = towns.filter((t) => name(t).startsWith(q));
  const byKana = towns.filter((t) => normalize(t.kana).startsWith(normalize(query)) && !byName.includes(t));
  if (byName.length || byKana.length) return [...byName, ...byKana];
  if (q.length >= 2) {
    const partial = towns.filter((t) => name(t).includes(q) || (t.note !== null && normalizeTown(t.note).includes(q)));
    if (partial.length) return partial;
  }
  const heads = towns.filter((t) => q.startsWith(name(t)));
  const longest = Math.max(0, ...heads.map((t) => name(t).length));
  return heads.filter((t) => name(t).length === longest);
}
