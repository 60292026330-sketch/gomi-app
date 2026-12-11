// ── 目黒区（13110）────────────────────────────────────────────────────────
// 出典（2026年12月確認）
//   ・目黒区「資源・ごみの収集曜日一覧」
//     https://www.city.meguro.tokyo.jp/kurashi/shizen/gomi/youbiichiran.html
// 区の一覧表は町丁目ごとに収集曜日が決まっている。
// 燃やさないごみの「○で囲んだ週」は、水銀を含む製品（蛍光管など）も出せる週。

const BASE = "https://www.city.meguro.tokyo.jp";

// [キー, 町名, よみ, 丁目(から), 丁目(まで), 資源, 燃やすごみ, 燃やさないごみ（○=水銀を含む製品の週）]
const AREAS = [
  ["aobadai-1", "青葉台", "あおばだい", 1, 3, "木", "火・金", "第1・③土"],
  ["aobadai-4", "青葉台", "あおばだい", 4, 4, "木", "火・金", "第①・3土"],
  ["ookayama", "大岡山", "おおおかやま", 1, 2, "金", "水・土", "第②・4月"],
  ["ohashi", "大橋", "おおはし", 1, 2, "月", "火・金", "第①・3水"],
  ["kakinokizaka-1", "柿の木坂", "かきのきざか", 1, 1, "水", "月・木", "第2・④金"],
  ["kakinokizaka-2", "柿の木坂", "かきのきざか", 2, 3, "水", "月・木", "第①・3金"],
  ["kamimeguro-1", "上目黒", "かみめぐろ", 1, 1, "木", "火・金", "第1・③土"],
  ["kamimeguro-2", "上目黒", "かみめぐろ", 2, 2, "土", "月・木", "第②・4火"],
  ["kamimeguro-3", "上目黒", "かみめぐろ", 3, 3, "土", "火・金", "第②・4水"],
  ["kamimeguro-4", "上目黒", "かみめぐろ", 4, 5, "月", "火・金", "第②・4水"],
  ["gohongi-1", "五本木", "ごほんぎ", 1, 2, "月", "火・金", "第2・④水"],
  ["gohongi-3", "五本木", "ごほんぎ", 3, 3, "水", "月・木", "第2・④金"],
  ["komaba", "駒場", "こまば", 1, 4, "月", "火・金", "第①・3土"],
  ["shimomeguro-1", "下目黒", "しもめぐろ", 1, 2, "木", "火・金", "第2・④土"],
  ["shimomeguro-3", "下目黒", "しもめぐろ", 3, 5, "木", "火・金", "第②・4土"],
  ["shimomeguro-6", "下目黒", "しもめぐろ", 6, 6, "火", "水・土", "第①・3木"],
  ["jiyugaoka", "自由が丘", "じゆうがおか", 1, 3, "金", "水・土", "第①・3月"],
  ["senzoku", "洗足", "せんぞく", 1, 2, "火", "水・土", "第②・4木"],
  ["tairamachi", "平町", "たいらまち", 1, 2, "金", "水・土", "第2・④月"],
  ["takaban", "鷹番", "たかばん", 1, 3, "水", "月・木", "第②・4金"],
  ["chuocho", "中央町", "ちゅうおうちょう", 1, 2, "土", "月・木", "第②・4金"],
  ["nakacho", "中町", "なかちょう", 1, 2, "土", "月・木", "第①・3火"],
  ["nakane-1", "中根", "なかね", 1, 1, "金", "水・土", "第①・3月"],
  ["nakane-2", "中根", "なかね", 2, 2, "金", "水・土", "第2・④月"],
  ["nakameguro-1", "中目黒", "なかめぐろ", 1, 2, "木", "火・金", "第1・③土"],
  ["nakameguro-3", "中目黒", "なかめぐろ", 3, 5, "土", "月・木", "第2・④火"],
  ["haramachi", "原町", "はらまち", 1, 2, "火", "水・土", "第②・4木"],
  ["higashigaoka", "東が丘", "ひがしがおか", 1, 2, "水", "月・木", "第①・3金"],
  ["higashiyama", "東山", "ひがしやま", 1, 3, "月", "火・金", "第1・③水"],
  ["himonya-1", "碑文谷", "ひもんや", 1, 2, "火", "水・土", "第2・④木"],
  ["himonya-3", "碑文谷", "ひもんや", 3, 4, "金", "水・土", "第2・④木"],
  ["himonya-5", "碑文谷", "ひもんや", 5, 6, "水", "月・木", "第2・④金"],
  ["mita", "三田", "みた", 1, 2, "木", "火・金", "第2・④土"],
  ["midorigaoka", "緑が丘", "みどりがおか", 1, 3, "金", "水・土", "第1・③月"],
  ["minami-1", "南", "みなみ", 1, 1, "火", "水・土", "第②・4木"],
  ["minami-2", "南", "みなみ", 2, 2, "金", "水・土", "第2・④木"],
  ["minami-3", "南", "みなみ", 3, 3, "金", "水・土", "第②・4月"],
  ["meguro-1", "目黒", "めぐろ", 1, 1, "木", "火・金", "第2・④土"],
  ["meguro-2", "目黒", "めぐろ", 2, 2, "木", "火・金", "第1・③土"],
  ["meguro-3", "目黒", "めぐろ", 3, 4, "土", "月・木", "第1・③火"],
  ["meguro-honcho-1", "目黒本町", "めぐろほんちょう", 1, 3, "火", "水・土", "第①・3木"],
  ["meguro-honcho-4", "目黒本町", "めぐろほんちょう", 4, 6, "火", "水・土", "第1・③木"],
  ["yakumo", "八雲", "やくも", 1, 5, "水", "月・木", "第1・③金"],
  ["yutenji", "祐天寺", "ゆうてんじ", 1, 2, "土", "月・木", "第②・4火"],
];

