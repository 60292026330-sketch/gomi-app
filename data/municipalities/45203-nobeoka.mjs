// ── 延岡市（45203）2026年（令和8年） ─────────────────────────────────────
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
  officialUrl: `${BASE}/soshiki/25/22498.html`,
  oversizedPhone: "0982-34-2626",
  oversizedUrl: `${BASE}/soshiki/25/1031.html`,
  putOutTime: "8:30",
  validFrom: "2026-01-01",
  validTo: "2026-12-31",
  sources: [
    `${BASE}/soshiki/25/22498.html`,
    `${BASE}/soshiki/25/45981.html`,
    `${BASE}/soshiki/25/45980.html`,
    `${BASE}/soshiki/25/1031.html`,
    `${BASE}/soshiki/25/1033.html`,
    `${BASE}/soshiki/25/1029.html`,
    `${BASE}/soshiki/25/1027.html`,
    `${BASE}/soshiki/25/1024.html`,
    `${BASE}/soshiki/25/1039.html`,
    `${BASE}/soshiki/25/34720.html`,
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
    {
      key: "old-1", name: "旧延岡市 ①",
      area: "中の瀬町、川原崎町、昭和町、日の出町、桜園町、天神小路、本小路、東本小路、北町、柳沢町、桜小路、本町、南町、中町、中央通、須崎町、船倉町、新町",
      rules: { burnable: "月・木", unburnable: "第1・3水", can_bottle: "第1・3火", plastic: "金", resource: "第1・3火" },
      exceptions: [
        ["2026-01-01", "burnable", "skip"], ["2026-01-02", "plastic", "skip"], ["2026-05-04", "burnable", "skip"],
        ["2026-05-05", "*", "skip"], ["2026-05-06", "unburnable", "skip"], ["2026-12-31", "burnable", "skip"],
      ],
    },
    {
      key: "old-2", name: "旧延岡市 ②",
      area: "稲葉崎町、樫山町、夏田町、尾崎町、桜ケ丘、山月町、佐野町、祝子町、柚木町、宇和田町、鹿狩瀬町、大野町、妙町、桑平町、宮長町、富美山町（今山ニュータウン・グリーンヒルあさひ台・岡富山ニュータウンを含む）",
      rules: { burnable: "月・木", unburnable: "第1・3水", can_bottle: "第1・3金", plastic: "火", resource: "第1・3金" },
      exceptions: [
        ["2026-01-01", "burnable", "skip"], ["2026-01-02", "*", "skip"], ["2026-05-04", "burnable", "skip"],
        ["2026-05-05", "plastic", "skip"], ["2026-05-06", "unburnable", "skip"], ["2026-12-29", "plastic", "skip"],
        ["2026-12-31", "burnable", "skip"],
      ],
    },
    {
      key: "old-3", name: "旧延岡市 ③",
      area: "中川原町、北小路、高千穂通、祇園町、博労町、瀬之口町、恵比須町、紺屋町、萩町、幸町、栄町、山下町（グリーンヒルあさひ台を除く）、古川町、松山町、小峰町、高野町、平田町、舞野町、天下町、吉野町、貝の畑町、細見町、岡元町、小川町、行縢町、岡富町（多々良土地区画整理区域を含む。今山ニュータウン・岡富山ニュータウンを除く）",
      rules: { burnable: "月・木", unburnable: "第1・3水", can_bottle: "第2・4火", plastic: "水", resource: "第2・4火" },
      exceptions: [
        ["2026-01-01", "burnable", "skip"], ["2026-05-04", "burnable", "skip"], ["2026-05-06", "unburnable", "skip"],
        ["2026-09-22", "*", "skip"], ["2026-09-29", "can_bottle", "add"], ["2026-09-29", "resource", "add"],
        ["2026-12-30", "plastic", "skip"], ["2026-12-31", "burnable", "skip"],
      ],
    },
    {
      key: "old-4", name: "旧延岡市 ④",
      area: "野田、野田町、野地町、大貫町、西階町",
      rules: { burnable: "月・木", unburnable: "第1・3水", can_bottle: "第2・4水", plastic: "金", resource: "第2・4水" },
      exceptions: [
        ["2026-01-01", "burnable", "skip"], ["2026-01-02", "plastic", "skip"], ["2026-05-04", "burnable", "skip"],
        ["2026-05-06", "unburnable", "skip"], ["2026-09-23", "*", "skip"], ["2026-09-30", "can_bottle", "add"],
        ["2026-09-30", "resource", "add"], ["2026-12-31", "burnable", "skip"],
      ],
    },
    {
      key: "old-5", name: "旧延岡市 ⑤",
      area: "大峡町、差木野町、須佐町、鹿小路、追内町、白石町、水尻町、東海町、川島町、無鹿町、二ツ島町、牧町、大武町、粟野名町、柚の木田町、大門町、神戸町、安井町、浦城町、須美江町、熊野江町",
      rules: { burnable: "月・木", unburnable: "第1・3水", can_bottle: "第2・4金", plastic: "火", resource: "第2・4金" },
      exceptions: [
        ["2026-01-01", "burnable", "skip"], ["2026-05-04", "burnable", "skip"], ["2026-05-05", "plastic", "skip"],
        ["2026-05-06", "unburnable", "skip"], ["2026-12-29", "plastic", "skip"], ["2026-12-31", "burnable", "skip"],
      ],
    },
    {
      key: "old-6", name: "旧延岡市 ⑥",
      area: "島浦町、浜砂、東浜砂町、長浜町、卸本町、出北、惣領町、別府町、浜町",
      rules: { burnable: "火・金", unburnable: "第2・4水", can_bottle: "第1・3月", plastic: "木", resource: "第1・3月" },
      exceptions: [
        ["2026-01-01", "plastic", "skip"], ["2026-01-02", "burnable", "skip"], ["2026-02-11", "unburnable", "skip"],
        ["2026-05-04", "*", "skip"], ["2026-05-05", "burnable", "skip"], ["2026-09-23", "unburnable", "skip"],
        ["2026-12-31", "plastic", "skip"],
      ],
    },
    {
      key: "old-7", name: "旧延岡市 ⑦",
      area: "石田町、上伊形町、伊形町、下伊形町、北一ケ岡、南一ケ岡",
      rules: { burnable: "火・金", unburnable: "第2・4水", can_bottle: "第1・3水", plastic: "月", resource: "第1・3水" },
      exceptions: [
        ["2026-01-02", "burnable", "skip"], ["2026-02-11", "unburnable", "skip"], ["2026-05-04", "plastic", "skip"],
        ["2026-05-05", "burnable", "skip"], ["2026-09-23", "unburnable", "skip"],
      ],
    },
    {
      key: "old-8", name: "旧延岡市 ⑧",
      area: "出口町、西小路、上大瀬町、北新小路、新小路、恒富町、古城町、大瀬町、三ツ瀬町、永池町、春日町、安賀多町、旭町、構口町、愛宕町、共栄町、伊達町、三須町、小野町、下三輪町、中三輪町、上三輪町",
      rules: { burnable: "火・金", unburnable: "第2・4水", can_bottle: "第1・3木", plastic: "水", resource: "第1・3木" },
      exceptions: [
        ["2026-01-01", "*", "skip"], ["2026-01-02", "burnable", "skip"], ["2026-02-11", "unburnable", "skip"],
        ["2026-05-05", "burnable", "skip"], ["2026-09-23", "unburnable", "skip"], ["2026-12-30", "plastic", "skip"],
      ],
    },
    {
      key: "old-9", name: "旧延岡市 ⑨",
      area: "松原町、新浜町、土々呂町、櫛津町、妙見町、鯛名町、赤水町、方財町、緑ケ丘、旭ケ丘",
      rules: { burnable: "火・金", unburnable: "第2・4水", can_bottle: "第2・4月", plastic: "木", resource: "第2・4月" },
      exceptions: [
        ["2026-01-01", "plastic", "skip"], ["2026-01-02", "burnable", "skip"], ["2026-02-11", "unburnable", "skip"],
        ["2026-05-05", "burnable", "skip"], ["2026-09-23", "unburnable", "skip"], ["2026-11-23", "*", "skip"],
        ["2026-11-30", "can_bottle", "add"], ["2026-11-30", "resource", "add"], ["2026-12-31", "plastic", "skip"],
      ],
    },
    {
      key: "old-10", name: "旧延岡市 ⑩",
      area: "中島町、塩浜町、鶴ケ丘、平原町、若葉町、沖田町、片田町",
      rules: { burnable: "火・金", unburnable: "第2・4水", can_bottle: "第2・4木", plastic: "月", resource: "第2・4木" },
      exceptions: [
        ["2026-01-02", "burnable", "skip"], ["2026-02-11", "unburnable", "skip"], ["2026-05-04", "plastic", "skip"],
        ["2026-05-05", "burnable", "skip"], ["2026-09-23", "unburnable", "skip"],
      ],
    },
    {
      key: "kitakata-1", name: "北方町 ①",
      area: "曽木・うそ越",
      rules: { burnable: "火・金", unburnable: "水", can_bottle: "水", plastic: "水", resource: "第2・4水" },
      exceptions: [
        ["2026-01-02", "burnable", "skip"], ["2026-05-05", "burnable", "skip"], ["2026-09-23", "resource", "skip"],
        ["2026-09-30", "resource", "add"], ["2026-12-30", "*", "skip"],
      ],
    },
    {
      key: "kitakata-2", name: "北方町 ②",
      area: "北久保山・南久保山",
      rules: { burnable: "月・木", unburnable: "水", can_bottle: "水", plastic: "水", resource: "第2・4木" },
      exceptions: [
        ["2026-01-01", "burnable", "skip"], ["2026-05-04", "burnable", "skip"], ["2026-12-30", "*", "skip"],
        ["2026-12-31", "burnable", "skip"],
      ],
    },
    {
      key: "kitakata-3", name: "北方町 ③",
      area: "角田・笠下・川水流・上崎",
      rules: { burnable: "火・金", unburnable: "水", can_bottle: "水", plastic: "水", resource: "第2・4木" },
      exceptions: [
        ["2026-01-02", "burnable", "skip"], ["2026-05-05", "burnable", "skip"], ["2026-12-30", "*", "skip"],
      ],
    },
    {
      key: "kitakata-4", name: "北方町 ④",
      area: "蔵田・早日渡・早中・早上・八峡・三ケ村・椎畑",
      rules: { burnable: "月・木", unburnable: "月", can_bottle: "月", plastic: "月", resource: "第2・4火" },
      exceptions: [
        ["2026-01-01", "burnable", "skip"], ["2026-05-04", "*", "skip"], ["2026-09-22", "resource", "skip"],
        ["2026-09-29", "resource", "add"], ["2026-12-31", "burnable", "skip"],
      ],
    },
    {
      key: "kitakata-5", name: "北方町 ⑤",
      area: "滝下・日平・槇峰・美々地・菅原",
      rules: { burnable: "火・金", unburnable: "木", can_bottle: "木", plastic: "木", resource: "第2・4月" },
      exceptions: [
        ["2026-01-01", "*", "skip"], ["2026-01-02", "burnable", "skip"], ["2026-05-05", "burnable", "skip"],
        ["2026-11-23", "resource", "skip"], ["2026-11-30", "resource", "add"], ["2026-12-31", "*", "skip"],
      ],
    },
    {
      key: "kitakata-6", name: "北方町 ⑥",
      area: "藤の木・板下・板上・二股",
      rules: { burnable: "火・金", unburnable: "火", can_bottle: "火", plastic: "火", resource: "第2・4水" },
      exceptions: [
        ["2026-01-02", "burnable", "skip"], ["2026-05-05", "*", "skip"], ["2026-09-23", "resource", "skip"],
        ["2026-09-30", "resource", "add"], ["2026-12-29", "unburnable", "skip"], ["2026-12-29", "can_bottle", "skip"],
        ["2026-12-29", "plastic", "skip"],
      ],
    },
    {
      key: "kitakata-7", name: "北方町 ⑦",
      area: "下鹿川・上鹿川",
      rules: { burnable: "月・木", unburnable: "木", can_bottle: "木", plastic: "木", resource: "第2・4月" },
      exceptions: [
        ["2026-01-01", "*", "skip"], ["2026-05-04", "burnable", "skip"], ["2026-11-23", "resource", "skip"],
        ["2026-11-30", "resource", "add"], ["2026-12-31", "*", "skip"],
      ],
    },
    {
      key: "kitaura", name: "北浦町",
      area: "北浦町全域",
      rules: { burnable: "月・水・金", unburnable: "第2・4木", can_bottle: "第1・3火", plastic: "第1・3木", resource: "第2・4火" },
      exceptions: [
        ["2026-01-01", "plastic", "skip"], ["2026-01-02", "burnable", "skip"], ["2026-01-08", "unburnable", "skip"],
        ["2026-01-08", "plastic", "add"], ["2026-01-12", "burnable", "skip"], ["2026-01-15", "unburnable", "add"],
        ["2026-01-15", "plastic", "skip"], ["2026-01-22", "unburnable", "skip"], ["2026-01-22", "plastic", "add"],
        ["2026-01-29", "unburnable", "add"], ["2026-02-11", "burnable", "skip"], ["2026-02-23", "burnable", "skip"],
        ["2026-03-20", "burnable", "skip"], ["2026-04-29", "burnable", "skip"], ["2026-05-04", "burnable", "skip"],
        ["2026-05-05", "can_bottle", "skip"], ["2026-05-06", "burnable", "skip"], ["2026-05-12", "can_bottle", "add"],
        ["2026-07-20", "burnable", "skip"], ["2026-08-11", "resource", "skip"], ["2026-08-18", "resource", "add"],
        ["2026-09-21", "burnable", "skip"], ["2026-09-22", "resource", "skip"], ["2026-09-23", "burnable", "skip"],
        ["2026-09-29", "resource", "add"], ["2026-10-12", "burnable", "skip"], ["2026-11-03", "can_bottle", "skip"],
        ["2026-11-10", "can_bottle", "add"], ["2026-11-23", "burnable", "skip"], ["2026-12-30", "burnable", "skip"],
      ],
    },
    {
      key: "kitagawa-1", name: "北川町 ①",
      area: "下塚・松瀬・葛葉・瀬口",
      rules: { burnable: "月・木", unburnable: "第1・3月", can_bottle: "第2・4月", plastic: "月", resource: "第1・3金" },
      exceptions: [
        ["2026-01-01", "burnable", "skip"], ["2026-01-02", "resource", "skip"], ["2026-05-04", "*", "skip"],
        ["2026-07-20", "unburnable", "skip"], ["2026-09-21", "unburnable", "skip"], ["2026-12-31", "burnable", "skip"],
      ],
    },
    {
      key: "kitagawa-2", name: "北川町 ②",
      area: "深瀬・熊田・白石",
      rules: { burnable: "火・金", unburnable: "第1・3水", can_bottle: "第2・4水", plastic: "水", resource: "第1・3木" },
      exceptions: [
        ["2026-01-01", "resource", "skip"], ["2026-01-02", "burnable", "skip"], ["2026-05-05", "burnable", "skip"],
        ["2026-05-06", "unburnable", "skip"], ["2026-12-30", "plastic", "skip"],
      ],
    },
    {
      key: "kitagawa-3", name: "北川町 ③",
      area: "深崎・八戸・下赤・上赤・祝子川",
      rules: { burnable: "火・金", unburnable: "第1・3火", can_bottle: "第2・4火", plastic: "火", resource: "第1・3月" },
      exceptions: [
        ["2026-01-02", "burnable", "skip"], ["2026-05-04", "resource", "skip"], ["2026-05-05", "*", "skip"],
        ["2026-11-03", "unburnable", "skip"], ["2026-12-29", "plastic", "skip"],
      ],
    },
    {
      key: "kitagawa-4", name: "北川町 ④",
      area: "家田・川坂",
      rules: { burnable: "火・金", unburnable: "第1・3金", can_bottle: "第2・4金", plastic: "金", resource: "第1・3木" },
      exceptions: [
        ["2026-01-01", "resource", "skip"], ["2026-01-02", "*", "skip"], ["2026-03-20", "unburnable", "skip"],
        ["2026-05-05", "burnable", "skip"],
      ],
    },
    {
      key: "kitagawa-5", name: "北川町 ⑤",
      area: "飛石・本村・俵野",
      rules: { burnable: "月・木", unburnable: "第1・3木", can_bottle: "第2・4木", plastic: "木", resource: "第1・3火" },
      exceptions: [
        ["2026-01-01", "*", "skip"], ["2026-05-04", "burnable", "skip"], ["2026-05-05", "resource", "skip"],
        ["2026-12-31", "*", "skip"],
      ],
    },
  ],

  // 町名|よみ|地区|備考（北川町はカレンダーの地区名が住所に含まれないため、地区名を備考に記載）
  towns: `
中の瀬町|なかのせまち|old-1
川原崎町|かわらさきまち|old-1
昭和町|しょうわまち|old-1
日の出町|ひのでまち|old-1
桜園町|さくらぞのまち|old-1
天神小路|てんじんこうじ|old-1
本小路|ほんこうじ|old-1
東本小路|ひがしほんこうじ|old-1
北町|きたまち|old-1
柳沢町|やなざわまち|old-1
桜小路|さくらこうじ|old-1
本町|ほんまち|old-1
南町|みなみまち|old-1
中町|なかまち|old-1
中央通|ちゅうおうどおり|old-1
須崎町|すざきまち|old-1
船倉町|ふなぐらまち|old-1
新町|しんまち|old-1
稲葉崎町|いなばざきまち|old-2
樫山町|かしやままち|old-2
夏田町|なつたまち|old-2
尾崎町|おざきまち|old-2
桜ケ丘|さくらがおか|old-2
山月町|やまつきまち|old-2
佐野町|さのまち|old-2
祝子町|ほうりまち|old-2
柚木町|ゆうぎまち|old-2
宇和田町|うわだまち|old-2
鹿狩瀬町|かがせまち|old-2
大野町|おおのまち|old-2
妙町|みょうまち|old-2
桑平町|くわひらまち|old-2
宮長町|みやながまち|old-2
富美山町|とみやままち|old-2|今山ニュータウン・グリーンヒルあさひ台・岡富山ニュータウンを含む
中川原町|なかがわらまち|old-3
北小路|きたこうじ|old-3
高千穂通|たかちほどおり|old-3
祇園町|ぎおんまち|old-3
博労町|ばくろうまち|old-3
瀬之口町|せのくちまち|old-3
恵比須町|えびすまち|old-3
紺屋町|こんやまち|old-3
萩町|はぎまち|old-3
幸町|さいわいまち|old-3
栄町|さかえまち|old-3
山下町|やましたまち|old-3|グリーンヒルあさひ台を除く
古川町|ふるかわまち|old-3
松山町|まつやままち|old-3
小峰町|こみねまち|old-3
高野町|たかのまち|old-3
平田町|ひらたまち|old-3
舞野町|まいのまち|old-3
天下町|あもりまち|old-3
吉野町|よしのまち|old-3
貝の畑町|かいのはたまち|old-3
細見町|ほそみまち|old-3
岡元町|おかもとまち|old-3
小川町|こがわまち|old-3
行縢町|むかばきまち|old-3
岡富町|おかとみまち|old-3|多々良土地区画整理区域を含む。今山ニュータウン・岡富山ニュータウンを除く
野田|のた|old-4
野田町|のたまち|old-4
野地町|のじまち|old-4
大貫町|おおぬきまち|old-4
西階町|にししなまち|old-4
大峡町|おおかいまち|old-5
差木野町|さしきのまち|old-5
須佐町|すさまち|old-5
鹿小路|かしょうじ|old-5
追内町|おいうちまち|old-5
白石町|しろいしまち|old-5
水尻町|みずしりまち|old-5
東海町|とうみまち|old-5
川島町|かわしままち|old-5
無鹿町|むしかまち|old-5
二ツ島町|ふたつしままち|old-5
牧町|まきまち|old-5
大武町|おおだけまち|old-5
粟野名町|あわのみょうまち|old-5
柚の木田町|ゆのきだまち|old-5
大門町|おおかどまち|old-5
神戸町|こうべまち|old-5
安井町|やすいまち|old-5
浦城町|うらしろまち|old-5
須美江町|すみえまち|old-5
熊野江町|くまのえまち|old-5
島浦町|しまうらまち|old-6
浜砂|はまご|old-6
東浜砂町|ひがしはまごまち|old-6
長浜町|ながはままち|old-6
卸本町|おろしほんまち|old-6
出北|いできた|old-6
惣領町|そうりょうまち|old-6
別府町|びゅうまち|old-6
浜町|はままち|old-6
石田町|いしだまち|old-7
上伊形町|かみいがだまち|old-7
伊形町|いがだまち|old-7
下伊形町|しもいがだまち|old-7
北一ケ岡|きたひとつがおか|old-7
南一ケ岡|みなみひとつがおか|old-7
出口町|いでぐちまち|old-8
西小路|さいこうじ|old-8
上大瀬町|かみおおせまち|old-8
北新小路|きたしんこうじ|old-8
新小路|しんこうじ|old-8
恒富町|つねとみまち|old-8
古城町|ふるしろまち|old-8
大瀬町|おおせまち|old-8
三ツ瀬町|みつぜまち|old-8
永池町|ながいけまち|old-8
春日町|かすがまち|old-8
安賀多町|あがたまち|old-8
旭町|あさひまち|old-8
構口町|かまえぐちまち|old-8
愛宕町|あたごまち|old-8
共栄町|きょうえいまち|old-8
伊達町|だてまち|old-8
三須町|みすまち|old-8
小野町|このまち|old-8
下三輪町|しもみわまち|old-8
中三輪町|なかみわまち|old-8
上三輪町|かみみわまち|old-8
松原町|まつばらまち|old-9
新浜町|しんはままち|old-9
土々呂町|ととろまち|old-9
櫛津町|くしつまち|old-9
妙見町|みょうけんまち|old-9
鯛名町|たいなまち|old-9
赤水町|あかみずまち|old-9
方財町|ほうざいまち|old-9
緑ケ丘|みどりがおか|old-9
旭ケ丘|あさひがおか|old-9
中島町|なかしままち|old-10
塩浜町|しおはままち|old-10
鶴ケ丘|つるがおか|old-10
平原町|ひらばるまち|old-10
若葉町|わかばまち|old-10
沖田町|おきたまち|old-10
片田町|かたたまち|old-10
山下町|やましたまち|old-2|グリーンヒルあさひ台
岡富町|おかとみまち|old-2|今山ニュータウン・岡富山ニュータウン
北方町曽木|きたかたまちそき|kitakata-1
北方町うそ越|きたかたまちうそごえ|kitakata-1
北方町北久保山|きたかたまちきたくぼやま|kitakata-2
北方町南久保山|きたかたまちみなみくぼやま|kitakata-2
北方町角田|きたかたまちつのだ|kitakata-3
北方町笠下|きたかたまちかさした|kitakata-3
北方町川水流|きたかたまちかわずる|kitakata-3
北方町上崎|きたかたまちかみざき|kitakata-3
北方町蔵田|きたかたまちくらた|kitakata-4
北方町早日渡|きたかたまちはやひと|kitakata-4
北方町早中|きたかたまちはやなか|kitakata-4
北方町早上|きたかたまちはやかみ|kitakata-4
北方町八峡|きたかたまちやかい|kitakata-4
北方町三ケ村|きたかたまちさんがむら|kitakata-4
北方町椎畑|きたかたまちしいばた|kitakata-4
北方町滝下|きたかたまちたきした|kitakata-5
北方町日平|きたかたまちひびら|kitakata-5
北方町槇峰|きたかたまちまきみね|kitakata-5
北方町美々地|きたかたまちみみち|kitakata-5
北方町菅原|きたかたまちすげばる|kitakata-5
北方町藤の木|きたかたまちふじのき|kitakata-6
北方町板下|きたかたまちいたしも|kitakata-6
北方町板上|きたかたまちいたかみ|kitakata-6
北方町二股|きたかたまちふたまた|kitakata-6
北方町下鹿川|きたかたまちしもししがわ|kitakata-7
北方町上鹿川|きたかたまちかみししがわ|kitakata-7
北浦町市振|きたうらまちいちぶり|kitaura
北浦町古江|きたうらまちふるえ|kitaura
北浦町三川内|きたうらまちみかわうち|kitaura
北浦町宮野浦|きたうらまちみやのうら|kitaura
北川町|きたがわまち|kitagawa-1|下塚・松瀬・葛葉・瀬口
北川町|きたがわまち|kitagawa-2|深瀬・熊田・白石
北川町|きたがわまち|kitagawa-3|深崎・八戸・下赤・上赤・祝子川
北川町|きたがわまち|kitagawa-4|家田・川坂
北川町|きたがわまち|kitagawa-5|飛石・本村・俵野
`,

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
