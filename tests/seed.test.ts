// 元データ（data/）を公式資料と照らし合わせるテスト
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error -- JavaScript のスクリプト（型定義なし）
import { buildSeed, expandTownLine } from "../scripts/seed-data.mjs";
import { kindsOn, type CollectionException, type CollectionRule } from "../src/shared/schedule.ts";

type Row = Record<string, unknown>;
let tables: Record<string, Row[]>;

beforeAll(async () => {
  ({ tables } = await buildSeed());
});

function rulesOf(districtId: string): CollectionRule[] {
  return tables
    .collection_rules!.filter((r) => r.district_id === districtId)
    .map((r) => ({
      kind: r.kind as string,
      pattern: r.pattern as "weekly" | "nth",
      weekdays: JSON.parse(r.weekdays as string),
      nths: r.nths ? JSON.parse(r.nths as string) : undefined,
    }));
}

function exceptionsOf(districtId: string): CollectionException[] {
  return tables
    .collection_exceptions!.filter((r) => r.district_id === districtId)
    .map((r) => ({ date: r.date as string, kind: r.kind as string, action: r.action as "skip" | "add" }));
}

function on(districtId: string, date: string): string[] {
  return kindsOn(date, rulesOf(districtId), exceptionsOf(districtId), []).sort();
}

function townDistricts(code: string, name: string): string[] {
  return tables
    .towns!.filter((t) => t.municipality_code === code && t.name === name)
    .map((t) => t.district_id as string)
    .sort();
}

describe("自治体の一覧", () => {
  it("宮崎県26・東京都62 の 88 自治体", () => {
    const m = tables.municipalities!;
    expect(m).toHaveLength(88);
    expect(m.filter((r) => r.pref_code === "45")).toHaveLength(26);
    expect(m.filter((r) => r.pref_code === "13")).toHaveLength(62);
  });
  it("公式資料で確認済みは宮崎市・延岡市・目黒区", () => {
    const verified = tables.municipalities!.filter((r) => r.data_status === "verified").map((r) => r.code);
    expect(verified.sort()).toEqual(["13110", "45201", "45203"]);
  });
});

describe("町名の展開", () => {
  it("{1-3} を展開する", () => {
    expect(expandTownLine("清水{1-3}丁目|しみず{1-3}ちょうめ|kita-a").map((r: Row) => r.name)).toEqual([
      "清水1丁目",
      "清水2丁目",
      "清水3丁目",
    ]);
  });
  it("町名とよみの範囲が違うとエラー", () => {
    expect(() => expandTownLine("清水{1-3}丁目|しみず{1-2}ちょうめ|kita-a")).toThrow();
  });
});

describe("宮崎市（令和8年度）", () => {
  it("町名一覧は 332 行（公式の一覧表と同じ）", () => {
    expect(tables.towns!.filter((t) => t.municipality_code === "45201")).toHaveLength(332);
  });
  it("町名から地区がわかる", () => {
    expect(townDistricts("45201", "青島1丁目")).toEqual(["45201-minami-a"]);
    expect(townDistricts("45201", "和知川原3丁目")).toEqual(["45201-kita-a"]);
    expect(townDistricts("45201", "橘通東3丁目")).toEqual(["45201-kita-b"]);
    // 国道で分かれる町は2つの地区の候補が出る
    expect(townDistricts("45201", "大坪町")).toEqual(["45201-minami-a", "45201-minami-b"]);
  });
  it("北A：2026年4月のカレンダーと一致", () => {
    const id = "45201-kita-a";
    expect(on(id, "2026-04-01")).toEqual(["metal", "unburnable"]); // 第1水
    expect(on(id, "2026-04-02")).toEqual(["burnable"]); // 木
    expect(on(id, "2026-04-03")).toEqual(["plastic", "resource"]); // 金（第1金）
    expect(on(id, "2026-04-07")).toEqual(["pet_bottle"]); // 第1火
    expect(on(id, "2026-04-14")).toEqual(["can_bottle"]); // 第2火
    expect(on(id, "2026-04-15")).toEqual(["hazardous"]); // 第3水
  });
  it("第5金曜日は古紙・古布がない", () => {
    expect(on("45201-kita-a", "2026-05-29")).toEqual(["plastic"]);
  });
  it("年末年始の休みと振替", () => {
    expect(on("45201-kita-a", "2026-12-31")).toEqual([]);
    expect(on("45201-kita-a", "2027-01-01")).toEqual([]);
    expect(on("45201-kita-a", "2027-01-29")).toEqual(["plastic", "resource"]); // 第5金に振替
    expect(on("45201-sadowara-n", "2027-01-29")).toEqual(["pet_bottle"]);
    expect(on("45201-minami-a", "2026-12-30")).toEqual([]);
  });
  it("石坂地区は第1月曜日にすべて収集", () => {
    const all = on("45201-kiyotake-ishizaka", "2026-04-06");
    expect(all).toHaveLength(8);
    expect(on("45201-kiyotake-ishizaka", "2026-04-13")).toEqual([]);
  });
  it("フライパンは金属類（市の分け方）", () => {
    const r = tables.item_rules!.filter((x) => x.municipality_code === "45201" && x.item_id === "frying-pan");
    expect(r[0]!.kind).toBe("metal");
  });
});

