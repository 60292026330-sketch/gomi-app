// 町名から地区を探す（matchTowns）のテスト。延岡市・宮崎市の実データを使う
import { beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error -- JavaScript のスクリプト（型定義なし）
import { buildSeed } from "../scripts/seed-data.mjs";
import { matchTowns } from "../src/client/geo.ts";
import type { TownInfo } from "../src/shared/api.ts";

let towns: Record<string, TownInfo[]>;

beforeAll(async () => {
  const { tables } = await buildSeed();
  towns = {};
  for (const t of tables.towns as Record<string, string | null>[]) {
    (towns[t.municipality_code!] ??= []).push({
      name: t.name!,
      kana: t.kana!,
      districtId: t.district_id!,
      note: t.note ?? null,
    });
  }
});

const ids = (q: string, code: string) => [...new Set(matchTowns(q, towns[code]!).map((t) => t.districtId))].sort();

describe("matchTowns", () => {
  it("完全一致・前方一致・よみ", () => {
    expect(ids("中の瀬町", "45203")).toEqual(["45203-old-1"]);
    expect(ids("なかのせ", "45203")).toEqual(["45203-old-1"]);
    expect(ids("青島三丁目", "45201")).toEqual(["45201-minami-a"]);
  });
  it("ヶ/ケ・祗/祇 の違いを吸収する", () => {
    expect(ids("桜ヶ丘", "45203")).toEqual(["45203-old-2"]);
    expect(ids("祗園町", "45203")).toEqual(["45203-old-3"]);
  });
  it("部分一致：大字だけ・備考の地区名でも見つかる", () => {
    expect(ids("曽木", "45203")).toEqual(["45203-kitakata-1"]);
    expect(ids("下塚", "45203")).toEqual(["45203-kitagawa-1"]);
    expect(ids("グリーンヒルあさひ台", "45203")).toEqual(["45203-old-2", "45203-old-3"]);
  });
  it("位置情報の細かい町名は、先頭が合う町名にしぼる", () => {
    expect(ids("北川町長井", "45203")).toHaveLength(5);
    expect(ids("北方町曽木", "45203")).toEqual(["45203-kitakata-1"]);
  });
  it("1文字だけでは部分一致しない", () => {
    expect(matchTowns("町", towns["45203"]!)).toEqual([]);
  });
});
