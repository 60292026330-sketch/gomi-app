// Write data/municipalities/45203-nobeoka.mjs from districts.json + towns.txt
import { readFileSync, writeFileSync } from "node:fs";
const [districtsFile, townsFile, outFile] = process.argv.slice(2);
const D = JSON.parse(readFileSync(districtsFile, "utf8"));
const towns = readFileSync(townsFile, "utf8").trim();

const CIRC = "①②③④⑤⑥⑦⑧⑨⑩";
const META = [
  ["old-1", "中の瀬町、川原崎町、昭和町、日の出町、桜園町、天神小路、本小路、東本小路、北町、柳沢町、桜小路、本町、南町、中町、中央通、須崎町、船倉町、新町"],
  ["old-2", "稲葉崎町、樫山町、夏田町、尾崎町、桜ケ丘、山月町、佐野町、祝子町、柚木町、宇和田町、鹿狩瀬町、大野町、妙町、桑平町、宮長町、富美山町（今山ニュータウン・グリーンヒルあさひ台・岡富山ニュータウンを含む）"],
  ["old-3", "中川原町、北小路、高千穂通、祇園町、博労町、瀬之口町、恵比須町、紺屋町、萩町、幸町、栄町、山下町（グリーンヒルあさひ台を除く）、古川町、松山町、小峰町、高野町、平田町、舞野町、天下町、吉野町、貝の畑町、細見町、岡元町、小川町、行縢町、岡富町（多々良土地区画整理区域を含む。今山ニュータウン・岡富山ニュータウンを除く）"],
  ["old-4", "野田、野田町、野地町、大貫町、西階町"],
  ["old-5", "大峡町、差木野町、須佐町、鹿小路、追内町、白石町、水尻町、東海町、川島町、無鹿町、二ツ島町、牧町、大武町、粟野名町、柚の木田町、大門町、神戸町、安井町、浦城町、須美江町、熊野江町"],
  ["old-6", "島浦町、浜砂、東浜砂町、長浜町、卸本町、出北、惣領町、別府町、浜町"],
  ["old-7", "石田町、上伊形町、伊形町、下伊形町、北一ケ岡、南一ケ岡"],
  ["old-8", "出口町、西小路、上大瀬町、北新小路、新小路、恒富町、古城町、大瀬町、三ツ瀬町、永池町、春日町、安賀多町、旭町、構口町、愛宕町、共栄町、伊達町、三須町、小野町、下三輪町、中三輪町、上三輪町"],
  ["old-9", "松原町、新浜町、土々呂町、櫛津町、妙見町、鯛名町、赤水町、方財町、緑ケ丘、旭ケ丘"],
  ["old-10", "中島町、塩浜町、鶴ケ丘、平原町、若葉町、沖田町、片田町"],
  ["kitakata-1", "曽木・うそ越"],
  ["kitakata-2", "北久保山・南久保山"],
  ["kitakata-3", "角田・笠下・川水流・上崎"],
  ["kitakata-4", "蔵田・早日渡・早中・早上・八峡・三ケ村・椎畑"],
  ["kitakata-5", "滝下・日平・槇峰・美々地・菅原"],
  ["kitakata-6", "藤の木・板下・板上・二股"],
  ["kitakata-7", "下鹿川・上鹿川"],
  ["kitaura", "北浦町全域"],
  ["kitagawa-1", "下塚・松瀬・葛葉・瀬口"],
  ["kitagawa-2", "深瀬・熊田・白石"],
  ["kitagawa-3", "深崎・八戸・下赤・上赤・祝子川"],
  ["kitagawa-4", "家田・川坂"],
  ["kitagawa-5", "飛石・本村・俵野"],
];
const nameOf = (key) => {
  const n = Number(key.split("-")[1]);
  if (key.startsWith("old-")) return `旧延岡市 ${CIRC[n - 1]}`;
  if (key.startsWith("kitakata-")) return `北方町 ${CIRC[n - 1]}`;
  if (key.startsWith("kitagawa-")) return `北川町 ${CIRC[n - 1]}`;
  return "北浦町";
};
const q = (s) => JSON.stringify(s);
const fmtRules = (r) => `{ ${Object.entries(r).map(([k, v]) => `${k}: ${q(v)}`).join(", ")} }`;
const fmtEx = (list) => {
  if (!list.length) return "[]";
  const rows = list.map(([d, k, a]) => `[${q(d)}, ${q(k)}, ${q(a)}]`);
  const lines = [];
  for (let i = 0; i < rows.length; i += 3) lines.push(`        ${rows.slice(i, i + 3).join(", ")},`);
  return `[\n${lines.join("\n")}\n      ]`;
};
const districts = META.map(([key, area]) => {
  const d = D[key];
  if (!d) throw new Error(`missing ${key}`);
  return `    {
      key: ${q(key)}, name: ${q(nameOf(key))},
      area: ${q(area)},
      rules: ${fmtRules(d.rules)},
      exceptions: ${fmtEx(d.exceptions)},
    },`;
}).join("\n");