describe("目黒区", () => {
  it("44地区・88町丁目", () => {
    expect(tables.districts!.filter((d) => d.municipality_code === "13110")).toHaveLength(44);
    expect(tables.towns!.filter((t) => t.municipality_code === "13110")).toHaveLength(88);
  });
  it("青葉台2丁目は青葉台1〜3丁目の地区", () => {
    expect(townDistricts("13110", "青葉台2丁目")).toEqual(["13110-aobadai-1"]);
  });
  it("青葉台1〜3丁目：燃やさないは第1・3土、水銀製品は第3土だけ", () => {
    const id = "13110-aobadai-1";
    expect(on(id, "2026-12-05")).toEqual(["unburnable"]);
    expect(on(id, "2026-12-19")).toEqual(["hazardous", "unburnable"]);
    expect(on(id, "2026-12-03")).toEqual(["can_bottle", "pet_bottle", "plastic"]); // 資源は木
    expect(on(id, "2026-12-01")).toEqual(["burnable"]);
  });
  it("1月1日・2日は休み", () => {
    expect(on("13110-meguro-3", "2027-01-02")).toEqual([]);
  });
  it("金属類は燃やさないごみとして案内する", () => {
    expect(tables.kind_map).toContainEqual({ municipality_code: "13110", from_kind: "metal", to_kind: "unburnable" });
  });
});

describe("延岡市（令和8年）", () => {
  const N = (key: string) => `45203-${key}`;
  it("23地区・177町名", () => {
    expect(tables.districts!.filter((d) => d.municipality_code === "45203")).toHaveLength(23);
    expect(tables.towns!.filter((t) => t.municipality_code === "45203")).toHaveLength(177);
  });
  it("町名から地区がわかる（ニュータウンなどで分かれる町は候補が2つ）", () => {
    expect(townDistricts("45203", "中の瀬町")).toEqual([N("old-1")]);
    expect(townDistricts("45203", "山下町")).toEqual([N("old-2"), N("old-3")]);
    expect(townDistricts("45203", "岡富町")).toEqual([N("old-2"), N("old-3")]);
    expect(townDistricts("45203", "北方町曽木")).toEqual([N("kitakata-1")]);
    expect(townDistricts("45203", "北浦町古江")).toEqual([N("kitaura")]);
    expect(townDistricts("45203", "北川町")).toHaveLength(5);
  });
  it("2026年の毎日が、23枚のカレンダーと一致する", () => {
    const fx = JSON.parse(readFileSync(new URL("./fixtures/nobeoka-2026-calendar.json", import.meta.url), "utf8"));
    const BITS: [number, string][] = [[1, "burnable"], [2, "unburnable"], [4, "can_bottle"], [8, "plastic"], [16, "resource"]];
    const CH = "0123456789abcdefghijklmnopqrstuv";
    const mismatches: string[] = [];
    for (const [key, days] of Object.entries(fx.districts as Record<string, string>)) {
      expect(days).toHaveLength(365);
      for (let i = 0; i < 365; i++) {
        const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
        const v = CH.indexOf(days[i]!);
        const expected = BITS.filter(([b]) => v & b).map(([, k]) => k).sort();
        const actual = on(N(key), date);
        if (expected.join() !== actual.join()) mismatches.push(`${key} ${date}: ${actual} ≠ ${expected}`);
      }
    }
    expect(mismatches).toEqual([]);
  });
  it("祝日の振替：③は9/22（祝日）のびん・缶と古紙・古布を9/29に収集", () => {
    expect(on(N("old-3"), "2026-09-22")).toEqual([]);
    expect(on(N("old-3"), "2026-09-29")).toEqual(["can_bottle", "resource"]);
  });
  it("北浦町は祝日の燃やすごみが休み", () => {
    expect(on(N("kitaura"), "2026-01-12")).toEqual([]);
    expect(on(N("kitaura"), "2026-01-14")).toEqual(["burnable"]);
  });
  it("北方町④は毎週月曜に燃やすごみ・燃やさないごみ・びん缶・ペットプラ", () => {
    expect(on(N("kitakata-4"), "2026-12-14")).toEqual(["burnable", "can_bottle", "plastic", "unburnable"]);
  });
  it("有効期間（2026年）の外は予測しない", () => {
    expect(on(N("old-1"), "2026-12-28")).toEqual(["burnable"]);
    const municipality = tables.municipalities!.find((m) => m.code === "45203")!;
    expect(municipality.valid_to).toBe("2026-12-31");
  });
  it("ペットボトルはプラスチック製容器包装、電池などは燃やさないごみとして案内する", () => {
    const map = tables.kind_map!.filter((r) => r.municipality_code === "45203");
    expect(map).toContainEqual({ municipality_code: "45203", from_kind: "pet_bottle", to_kind: "plastic" });
    expect(map).toContainEqual({ municipality_code: "45203", from_kind: "hazardous", to_kind: "unburnable" });
  });
});

describe("品目データ", () => {
  it("75品目すべてにルールがある", () => {
    expect(tables.waste_items).toHaveLength(75);
    const withRules = new Set(tables.item_rules!.filter((r) => r.municipality_code === "00000").map((r) => r.item_id));
    expect(withRules.size).toBe(75);
  });
  it("家電4品目は家電リサイクル", () => {
    for (const id of ["tv", "refrigerator", "washing-machine", "air-conditioner"]) {
      const r = tables.item_rules!.find((x) => x.municipality_code === "00000" && x.item_id === id);
      expect(r!.kind).toBe("appliance");
    }
  });
});