function chomeLabel(from, to) {
  if (from === to) return `${from}丁目`;
  return `${from}${to - from === 1 ? "・" : "〜"}${to}丁目`;
}

/** "第1・③土" → 水銀を含む製品の日 "第3土"（○で囲んだ数字の週） */
function mercuryRule(text) {
  const m = /[①-⑤]/.exec(text);
  if (!m) throw new Error(`目黒区: ○の週が見つかりません: ${text}`);
  const n = m[0].charCodeAt(0) - 0x2460 + 1;
  return `第${n}${text.slice(-1)}`;
}

export default {
  code: "13110",
  officialUrl: `${BASE}/kurashi/shizen/gomi/youbiichiran.html`,
  oversizedPhone: "03-5715-0053",
  oversizedUrl: null,
  putOutTime: "8:00",
  validFrom: null,
  validTo: null,
  sources: [`${BASE}/kurashi/shizen/gomi/youbiichiran.html`],
  notes: [
    "資源とごみは、収集日の朝8時までに出してください。",
    "資源（プラスチック・ペットボトル・びん・缶）は、毎週決まった曜日に収集します。",
    "水銀を含む製品（蛍光管・電球型蛍光管・水銀体温計など）は、燃やさないごみの日のうち、決められた週に出してください。",
    "古紙は、町会・自治会などの集団回収に出してください。",
    "家電4品目（エアコン・テレビ・冷蔵庫・洗濯機など）は区では収集しません。家電リサイクル受付センター 0570-087200",
    "1月1日・2日は収集をお休みします。",
  ],

  categories: [
    { kind: "burnable", label: "燃やすごみ", note: "週2回" },
    { kind: "unburnable", label: "燃やさないごみ", note: "月2回（第5週はありません）" },
    { kind: "plastic", label: "資源（プラスチック）", note: "資源の日に出す" },
    { kind: "pet_bottle", label: "資源（ペットボトル）", note: "資源の日に出す" },
    { kind: "can_bottle", label: "資源（びん・缶）", note: "資源の日に出す" },
    { kind: "hazardous", label: "水銀を含む製品", note: "蛍光管・電球型蛍光管・水銀体温計など。燃やさないごみの日（決められた週）" },
    { kind: "resource", label: "古紙・古布", note: "古紙は町会・自治会などの集団回収へ。古布の出し方は区のホームページで確認" },
    { kind: "oversized", label: "粗大ごみ", note: "申込制（粗大ごみ受付センター）" },
    { kind: "appliance", label: "家電リサイクル法の対象品", note: "区では収集しません" },
    { kind: "dropoff", label: "拠点回収・店頭回収", note: "" },
    { kind: "not_collected", label: "区では収集しないもの", note: "" },
  ],
  // 目黒区には「金属類」の区分がないため、燃やさないごみとして案内する
  kindMap: { metal: "unburnable" },

  districts: AREAS.map(([key, town, , from, to, shigen, moyasu, moyasanai]) => ({
    key,
    name: `${town}${chomeLabel(from, to)}`,
    area: "",
    rules: {
      burnable: moyasu,
      unburnable: moyasanai,
      plastic: shigen,
      pet_bottle: shigen,
      can_bottle: shigen,
      hazardous: mercuryRule(moyasanai),
    },
    exceptions: [["2027-01-01", "*", "skip"], ["2027-01-02", "*", "skip"]],
  })),

  towns: AREAS.map(([key, town, kana, from, to]) =>
    from === to
      ? `${town}${from}丁目|${kana}${from}ちょうめ|${key}`
      : `${town}{${from}-${to}}丁目|${kana}{${from}-${to}}ちょうめ|${key}`,
  ).join("\n"),

  itemRules: {
    "plastic-container": [
      { kind: "plastic", condition: "プラスチック製の容器・包装", notes: ["資源の日に出す", "汚れが落ちないものは燃やすごみへ"] },
    ],
    "plastic-bag": [
      { kind: "plastic", condition: "", notes: ["資源の日に出す", "汚れが落ちないものは燃やすごみへ"] },
    ],
    styrofoam: [
      { kind: "plastic", condition: "発泡スチロールの容器・トレイ・緩衝材", notes: ["資源の日に出す", "汚れが落ちないものは燃やすごみへ"] },
    ],
    "bubble-wrap": [
      { kind: "plastic", condition: "", notes: ["資源の日に出す"] },
    ],
    "fluorescent-lamp": [
      { kind: "hazardous", condition: "蛍光管・電球型蛍光管", notes: ["燃やさないごみの日のうち、決められた週（○の週）に出す"] },
      { kind: "unburnable", condition: "LED電球・白熱電球", notes: ["燃やさないごみへ"] },
    ],
    tv: [
      { kind: "appliance", condition: "", notes: ["区では収集しない", "家電リサイクル受付センター 0570-087200"] },
    ],
    refrigerator: [
      { kind: "appliance", condition: "", notes: ["区では収集しない", "家電リサイクル受付センター 0570-087200"] },
    ],
    "washing-machine": [
      { kind: "appliance", condition: "", notes: ["区では収集しない", "家電リサイクル受付センター 0570-087200"] },
    ],
    "air-conditioner": [
      { kind: "appliance", condition: "", notes: ["区では収集しない", "家電リサイクル受付センター 0570-087200"] },
    ],
  },
};