const src = `// ── 延岡市（45203）2026年（令和8年） ─────────────────────────────────────
// 出典（2026年12月確認）
//   ・地区別ごみカレンダー（令和8年）旧延岡市 ①〜⑩、北方町 ①〜⑦、北浦町、北川町 ①〜⑤（計23枚）
//     https://www.city.nobeoka.miyazaki.jp/soshiki/25/22498.html
//   ・ごみだしルール（燃やさないごみ／古紙・古布／びん・缶／プラスチック製容器包装／埋立ごみ／家電リサイクル）
//   ・町名のよみ：日本郵便「郵便番号データ（読み仮名データの促音・拗音を小書きで表記するもの）」宮崎県
// カレンダーPDFの文字（各日のラベル）とセルの色の両方で読み取りを照合し、
// 曜日のきまり（rules）と、そこから外れる日（祝日・年末年始など。exceptions）に分けて記載している。
// 2027年（令和9年）のカレンダーは未公開のため、有効期間は 2026-12-31 まで。

const BASE = "https://www.city.nobeoka.miyazaki.jp";

export default {
  code: "45203",
  officialUrl: \`\${BASE}/soshiki/25/22498.html\`,
  oversizedPhone: "0982-34-2626",
  oversizedUrl: \`\${BASE}/soshiki/25/1031.html\`,
  putOutTime: "8:30",
  validFrom: "2026-01-01",
  validTo: "2026-12-31",
  sources: [
    \`\${BASE}/soshiki/25/22498.html\`,
    \`\${BASE}/soshiki/25/45981.html\`,
    \`\${BASE}/soshiki/25/45980.html\`,
    \`\${BASE}/soshiki/25/1031.html\`,
    \`\${BASE}/soshiki/25/1033.html\`,
    \`\${BASE}/soshiki/25/1029.html\`,
    \`\${BASE}/soshiki/25/1027.html\`,
    \`\${BASE}/soshiki/25/1024.html\`,
    \`\${BASE}/soshiki/25/1039.html\`,
    \`\${BASE}/soshiki/25/34720.html\`,
  ],
  notes: [
    "ごみ・資源物は、収集日の朝8時30分までに、お住まいの地区の決められたごみステーションに出してください。",
    "台風などで風雨が強いときは出さずに、天候が回復した次の収集日に出してください。",
    "燃やさないごみは、燃やさないごみ用の指定ごみ袋（青色文字）で出してください。40リットルの指定ごみ袋（大）に入らないものは粗大ごみです。",
    "びん・缶、ペットボトル、プラスチック製容器包装、古布は、20〜45リットルの透明袋で出してください。",
    "電池・ライター・水銀を使った体温計などは、品目ごとに透明の小袋に入れて、燃やさないごみの日に出してください（指定ごみ袋は不要）。",
    "スプレー缶・カセットボンベは中身を使い切り、穴を開けて燃やさないごみの日に出してください。",
    "瓦・ブロック・レンガなどの埋立ごみは、燃やさないごみの日に指定ごみ袋で1回1袋まで出せます。",
    "引越しなどで多量のごみが出るときは、臨時収集（有料・予約制）を利用できます。",
  ],

  // 区分（kind は共通の種類、label は延岡市での呼び名）
  categories: [
    { kind: "burnable", label: "燃やすごみ", note: "" },
    { kind: "unburnable", label: "燃やさないごみ・粗大ごみ", note: "燃やさないごみ用の指定ごみ袋（青色文字）。粗大ごみは粗大ごみシールが必要" },
    { kind: "can_bottle", label: "びん・缶", note: "中身を空にして洗う。びんと缶は同じ20〜45Lの透明袋でよい。缶はつぶさない" },
    { kind: "plastic", label: "ペットボトル・プラスチック製容器包装", note: "洗って20〜45Lの透明袋へ。ペットボトルとプラスチック製容器包装は別の袋に入れる" },
    { kind: "resource", label: "古紙・古布", note: "古紙は種類ごとにひもでしばる（雨の日は出さない）。古布は20〜45Lの透明袋" },
    { kind: "appliance", label: "家電リサイクル法の対象品目", note: "ごみステーションにも清掃工場にも出せません" },
    { kind: "dropoff", label: "販売店・回収協力店など", note: "" },
    { kind: "not_collected", label: "市では収集しないもの", note: "タイヤ・消火器などの処理困難物は清掃工場にも持ち込めません" },
  ],
  // 延岡市では、ペットボトルはプラスチック製容器包装と同じ日、
  // 金属類・電池など・粗大ごみは燃やさないごみと同じ日に出す
  kindMap: { pet_bottle: "plastic", metal: "unburnable", hazardous: "unburnable", oversized: "unburnable" },

  // 収集地区と収集日（令和8年カレンダーのとおり）
  // exceptions: [日付, 種類("*"=その日のすべて), "skip"(休み) | "add"(振替で収集)]
  districts: [
${districts}
  ],

  // 町名|よみ|地区|備考（北川町はカレンダーの地区名が住所に含まれないため、地区名を備考に記載）
  towns: \`
${towns}
\`,

  // 延岡市の分け方（市のごみだしルールに書かれているもの）
  itemRules: {
    "spray-can": [
      { kind: "unburnable", condition: "", notes: ["中身を使い切り、風通しの良い場所で必ず穴を開けて出す（火気厳禁）", "中身が入っているものは収集しない"] },
    ],
    battery: [
      { kind: "unburnable", condition: "乾電池・ボタン電池・小型充電式電池（リチウムイオン電池など）", notes: ["透明の小袋に入れて、燃やさないごみの日に出す（指定ごみ袋は不要）", "品目ごとに袋を分け、ほかの燃やさないごみとは別にする", "小型充電式電池・ボタン電池は電気店などの回収協力店にも出せる"] },
    ],
    lighter: [
      { kind: "unburnable", condition: "使い捨てライターを含む", notes: ["透明の小袋に入れて、燃やさないごみの日に出す（指定ごみ袋は不要）", "ほかの燃やさないごみとは別にする"] },
    ],
    "fluorescent-lamp": [
      { kind: "unburnable", condition: "", notes: ["割れると危険なので紙に包んで出す"] },
    ],
    "kitchen-knife": [
      { kind: "unburnable", condition: "", notes: ["危険なので紙に包んで出す"] },
    ],
    scissors: [
      { kind: "unburnable", condition: "", notes: ["危険なので紙に包んで出す"] },
    ],
    mirror: [
      { kind: "unburnable", condition: "", notes: ["危険なので紙に包んで出す"] },
    ],
    "plate-ceramic": [
      { kind: "unburnable", condition: "陶器・ガラスの食器", notes: ["割れたものは紙に包んで出す"] },
    ],
    "glass-cup": [
      { kind: "unburnable", condition: "", notes: ["割れたものは紙に包んで出す"] },
    ],
    pot: [
      { kind: "unburnable", condition: "鍋類", notes: ["燃やさないごみ用の指定ごみ袋に入れる", "袋に入らないものは粗大ごみ"] },
    ],
    can: [
      { kind: "can_bottle", condition: "飲料・食品などの缶（一斗缶より小さいもの）", notes: ["中身を空にして洗う", "缶はつぶさない"] },
      { kind: "unburnable", condition: "オイル缶・塗料缶など", notes: ["必ず中身を空にする（塗料缶はふたを外す）"] },
    ],
    "glass-bottle": [
      { kind: "can_bottle", condition: "飲料・食品などのびん", notes: ["中身を空にして洗う", "のり付けのシールははがさなくてよい", "外しやすいプラスチックのキャップはプラスチック製容器包装へ"] },
      { kind: "unburnable", condition: "化粧品・芳香剤のびん、割れたびん", notes: ["割れたびんは紙に包んで出す"] },
    ],
    "pet-bottle": [
      { kind: "pet_bottle", condition: "", notes: ["ラベルとキャップを取る", "プラスチック製容器包装とは別の透明袋（20〜45L）に入れる"] },
    ],
    "shampoo-bottle": [
      { kind: "plastic", condition: "プラマークのある容器", notes: ["中身を空にして洗う", "「まぜるな危険」と書かれた容器はプラスチック製容器包装に出せない"] },
    ],
    newspaper: [
      { kind: "resource", condition: "", notes: ["ひもでしばる（粘着テープは使わない）", "雨の日は出さず、次の収集日に出す"] },
    ],
    cardboard: [
      { kind: "resource", condition: "", notes: ["ひもでしばる（粘着テープは使わない）", "ろうや油がしみたものは燃やすごみ"] },
    ],
    "book-magazine": [
      { kind: "resource", condition: "本・雑誌・チラシ", notes: ["種類ごとにひもでしばる", "雨の日は出さず、次の収集日に出す"] },
    ],
    "paper-box": [
      { kind: "resource", condition: "紙箱類", notes: ["ティッシュ箱の取り出し口のビニールはプラスチック製容器包装へ"] },
    ],
    clothes: [
      { kind: "resource", condition: "シーツ・Tシャツ・ズボン・ジーンズ・ダウンジャケットなど", notes: ["20〜45Lの透明袋に入れる", "ボタンやファスナーは付けたままでよい", "下着・靴下・カッパ・水着は古布に出せない"] },
    ],
    "towel-cloth": [
      { kind: "resource", condition: "タオル・毛布", notes: ["20〜45Lの透明袋に入れる", "雨にぬれたものは資源にならない"] },
    ],
    "cd-dvd": [
      { kind: "burnable", condition: "CD-ROMなど", notes: [] },
    ],
    "hair-dryer": [
      { kind: "unburnable", condition: "", notes: ["燃やさないごみ用の指定ごみ袋に入れる"] },
    ],
    umbrella: [
      { kind: "unburnable", condition: "", notes: ["40Lの燃やさないごみ用指定ごみ袋（大）を巻きつけて出す"] },
    ],
    heater: [
      { kind: "unburnable", condition: "指定ごみ袋に入るもの", notes: ["必ず電池と灯油を抜く"] },
      { kind: "oversized", condition: "指定ごみ袋に入らないもの", notes: ["粗大ごみとして出す（電池と灯油を抜く）"] },
    ],
    tv: [
      { kind: "appliance", condition: "", notes: ["ごみステーションにも清掃工場にも出せない", "販売店に引き取りを頼むか、郵便局で家電リサイクル券を買って指定引取場所へ"] },
    ],
    refrigerator: [
      { kind: "appliance", condition: "", notes: ["ごみステーションにも清掃工場にも出せない", "販売店に引き取りを頼むか、郵便局で家電リサイクル券を買って指定引取場所へ"] },
    ],
    "washing-machine": [
      { kind: "appliance", condition: "洗濯機・衣類乾燥機", notes: ["ごみステーションにも清掃工場にも出せない", "販売店に引き取りを頼むか、郵便局で家電リサイクル券を買って指定引取場所へ"] },
    ],
    "air-conditioner": [
      { kind: "appliance", condition: "", notes: ["ごみステーションにも清掃工場にも出せない", "販売店に引き取りを頼むか、郵便局で家電リサイクル券を買って指定引取場所へ"] },
    ],
  },
};
`;
writeFileSync(outFile, src);
console.log("wrote", outFile, src.length);
