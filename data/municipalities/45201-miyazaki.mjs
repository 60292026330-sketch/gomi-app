// ── 宮崎市（45201）令和8年度 ─────────────────────────────────────────────
// 出典（2026年12月確認）
//   ・令和8年度「家庭ごみ・資源物収集日程表」（地区別カレンダー 12地区）
//     https://www.city.miyazaki.miyazaki.jp/life/trash/trash_calendar/339776.html
//   ・【家庭ごみの出し方など】令和8年度（分け方・出し方の一覧）
//   ・ごみ・資源物収集日程区域 一覧表【50音順】（町名 → 地区）
// 収集日の表記はカレンダーに書かれているとおりに記載している。

const BASE = "https://www.city.miyazaki.miyazaki.jp";

export default {
  code: "45201",
  officialUrl: `${BASE}/life/trash/`,
  oversizedPhone: "0985-25-2111",
  oversizedUrl: `${BASE}/life/trash/fractionation/34204.html`,
  putOutTime: "8:30",
  validFrom: "2026-04-01",
  validTo: "2027-03-31",
  sources: [
    `${BASE}/life/trash/trash_calendar/339776.html`,
    `${BASE}/fs/8/7/3/7/5/0/_/13______________8__.pdf`,
    `${BASE}/fs/7/4/8/9/0/5/_/732054.pdf`,
  ],
  notes: [
    "ごみは収集日の朝8時30分までに、決められた場所に出してください。",
    "燃やせるごみ・燃やせないごみは、市の指定収集袋で出してください。",
    "資源物は「45リットル以下の無色透明袋」または「無色半透明のレジ袋」で出してください。二重袋にしないでください。",
    "一度に出せる量は5袋までです。",
    "ボタン電池は収集しません。電器店などの回収協力店に持って行ってください。",
    "充電式電池（モバイルバッテリーなど）はごみに出さないでください。発火して大変危険です。",
  ],

  // 区分（kind は共通の種類、label は宮崎市での呼び名）
  categories: [
    { kind: "burnable", label: "燃やせるごみ", note: "指定袋（赤色）" },
    { kind: "unburnable", label: "燃やせないごみ", note: "指定袋（青色）" },
    { kind: "plastic", label: "プラスチック製容器包装", note: "汚れているものは燃やせるごみへ" },
    { kind: "pet_bottle", label: "ペットボトル", note: "無色透明のもの。キャップとラベルは外す" },
    { kind: "can_bottle", label: "空き缶・空きびん", note: "缶は20cm未満の飲料・食用缶" },
    { kind: "metal", label: "金属類", note: "鍋・電子レンジ・スプレー缶・20cm以上の缶など" },
    { kind: "hazardous", label: "その他資源物", note: "蛍光管・破砕困難物・水銀式体温計・温度計・乾電池" },
    { kind: "resource", label: "古布・古紙", note: "第5週は収集しません。種類ごとにひもでしばる" },
    { kind: "oversized", label: "粗大ごみ", note: "たて・よこ・高さのいずれかが1m以上のもの。申込制" },
    { kind: "appliance", label: "家電リサイクル法の対象品", note: "市では収集しません" },
    { kind: "dropoff", label: "拠点回収", note: "使用済み小型家電・家庭用廃食用油など" },
    { kind: "not_collected", label: "市では収集しないもの", note: "" },
  ],
  kindMap: {},

  // 収集地区と収集日（令和8年度カレンダーのとおり）
  // exceptions: [日付, 種類("*"=すべて), "skip"(休み) | "add"(振替で収集)]
  districts: [
    {
      key: "kita-a", name: "北A",
      area: "大淀川から北側。主に国道10号・220号から西側。ただし、すべての住吉地域を含む。",
      rules: { burnable: "月・木", unburnable: "第1水", metal: "第1水", plastic: "金", pet_bottle: "第1・3火", can_bottle: "第2・4火", hazardous: "第3水", resource: "第1〜4金" },
      exceptions: [["2026-12-31", "*", "skip"], ["2027-01-01", "*", "skip"], ["2027-01-29", "resource", "add"]],
    },
    {
      key: "kita-b", name: "北B",
      area: "大淀川から北側。主に国道10号・220号から東側。ただし、すべての住吉地域を除く。",
      rules: { burnable: "月・木", unburnable: "第2水", metal: "第2水", plastic: "金", pet_bottle: "第2・4火", can_bottle: "第1・3火", hazardous: "第4水", resource: "第1〜4火" },
      exceptions: [["2026-12-31", "*", "skip"], ["2027-01-01", "*", "skip"]],
    },
    {
      key: "minami-a", name: "南A",
      area: "大淀川から南側。国道269号から西側、または、加江田川から南側。ただし、鏡洲地区全域を含む。",
      rules: { burnable: "火・金", unburnable: "第3月", metal: "第3月", plastic: "水", pet_bottle: "第1・3木", can_bottle: "第2・4木", hazardous: "第1水", resource: "第1〜4月" },
      exceptions: [["2026-12-30", "*", "skip"], ["2027-01-01", "*", "skip"]],
    },
    {
      key: "minami-b", name: "南B",
      area: "大淀川から南側。国道269号から東側、かつ、加江田川から北側。ただし、鏡洲地区を除く。",
      rules: { burnable: "火・金", unburnable: "第4月", metal: "第4月", plastic: "水", pet_bottle: "第2・4木", can_bottle: "第1・3木", hazardous: "第2水", resource: "第1〜4木" },
      exceptions: [["2026-12-30", "*", "skip"], ["2027-01-01", "*", "skip"]],
    },
    {
      key: "sadowara-n", name: "佐土原地区 北部",
      area: "上田島全域／新城／下田島の一部地域／上江／佐賀利／田島／天神／田ノ上／徳ヶ渕／福島／元村／宮本／奈良木／原／梅野／平松／春日台／久谷／大炊田／二ツ立／下富田全域／松小路全域",
      rules: { burnable: "月・木", unburnable: "第1火", metal: "第1火", plastic: "水", pet_bottle: "第1・3金", can_bottle: "第2・4金", hazardous: "第3火", resource: "第1〜4水" },
      exceptions: [["2026-12-30", "*", "skip"], ["2026-12-31", "*", "skip"], ["2027-01-01", "*", "skip"], ["2027-01-29", "pet_bottle", "add"]],
    },
    {
      key: "sadowara-s", name: "佐土原地区 南部",
      area: "西上那珂全域／東上那珂全域／黒田／下那珂全域／尾原／平小牧／成枝／馬場／浮橋／岡／北園／亀田／小牧台／光陽台／久峰／東小牧／パークヴィラ／仲町／新町／熊牟田／竹ヶ島／明神山／前牟田／浜松／東下山／西下山／片瀬原全域／原口／石崎全域／永田／下田島の一部地域／東町／上町／旭町／光ヶ丘全域／広瀬台／ひろせ台",
      rules: { burnable: "火・金", unburnable: "第1月", metal: "第1月", plastic: "水", pet_bottle: "第1・3木", can_bottle: "第2・4木", hazardous: "第3月", resource: "第1〜4水" },
      exceptions: [["2026-12-30", "*", "skip"], ["2027-01-01", "*", "skip"]],
    },
    {
      key: "tano-1", name: "田野地区 1班",
      area: "今村／コスモ／船ヶ山／さくら台／二ツ山／二ツ山団地／中尾／石久保／旧雇用促進住宅／前平天神／梅谷／山住ニュータウン／下井倉／上井倉／上井倉団地／北寺町／南寺町／中渡瀬／あけぼの／仏堂園／新村／尾脇／あおき台／倉谷／築地原／持田／楠原／黒草／元野／片井野／籠／桜ケ丘／七野／塩水／唐仁田／天神／八重／野崎／松山／上ノ原／白砂ヶ尾／南原団地／南原／朝日町／合又（旧国道・市道籠梅谷線南側・市道西側）／明神原（旧国道・市道籠梅谷線南側）／下桜町（県道東側）",
      rules: { burnable: "月・木", unburnable: "第1火", metal: "第1火", plastic: "金", pet_bottle: "第2・4水", can_bottle: "第1・3水", hazardous: "第2月", resource: "第1〜4水" },
      exceptions: [["2026-12-31", "*", "skip"], ["2027-01-01", "*", "skip"]],
    },
    {
      key: "tano-2", name: "田野地区 2班",
      area: "上学ノ木／下学ノ木／稲荷町／仲町／本町／中原／上桜町／中桜町／西桜町／西桜団地／東桜町／木材町／木材町団地／北桜町／向町／光町／市営光団地／県営光団地／公園台／北公園台／上屋敷／下屋敷／仮屋原／三角寺／法光坊／上鶴瀬／下鶴瀬／堀口／灰ヶ野／鹿村野／合又（市道東側）／明神原（旧国道・市道籠梅谷線北側）／下桜町（県道西側）",
      rules: { burnable: "火・金", unburnable: "第2火", metal: "第2火", plastic: "木", pet_bottle: "第1・3水", can_bottle: "第2・4水", hazardous: "第3月", resource: "第1〜4水" },
      exceptions: [["2026-12-31", "*", "skip"], ["2027-01-01", "*", "skip"]],
    },
    {
      key: "takaoka-1a", name: "高岡地区 1班（缶・びん①）",
      area: "東区／井上／町／中村／丸山／丸山北団地／丸山東団地／飯田／中山／粟野／サンコーポラス粟野／花見／城ヶ峰",
      rules: { burnable: "火・金", unburnable: "第1月", metal: "第1月", plastic: "木", pet_bottle: "第2・4水", can_bottle: "第2・4月", hazardous: "第2水", resource: "第1〜4水" },
      exceptions: [["2026-12-31", "*", "skip"], ["2027-01-01", "*", "skip"]],
    },
    {
      key: "takaoka-1b", name: "高岡地区 1班（缶・びん②）",
      area: "赤谷／川原田／楠見／片前／去川／和石／川口／梁瀬／深水／小田元／久木野／田之平／瀬越",
      rules: { burnable: "火・金", unburnable: "第1月", metal: "第1月", plastic: "木", pet_bottle: "第2・4水", can_bottle: "第1・3水", hazardous: "第2水", resource: "第1〜4水" },
      exceptions: [["2026-12-31", "*", "skip"], ["2027-01-01", "*", "skip"]],
    },
    {
      key: "takaoka-2", name: "高岡地区 2班",
      area: "押田／南城寺／板ヶ八重／田中／原田／上新田／下新田／西区／五区／高浜／小山田／宮水流／麓／下倉／的野／上倉／柞木橋／内之八重／祇園台",
      rules: { burnable: "月・木", unburnable: "第3月", metal: "第3月", plastic: "金", pet_bottle: "第2・4火", can_bottle: "第1・3火", hazardous: "第1水", resource: "第1〜4水" },
      exceptions: [["2026-12-31", "*", "skip"], ["2027-01-01", "*", "skip"]],
    },
    {
      key: "kiyotake-n", name: "清武地区 北部",
      area: "上加納／上中野／かのう台／下中野／南加納／第2池田台／加納ケ丘／下加納／第3池田台／ニュータウン飛鳥／ニュー池田台／クリーン池田台／桜渕／黒北／美ヶ丘団地／庵屋／船引（正手、西新町等を除く）／新町（自治会名）",
      rules: { burnable: "月・木", unburnable: "第3火", metal: "第3火", plastic: "金", pet_bottle: "第1・3水", can_bottle: "第2・4水", hazardous: "第1火", resource: "第1〜4水" },
      exceptions: [["2026-12-31", "*", "skip"], ["2027-01-01", "*", "skip"]],
    },
    {
      key: "kiyotake-s", name: "清武地区 南部",
      area: "正手／西新町／尾平／沓掛／上大久保／下大久保／谷ノ口／南谷の口／松ノ木田／岡／くつかけ台／下今泉／上今泉／丸目／松叶／永山／黒坂／永田／上木原／中木原／下木原（自治会名）",
      rules: { burnable: "火・金", unburnable: "第4火", metal: "第4火", plastic: "木", pet_bottle: "第2・4水", can_bottle: "第1・3水", hazardous: "第2火", resource: "第1〜4水" },
      exceptions: [["2026-12-31", "*", "skip"], ["2027-01-01", "*", "skip"]],
    },
    {
      key: "kiyotake-ishizaka", name: "清武地区 南部（石坂地区）",
      area: "石坂地区は、毎月第1月曜日にすべてのごみ・資源物（粗大ごみを除く）を収集します。",
      rules: { burnable: "第1月", unburnable: "第1月", metal: "第1月", plastic: "第1月", pet_bottle: "第1月", can_bottle: "第1月", hazardous: "第1月", resource: "第1月" },
      exceptions: [],
    },
  ],

  // 町名 → 地区（「ごみ・資源物収集日程区域 一覧表」より）
  // 書式: 町名|よみ|地区キー|備考   {1-5} は 1〜5 に展開する
  towns: `
青島{1-6}丁目|あおしま{1-6}ちょうめ|minami-a
青島西{1-2}丁目|あおしまにし{1-2}ちょうめ|minami-a
青葉町|あおばちょう|kita-b
赤江|あかえ|minami-b
旭{1-2}丁目|あさひ{1-2}ちょうめ|kita-b
吾妻町|あづまちょう|kita-b
跡江|あとえ|minami-a
有田|ありた|minami-a
阿波岐原町|あわきがはらちょう|kita-b
生目|いきめ|minami-a
生目台西{1-5}丁目|いきめだいにし{1-5}ちょうめ|minami-a
生目台東{1-5}丁目|いきめだいひがし{1-5}ちょうめ|minami-a
池内町|いけうちちょう|kita-a
一の宮町|いちのみやちょう|kita-b
糸原|いとばる|kita-a
上野町|かみのまち|kita-a
浮田|うきた|minami-a
浮城町|うきのじょうちょう|kita-b
内海|うちうみ|minami-a
瓜生野|うりゅうの|kita-a
永楽町|えいらくちょう|kita-b
江平町1丁目|えひらちょう1ちょうめ|kita-b
江平中町|えひらなかまち|kita-b
江平西{1-2}丁目|えひらにし{1-2}ちょうめ|kita-a
江平東{1-2}丁目|えひらひがし{1-2}ちょうめ|kita-b
江平東町|えひらひがしまち|kita-b
老松{1-2}丁目|おいまつ{1-2}ちょうめ|kita-b
大島町|おおしまちょう|kita-b
大瀬町|おおせまち|kita-a
太田{1-4}丁目|おおた{1-4}ちょうめ|minami-b
大塚台西{1-3}丁目|おおつかだいにし{1-3}ちょうめ|minami-a
大塚台東{1-2}丁目|おおつかだいひがし{1-2}ちょうめ|minami-a
大塚町|おおつかちょう|minami-a
大坪町|おおつぼちょう|minami-a|国道269号から西側
大坪町|おおつぼちょう|minami-b|国道269号から東側
大坪西{1-2}丁目|おおつぼにし{1-2}ちょうめ|minami-a
大坪東{1-3}丁目|おおつぼひがし{1-3}ちょうめ|minami-b
大橋{1-3}丁目|おおはし{1-3}ちょうめ|kita-a
大淀{1-4}丁目|おおよど{1-4}ちょうめ|minami-b
小戸町|おどちょう|kita-b
折生迫|おりゅうざこ|minami-a
加江田|かえだ|minami-a|加江田川から南側
加江田|かえだ|minami-b|加江田川から北側
薫る坂{1-2}丁目|かおるざか{1-2}ちょうめ|minami-a
鏡洲|かがみず|minami-a
学園木花台北{1-3}丁目|がくえんきばなだいきた{1-3}ちょうめ|minami-b
学園木花台桜{1-2}丁目|がくえんきばなだいさくら{1-2}ちょうめ|minami-b
学園木花台西{1-2}丁目|がくえんきばなだいにし{1-2}ちょうめ|minami-b
学園木花台南{1-3}丁目|がくえんきばなだいみなみ{1-3}ちょうめ|minami-b
柏原|かしわばる|minami-a
金崎|かねざき|kita-a
上北方|かみきたかた|kita-a
川原町|かわらまち|kita-b
祇園{1-4}丁目|ぎおん{1-4}ちょうめ|kita-a
北川内町|きたかわうちちょう|minami-a
北権現町|きたごんげんちょう|kita-b
北高松町|きたたかまつちょう|kita-a
希望ケ丘{1-4}丁目|きぼうがおか{1-4}ちょうめ|minami-b
京塚{1-2}丁目|きょうづか{1-2}ちょうめ|minami-b
京塚町|きょうづかちょう|minami-b
清武町（南部）|きよたけちょう なんぶ|kiyotake-s|地区の一覧から確認してください
清武町（北部）|きよたけちょう ほくぶ|kiyotake-n|地区の一覧から確認してください
霧島{1-5}丁目|きりしま{1-5}ちょうめ|kita-a
郡司分|ぐじぶん|minami-b
熊野|くまの|minami-b
源藤町|げんどうちょう|minami-b
江南{1-4}丁目|こうなん{1-4}ちょうめ|minami-a
小松|こまつ|minami-a
小松台北町|こまつだいきたまち|minami-a
小松台西{1-3}丁目|こまつだいにし{1-3}ちょうめ|minami-a
小松台東{1-3}丁目|こまつだいひがし{1-3}ちょうめ|minami-a
小松台南町|こまつだいみなみまち|minami-a
権現町|ごんげんちょう|kita-b
桜ヶ丘町|さくらがおかちょう|minami-a
桜町|さくらまち|kita-b
佐土原町（南部）|さどわらちょう なんぶ|sadowara-s|地区の一覧から確認してください
佐土原町（北部）|さどわらちょう ほくぶ|sadowara-n|地区の一覧から確認してください
塩路|しおじ|kita-a
潮見町|しおみちょう|kita-b
島之内|しまのうち|kita-a
清水{1-3}丁目|しみず{1-3}ちょうめ|kita-a
下北方町|しもきたかたちょう|kita-a|国道10号から西側
下北方町|しもきたかたちょう|kita-b|国道10号から東側
下原町|しもはらちょう|kita-b
昭栄町|しょうえいちょう|kita-b
城ヶ崎{1-4}丁目|じょうがさき{1-4}ちょうめ|minami-b
浄土江町|じょうどえちょう|kita-b
昭和町|しょうわちょう|kita-b
新栄町|しんえいちょう|kita-b
神宮{1-2}丁目|じんぐう{1-2}ちょうめ|kita-a
神宮町|じんぐうちょう|kita-a
神宮西{1-2}丁目|じんぐうにし{1-2}ちょうめ|kita-a
神宮東{1-3}丁目|じんぐうひがし{1-3}ちょうめ|kita-a|国道10号から西側
神宮東{1-3}丁目|じんぐうひがし{1-3}ちょうめ|kita-b|国道10号から東側
新城町|しんじょうちょう|kita-b
新別府町|しんびゅうちょう|kita-b
末広{1-2}丁目|すえひろ{1-2}ちょうめ|kita-a
瀬頭{1-2}丁目|せがしら{1-2}ちょうめ|kita-b
瀬頭町|せがしらちょう|kita-b
曽師町|そしちょう|kita-b
大王町|だいおうちょう|kita-b
大工{1-3}丁目|だいく{1-3}ちょうめ|kita-a
高岡町（1班 缶・びん①）|たかおかちょう|takaoka-1a|地区の一覧から確認してください
高岡町（1班 缶・びん②）|たかおかちょう|takaoka-1b|地区の一覧から確認してください
高岡町（2班）|たかおかちょう|takaoka-2|地区の一覧から確認してください
高洲町|たかすちょう|kita-b
高千穂通{1-2}丁目|たかちほどおり{1-2}ちょうめ|kita-b
高松町|たかまつちょう|kita-a
田代町|たしろちょう|kita-b
橘通西{1-5}丁目|たちばなどおりにし{1-5}ちょうめ|kita-a
橘通東{1-5}丁目|たちばなどおりひがし{1-5}ちょうめ|kita-b
谷川{1-3}丁目|たにがわ{1-3}ちょうめ|minami-b
谷川町3丁目|たにがわちょう3ちょうめ|minami-b
田野町（1班）|たのちょう|tano-1|地区の一覧から確認してください
田野町（2班）|たのちょう|tano-2|地区の一覧から確認してください
田吉|たよし|minami-b
千草町|ちぐさちょう|kita-a
中央通|ちゅうおうどおり|kita-a
月見ヶ丘{1-7}丁目|つきみがおか{1-7}ちょうめ|minami-b
堤内|つつみうち|kita-a
恒久|つねひさ|minami-a|国道269号から西側
恒久|つねひさ|minami-b|国道269号から東側
恒久{1-6}丁目|つねひさ{1-6}ちょうめ|minami-b
恒久南{1-4}丁目|つねひさみなみ{1-4}ちょうめ|minami-b
鶴島{1-3}丁目|つるのしま{1-3}ちょうめ|kita-a
出来島町|できじまちょう|kita-b
天満{1-3}丁目|てんまん{1-3}ちょうめ|minami-b
天満町|てんまんちょう|minami-b
東宮{1-2}丁目|とうぐう{1-2}ちょうめ|minami-b
富吉|とみよし|minami-a
中津瀬町|なかつせちょう|kita-a
中西町|なかにしちょう|kita-b
長嶺|ながみね|minami-a
中村西{1-3}丁目|なかむらにし{1-3}ちょうめ|minami-b
中村東{1-3}丁目|なかむらひがし{1-3}ちょうめ|minami-b
波島{1-2}丁目|なみしま{1-2}ちょうめ|kita-b
新名爪|にいなづめ|kita-a
西池町|にしいけちょう|kita-a
錦本町|にしきほんまち|kita-b
錦町|にしきまち|kita-b
西高松町|にしたかまつちょう|kita-a
花ヶ島町|はながしまちょう|kita-a|国道10号から西側
花ヶ島町|はながしまちょう|kita-b|国道10号から東側
花殿町|はなどのちょう|kita-a
花山手西{1-2}丁目|はなやまてにし{1-2}ちょうめ|minami-a
花山手東1丁目|はなやまてひがし1ちょうめ|minami-a|国道269号から西側
花山手東1丁目|はなやまてひがし1ちょうめ|minami-b|国道269号から東側
花山手東{2-3}丁目|はなやまてひがし{2-3}ちょうめ|minami-a
原町|はらまち|kita-a
稗原町|ひえばるちょう|kita-b
東大宮{1-4}丁目|ひがしおおみや{1-4}ちょうめ|kita-b
東大淀{1-2}丁目|ひがしおおよど{1-2}ちょうめ|minami-b
日ノ出町|ひのでちょう|kita-b
広島{1-2}丁目|ひろしま{1-2}ちょうめ|kita-b
広原|ひろはら|kita-a
福島町|ふくしまちょう|minami-a
福島町{1-3}丁目|ふくしまちょう{1-3}ちょうめ|minami-a
船塚{1-3}丁目|ふなつか{1-3}ちょうめ|kita-a
古城町|ふるじょうちょう|minami-a|国道269号から西側
古城町|ふるじょうちょう|minami-b|国道269号から東側
平和が丘北町|へいわがおかきたまち|kita-a
平和が丘西町|へいわがおかにしまち|kita-a
平和が丘東町|へいわがおかひがしまち|kita-a
別府町|べっぷちょう|kita-b
芳士|ほうじ|kita-a
細江|ほそえ|minami-a
堀川町|ほりかわちょう|kita-b
本郷{1-3}丁目|ほんごう{1-3}ちょうめ|minami-b
本郷北方|ほんごうきたかた|minami-b
本郷南方|ほんごうみなみかた|minami-b
前原町|まえばるちょう|kita-b
松橋{1-2}丁目|まつばし{1-2}ちょうめ|kita-a
松山{1-2}丁目|まつやま{1-2}ちょうめ|kita-b
まなび野{1-3}丁目|まなびの{1-3}ちょうめ|minami-b
丸島町|まるしまちょう|kita-b
丸山{1-2}丁目|まるやま{1-2}ちょうめ|kita-a
港{1-3}丁目|みなと{1-3}ちょうめ|kita-b
港東{1-3}丁目|みなとひがし{1-3}ちょうめ|kita-b
南方町|みなみかたちょう|kita-a
南高松町|みなみたかまつちょう|kita-a
南花ヶ島町|みなみはながしまちょう|kita-a|国道10号から西側
南花ヶ島町|みなみはながしまちょう|kita-b|国道10号から東側
南町3丁目|みなみまち3ちょうめ|minami-b
宮崎駅東{1-3}丁目|みやざきえきひがし{1-3}ちょうめ|kita-b
宮田町|みやたちょう|kita-b
宮の元町|みやのもとちょう|minami-b
宮脇町|みやわきちょう|kita-b
村角町|むらすみちょう|kita-b
元宮町|もとみやちょう|kita-a
柳丸町|やなぎまるちょう|kita-b
矢の先町|やのさきちょう|kita-a
山崎町|やまさきちょう|kita-b
大和町|やまとちょう|kita-b
吉野|よしの|kita-a
吉村町|よしむらちょう|kita-b
淀川{1-3}丁目|よどがわ{1-3}ちょうめ|minami-b
和知川原{1-3}丁目|わちがわら{1-3}ちょうめ|kita-a
`,

  // 宮崎市の「分け方・出し方」一覧（令和8年度）に書かれている品目だけを上書きする。
  // 書かれていない品目は標準ルールを表示し、「市の資料で確認を」と案内する。
  itemRules: {
    "frying-pan": [
      { kind: "metal", condition: "たて・よこ・高さのいずれも1m未満", notes: ["金属類の日に出す", "袋に入らないものは「金属類」と紙に書いて貼る"] },
      { kind: "oversized", condition: "いずれかが1m以上", notes: ["粗大ごみとして申し込む"] },
    ],
    pot: [
      { kind: "metal", condition: "金属製の鍋", notes: ["金属類の日に出す"] },
      { kind: "unburnable", condition: "土鍋（陶器）", notes: ["割れたものは新聞紙などで包み「キケン」と書く"] },
    ],
    kettle: [
      { kind: "metal", condition: "金属製のやかん", notes: ["金属類の日に出す"] },
      { kind: "unburnable", condition: "電気ポット・電気ケトル", notes: ["燃やせないごみ（家電製品）として出す"] },
    ],
    microwave: [
      { kind: "metal", condition: "たて・よこ・高さのいずれも1m未満", notes: ["電子レンジは金属類の日に出す", "袋に入らないものは「金属類」と紙に書いて貼る"] },
    ],
    "spray-can": [
      { kind: "metal", condition: "", notes: ["中身を使い切る", "火の気のない、風通しのよい屋外で穴をあけて出す"] },
    ],
    can: [
      { kind: "can_bottle", condition: "飲料・食用の缶（20cm未満）", notes: ["缶の中は必ずすすいで出す"] },
      { kind: "metal", condition: "20cm以上の缶、飲料・食用以外の缶", notes: ["金属類の日に出す"] },
    ],
    "glass-bottle": [
      { kind: "can_bottle", condition: "飲料・食品・医薬品のびん、乳白色以外の化粧品のびん", notes: ["びんの中は必ずすすいで出す", "金属製のキャップは空き缶と同じ袋に入れる"] },
    ],
    "pet-bottle": [
      { kind: "pet_bottle", condition: "飲料・しょうゆ・みりん・酒類などの無色透明のボトル", notes: ["キャップとラベルは必ず外して、プラスチック製容器包装へ"] },
      { kind: "burnable", condition: "色がついているもの・汚れているもの", notes: ["燃やせるごみへ"] },
    ],
    battery: [
      { kind: "hazardous", condition: "乾電池（アルカリ・マンガン・リチウム）", notes: ["その他資源物の日に出す"] },
      { kind: "dropoff", condition: "ボタン電池", notes: ["市では収集しない", "電器店などの「ボタン電池回収協力店」へ"] },
      { kind: "dropoff", condition: "充電式電池・モバイルバッテリー", notes: ["ごみに出さない（発火の危険）", "小型充電式電池の回収ボックスへ"] },
    ],
    "fluorescent-lamp": [
      { kind: "hazardous", condition: "蛍光管（LED以外）", notes: ["その他資源物の日に出す"] },
      { kind: "unburnable", condition: "割れた蛍光管・LED電球", notes: ["燃やせないごみへ"] },
    ],
    umbrella: [
      { kind: "unburnable", condition: "", notes: ["燃やせないごみへ"] },
    ],
    styrofoam: [
      { kind: "plastic", condition: "発泡スチロールの容器・トレイ・緩衝材", notes: ["二重袋にしないで出す"] },
      { kind: "burnable", condition: "汚れが落ちないもの", notes: ["燃やせるごみへ"] },
    ],
    "plastic-bag": [
      { kind: "plastic", condition: "レジ袋・ポリ袋・包装フィルム", notes: ["汚れているものは燃やせるごみへ"] },
    ],
    "bubble-wrap": [
      { kind: "plastic", condition: "", notes: ["緩衝材はプラスチック製容器包装へ"] },
    ],
    "plastic-container": [
      { kind: "plastic", condition: "食品のパック・カップ・トレイなど（プラマークがあるもの）", notes: ["汚れているものは燃やせるごみへ"] },
      { kind: "burnable", condition: "タッパーなどのプラスチック製品（プラマークがないもの）", notes: ["燃やせるごみへ"] },
    ],
    "shampoo-bottle": [
      { kind: "plastic", condition: "プラマークがあるボトル", notes: ["汚れているものは燃やせるごみへ"] },
    ],
    clothes: [
      { kind: "resource", condition: "古着・タオル・シーツ・毛布など", notes: ["雨の日は45リットル以下の無色透明の袋に入れて出す"] },
      { kind: "burnable", condition: "汚れているもの・ぬれているもの・綿や羽毛が入っているもの", notes: ["燃やせるごみへ"] },
    ],
    "towel-cloth": [
      { kind: "resource", condition: "", notes: ["古布として出す"] },
    ],
    newspaper: [
      { kind: "resource", condition: "", notes: ["種類ごとにひもでしばって出す"] },
    ],
    cardboard: [
      { kind: "resource", condition: "", notes: ["種類ごとにひもでしばって出す"] },
    ],
    "book-magazine": [
      { kind: "resource", condition: "", notes: ["雑がみとして、種類ごとにひもでしばって出す"] },
    ],
    "cooking-oil": [
      { kind: "dropoff", condition: "植物性の食用油", notes: ["市の施設などの回収ボックスへ（場所は市のホームページで確認）"] },
    ],
    smartphone: [
      { kind: "dropoff", condition: "", notes: ["使用済み小型家電の回収ボックスへ", "個人情報は消してから出す"] },
    ],
    fan: [
      { kind: "unburnable", condition: "1m未満の扇風機", notes: ["家電製品は燃やせないごみへ"] },
      { kind: "oversized", condition: "1m以上", notes: ["粗大ごみとして申し込む"] },
    ],
    heater: [
      { kind: "metal", condition: "石油ストーブ（1m未満）", notes: ["灯油や電池は抜いてから出す"] },
      { kind: "unburnable", condition: "電気ストーブ・ヒーター（1m未満）", notes: ["家電製品は燃やせないごみへ"] },
      { kind: "oversized", condition: "1m以上", notes: ["粗大ごみとして申し込む"] },
    ],
    "hair-dryer": [
      { kind: "unburnable", condition: "", notes: ["家電製品は燃やせないごみへ"] },
    ],
    vacuum: [
      { kind: "unburnable", condition: "", notes: ["家電製品は燃やせないごみへ", "電池やバッテリーは外す"] },
    ],
    shaver: [
      { kind: "unburnable", condition: "", notes: ["充電式電池は外して回収ボックスへ", "本体は燃やせないごみへ"] },
    ],
    "kitchen-knife": [
      { kind: "unburnable", condition: "", notes: ["新聞紙などで包み「キケン」と書いて出す"] },
    ],
    scissors: [
      { kind: "unburnable", condition: "", notes: ["新聞紙などで包み「キケン」と書いて出す"] },
    ],
    tv: [
      { kind: "appliance", condition: "", notes: ["市では収集しない", "購入した店や買い替える店に引き取りを依頼する", "家電リサイクル券センター 0120-319-640"] },
    ],
    refrigerator: [
      { kind: "appliance", condition: "冷蔵庫・冷凍庫", notes: ["市では収集しない", "購入した店や買い替える店に引き取りを依頼する", "家電リサイクル券センター 0120-319-640"] },
    ],
    "washing-machine": [
      { kind: "appliance", condition: "洗濯機・衣類乾燥機", notes: ["市では収集しない", "購入した店や買い替える店に引き取りを依頼する", "家電リサイクル券センター 0120-319-640"] },
    ],
    "air-conditioner": [
      { kind: "appliance", condition: "", notes: ["市では収集しない", "購入した店や買い替える店に引き取りを依頼する", "家電リサイクル券センター 0120-319-640"] },
    ],
    pc: [
      { kind: "dropoff", condition: "", notes: ["パソコン3R推進協会 03-5282-7685、またはメーカーの回収へ"] },
    ],
    "soil-sand": [
      { kind: "not_collected", condition: "", notes: ["土・石・砂は市では収集しない", "購入店や専門業者に相談する"] },
    ],
    "food-waste": [
      { kind: "burnable", condition: "", notes: ["生ごみは燃やせるごみへ"] },
    ],
    toy: [
      { kind: "burnable", condition: "プラスチック製のおもちゃ", notes: ["プラスチック製品は燃やせるごみへ"] },
    ],
    "cd-dvd": [
      { kind: "burnable", condition: "", notes: ["プラスチック製品は燃やせるごみへ"] },
    ],
    "rubber-eraser": [
      { kind: "burnable", condition: "", notes: ["ゴム製品は燃やせるごみへ"] },
    ],
  },
};
