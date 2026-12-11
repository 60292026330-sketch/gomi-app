// Build the Nobeoka town lines (名|よみ|key|備考) with Japan Post readings, checked against calendar headers.
import { readFileSync } from "node:fs";
const zip = JSON.parse(readFileSync(process.argv[2], "utf8"));
const all = JSON.parse(readFileSync(process.argv[3], "utf8"));
const norm = (s) => s.normalize("NFKC").replace(/[ヶケが]/g, "ケ").replace(/祗/g, "祇");
const kanaOf = new Map(zip.map((r) => [norm(r.town), r.kana]));
const toHira = (s) => s.normalize("NFKC").replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

const OLD = {
  "old-1": "中の瀬町、川原崎町、昭和町、日の出町、桜園町、天神小路、本小路、東本小路、北町、柳沢町、桜小路、本町、南町、中町、中央通、須崎町、船倉町、新町",
  "old-2": "稲葉崎町、樫山町、夏田町、尾崎町、桜ケ丘、山月町、佐野町、祝子町、柚木町、宇和田町、鹿狩瀬町、大野町、妙町、桑平町、宮長町、富美山町",
  "old-3": "中川原町、北小路、高千穂通、祇園町、博労町、瀬之口町、恵比須町、紺屋町、萩町、幸町、栄町、山下町、古川町、松山町、小峰町、高野町、平田町、舞野町、天下町、吉野町、貝の畑町、細見町、岡元町、小川町、行縢町、岡富町",
  "old-4": "野田、野田町、野地町、大貫町、西階町",
  "old-5": "大峡町、差木野町、須佐町、鹿小路、追内町、白石町、水尻町、東海町、川島町、無鹿町、二ツ島町、牧町、大武町、粟野名町、柚の木田町、大門町、神戸町、安井町、浦城町、須美江町、熊野江町",
  "old-6": "島浦町、浜砂、東浜砂町、長浜町、卸本町、出北、惣領町、別府町、浜町",
  "old-7": "石田町、上伊形町、伊形町、下伊形町、北一ケ岡、南一ケ岡",
  "old-8": "出口町、西小路、上大瀬町、北新小路、新小路、恒富町、古城町、大瀬町、三ツ瀬町、永池町、春日町、安賀多町、旭町、構口町、愛宕町、共栄町、伊達町、三須町、小野町、下三輪町、中三輪町、上三輪町",
  "old-9": "松原町、新浜町、土々呂町、櫛津町、妙見町、鯛名町、赤水町、方財町、緑ケ丘、旭ケ丘",
  "old-10": "中島町、塩浜町、鶴ケ丘、平原町、若葉町、沖田町、片田町",
};
const NOTES = {
  "old-2|富美山町": "今山ニュータウン・グリーンヒルあさひ台・岡富山ニュータウンを含む",
  "old-3|山下町": "グリーンヒルあさひ台を除く",
  "old-3|岡富町": "多々良土地区画整理区域を含む。今山ニュータウン・岡富山ニュータウンを除く",
};
// listed in ② as parts of 富美山町 group, but their addresses are 山下町 / 岡富町
const EXTRA = [
  ["山下町", "old-2", "グリーンヒルあさひ台"],
  ["岡富町", "old-2", "今山ニュータウン・岡富山ニュータウン"],
];
const KITAKATA = {
  "kitakata-1": "曽木・うそ越",
  "kitakata-2": "北久保山・南久保山",
  "kitakata-3": "角田・笠下・川水流・上崎",
  "kitakata-4": "蔵田・早日渡・早中・早上・八峡・三ケ村・椎畑",
  "kitakata-5": "滝下・日平・槇峰・美々地・菅原",
  "kitakata-6": "藤の木・板下・板上・二股",
  "kitakata-7": "下鹿川・上鹿川",
};
const KITAGAWA = {
  "kitagawa-1": "下塚・松瀬・葛葉・瀬口",
  "kitagawa-2": "深瀬・熊田・白石",
  "kitagawa-3": "深崎・八戸・下赤・上赤・祝子川",
  "kitagawa-4": "家田・川坂",
  "kitagawa-5": "飛石・本村・俵野",
};
const FILE = {
  "old-1": "9u1vpq", "old-2": "65avx3", "old-3": "ucjrna", "old-4": "modjre", "old-5": "1e9rrj", "old-6": "wbbshl",
  "old-7": "jye7e5", "old-8": "a4wms4", "old-9": "tqjued", "old-10": "h7qy89",
  "kitakata-1": "cil0dc", "kitakata-2": "ld7uxu", "kitakata-3": "x2ylx3", "kitakata-4": "z20put", "kitakata-5": "gz4yug", "kitakata-6": "x4660u", "kitakata-7": "430fhp",
  "kitagawa-1": "sn5zjl", "kitagawa-2": "uli0uo", "kitagawa-3": "4moepp", "kitagawa-4": "9izo0r", "kitagawa-5": "yccksd",
};
const headerText = (key) => norm(all.find((c) => c.file.includes(FILE[key])).title.replace(/\s+/g, ""));

const lines = [];
const errors = [];
const used = new Set();
const add = (name, key, note = "") => {
  const k = kanaOf.get(norm(name));
  if (!k) return errors.push(`no reading: ${name}`);
  used.add(norm(name));
  lines.push([name, toHira(k), key, note].join("|").replace(/\|$/, ""));
};
for (const [key, list] of Object.entries(OLD)) {
  const head = headerText(key);
  for (const name of list.split("、")) {
    if (!head.includes(norm(name))) errors.push(`${key}: ${name} not in calendar header`);
    add(name, key, NOTES[`${key}|${name}`]);
  }
}
for (const [name, key, note] of EXTRA) add(name, key, note);
for (const [key, list] of Object.entries(KITAKATA)) {
  const head = headerText(key);
  for (const n of list.split("・")) {
    if (!head.includes(norm(n))) errors.push(`${key}: ${n} not in header`);
    add(`北方町${n}`, key);
  }
}
for (const n of ["市振", "古江", "三川内", "宮野浦"]) add(`北浦町${n}`, "kitaura");
for (const [key, list] of Object.entries(KITAGAWA)) {
  const head = headerText(key);
  for (const n of list.split("・")) if (!head.includes(norm(n))) errors.push(`${key}: ${n} not in header`);
  lines.push(`北川町|きたがわまち|${key}|${list}`);
}
const unused = zip.filter((r) => !used.has(norm(r.town))).map((r) => r.town);
console.error("errors:", errors);
console.error("JP towns not used:", unused.join(" "));
console.error("lines:", lines.length);
console.log(lines.join("\n"));
