import { describe, expect, it } from "vitest";
import { parseRuleJa } from "../src/shared/notation.ts";
import {
  expandRange,
  kindsOn,
  nextCollectionDate,
  nthWeekdayOfMonth,
  todayInJapan,
  weekdayOf,
  type CollectionException,
} from "../src/shared/schedule.ts";

describe("parseRuleJa（自治体の表記をデータに変換）", () => {
  it("毎週の曜日", () => {
    expect(parseRuleJa("burnable", "月・木")).toMatchObject({ pattern: "weekly", weekdays: [1, 4] });
    expect(parseRuleJa("plastic", "金")).toMatchObject({ pattern: "weekly", weekdays: [5] });
    expect(parseRuleJa("burnable", "火曜日・金曜日")).toMatchObject({ pattern: "weekly", weekdays: [2, 5] });
  });
  it("第n曜日", () => {
    expect(parseRuleJa("unburnable", "第1水")).toMatchObject({ pattern: "nth", weekdays: [3], nths: [1] });
    expect(parseRuleJa("pet_bottle", "第1・3火")).toMatchObject({ pattern: "nth", weekdays: [2], nths: [1, 3] });
    expect(parseRuleJa("resource", "第1〜4金")).toMatchObject({ pattern: "nth", weekdays: [5], nths: [1, 2, 3, 4] });
    expect(parseRuleJa("unburnable", "第１・第３土曜日")).toMatchObject({ weekdays: [6], nths: [1, 3] });
  });
  it("読めない表記はエラーにする（間違ったデータを入れない）", () => {
    expect(() => parseRuleJa("burnable", "隔週")).toThrow();
    expect(() => parseRuleJa("burnable", "第6月")).toThrow();
  });
});

describe("曜日と第n週の計算", () => {
  it("曜日", () => {
    expect(weekdayOf("2026-08-01")).toBe(6); // 土
    expect(weekdayOf("2026-12-09")).toBe(3); // 水
  });
  it("第n○曜日は「その月で何回目のその曜日か」で数える", () => {
    // 2026年8月は1日が土曜日。旧バージョンは「カレンダーの行」で数えていたため、
    // 8/7(金)を第2金曜と誤判定していた。
    expect(nthWeekdayOfMonth("2026-08-07")).toBe(1);
    expect(nthWeekdayOfMonth("2026-08-14")).toBe(2);
    expect(nthWeekdayOfMonth("2026-08-28")).toBe(4);
  });
  it("第2・4金曜は 8/14 と 8/28（旧バージョンでは 8/7・8/21 と表示されていた）", () => {
    const rules = [parseRuleJa("unburnable", "第2・4金")];
    const days = expandRange("2026-08-01", "2026-08-31", rules).map((d) => d.date);
    expect(days).toEqual(["2026-08-14", "2026-08-28"]);
  });
});

describe("宮崎市 北A地区（令和8年度 公式カレンダーと照合）", () => {
  const rules = [
    parseRuleJa("burnable", "月・木"),
    parseRuleJa("unburnable", "第1水"),
    parseRuleJa("metal", "第1水"),
    parseRuleJa("plastic", "金"),
    parseRuleJa("pet_bottle", "第1・3火"),
    parseRuleJa("can_bottle", "第2・4火"),
    parseRuleJa("hazardous", "第3水"),
    parseRuleJa("resource", "第1〜4金"),
  ];
  const exceptions: CollectionException[] = [
    { date: "2026-12-31", kind: "burnable", action: "skip" },
    { date: "2027-01-01", kind: "*", action: "skip" },
    { date: "2027-01-29", kind: "resource", action: "add" },
  ];

  it("2026年4月の各収集日", () => {
    expect(kindsOn("2026-04-01", rules).sort()).toEqual(["metal", "unburnable"]);
    expect(kindsOn("2026-04-03", rules).sort()).toEqual(["plastic", "resource"]);
    expect(kindsOn("2026-04-07", rules)).toEqual(["pet_bottle"]);
    expect(kindsOn("2026-04-14", rules)).toEqual(["can_bottle"]);
    expect(kindsOn("2026-04-15", rules)).toEqual(["hazardous"]);
  });
  it("第5金曜日（5/29）は古布・古紙なし、プラだけ", () => {
    expect(kindsOn("2026-05-29", rules)).toEqual(["plastic"]);
  });
  it("祝日（5/4 月）も通常どおり収集", () => {
    expect(kindsOn("2026-05-04", rules)).toEqual(["burnable"]);
  });
  it("年末年始の休みと振替", () => {
    expect(kindsOn("2026-12-31", rules, exceptions)).toEqual([]);
    expect(kindsOn("2027-01-01", rules, exceptions)).toEqual([]);
    expect(kindsOn("2027-01-29", rules, exceptions).sort()).toEqual(["plastic", "resource"]);
  });
  it("次回の収集日", () => {
    expect(nextCollectionDate("burnable", "2026-12-31", rules, exceptions)).toBe("2027-01-04");
    expect(nextCollectionDate("pet_bottle", "2026-12-09", rules, exceptions)).toBe("2026-12-15");
  });
});

describe("目黒区 青葉台1〜3丁目（2026年度版カレンダーと照合）", () => {
  const rules = [
    parseRuleJa("resource", "木"),
    parseRuleJa("burnable", "火曜日・金曜日"),
    parseRuleJa("unburnable", "第1・3土"),
    parseRuleJa("hazardous", "第3土"),
  ];
  it("2026年4月", () => {
    expect(kindsOn("2026-04-02", rules)).toEqual(["resource"]);
    expect(kindsOn("2026-04-03", rules)).toEqual(["burnable"]);
    expect(kindsOn("2026-04-04", rules)).toEqual(["unburnable"]);
    expect(kindsOn("2026-04-18", rules).sort()).toEqual(["hazardous", "unburnable"]);
  });
});

describe("日本時間の今日", () => {
  it("UTC 16:00 は日本では翌日", () => {
    expect(todayInJapan(new Date("2026-12-09T16:00:00Z"))).toBe("2026-12-10");
    expect(todayInJapan(new Date("2026-12-09T14:59:00Z"))).toBe("2026-12-09");
  });
});
