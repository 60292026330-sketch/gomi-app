// ── 画面の言葉（多言語）──────────────────────────────────────────────────
// 画面の文言の基準は日本語（ja）。ほかの言語は src/client/locales/*.ts にあり、
// 選んだときだけ読み込む（最初に読み込むファイルを小さくするため）。
// ゴミの品目名・出し方などの「データの文」は、サーバー（D1）の翻訳辞書から言語ごとに受け取る（tc）。

import type { Lang, TranslationsResponse } from "../shared/api.ts";

export const LANG_INFO: Record<Lang, { native: string; htmlLang: string; locale: string }> = {
  ja: { native: "日本語", htmlLang: "ja", locale: "ja-JP" },
  "ja-easy": { native: "やさしい にほんご", htmlLang: "ja", locale: "ja-JP" },
  en: { native: "English", htmlLang: "en", locale: "en-US" },
  "zh-CN": { native: "简体中文", htmlLang: "zh-CN", locale: "zh-CN" },
  ko: { native: "한국어", htmlLang: "ko", locale: "ko-KR" },
  vi: { native: "Tiếng Việt", htmlLang: "vi", locale: "vi-VN" },
  id: { native: "Bahasa Indonesia", htmlLang: "id", locale: "id-ID" },
  ne: { native: "नेपाली", htmlLang: "ne", locale: "ne-NP" },
  my: { native: "မြန်မာဘာသာ", htmlLang: "my", locale: "my-MM" },
};

export const ja = {
  "app.title": "ゴミ分別ガイド",
  "nav.home": "ホーム",
  "nav.scan": "カメラ",
  "nav.calendar": "カレンダー",
  "nav.settings": "設定",

  "search.placeholder": "ゴミの名前を入力（例：フライパン）",
  "search.label": "ゴミの名前で検索",
  "search.clear": "検索をクリア",
  "search.results": "「{q}」の検索結果",
  "search.none": "「{q}」は見つかりませんでした",
  "search.noneHint": "別の言い方で検索するか、カメラで調べてみてください。",
  "search.myItem": "自分で登録",
  "search.addMine": "自分で登録する",

  "home.today": "今日の収集",
  "home.tomorrow": "明日の収集",
  "home.none": "収集はありません",
  "home.putOut": "朝{time}までに出してください",
  "home.next": "次の収集日",
  "home.popular": "よく調べられるゴミ",
  "home.recent": "最近調べたゴミ",
  "home.noRegion": "お住まいの地域を設定すると、収集日が表示されます",
  "home.setRegion": "地域を設定する",
  "home.noDistrict": "収集地区を選ぶと、収集日が表示されます",
  "home.chooseDistrict": "収集地区を選ぶ",
  "home.unverified": "{name}の収集日データは、まだこのアプリに入っていません。",
  "home.unverifiedHint": "公式サイトで確認して、カレンダーに自分で収集日を追加できます。分け方は一般的なルールを表示します。",
  "home.officialSearch": "公式サイトで調べる",
  "home.officialPage": "公式サイト",
  "home.outOfPeriod": "収集日のデータは {to} までです。新しい年度の日程は公式サイトで確認してください。",
  "home.basedOn": "{name}の公式資料にもとづいています",
  "home.period": "対象期間：{from}〜{to}",
  "home.noNext": "収集日が登録されていません",
  "home.rules": "ごみの出し方の基本",

  "date.today": "今日",
  "date.tomorrow": "明日",
  "date.inDays": "{n}日後",

  "item.back": "戻る",
  "item.official": "{name}の資料にもとづくルール",
  "item.standard": "一般的なルールです。お住まいの自治体の資料で確認してください。",
  "item.next": "次の収集日",
  "item.notScheduled": "決まった収集日はありません",
  "item.oversized": "粗大ごみの申し込み",
  "item.notFound": "この品目は見つかりません",
  "item.mine": "自分で登録したゴミ",

  "calendar.prev": "前の月",
  "calendar.next": "次の月",
  "calendar.thisMonth": "今月",
  "calendar.noCollection": "この日の収集はありません",
  "calendar.outOfPeriod": "{from}〜{to} 以外の日は、収集日のデータがありません。新しい日程は公式サイトで確認してください。",
  "calendar.noData": "この日は収集日データの対象期間外です",
  "calendar.mine": "自分で追加",
  "calendar.addDate": "この日に収集日を追加",
  "calendar.add": "追加",
  "calendar.remove": "削除",
  "calendar.subscribe": "カレンダーアプリに追加",
  "calendar.subscribeHint": "Googleカレンダーやスマホのカレンダーに、収集日が自動で表示されます。",
  "calendar.subscribeLogin": "ログインすると使えます",
  "calendar.copyUrl": "URLをコピー",
  "calendar.copied": "コピーしました",
  "calendar.openApp": "カレンダーアプリで開く",
  "calendar.rotate": "URLを作り直す",
  "calendar.rotateConfirm": "今のURLは使えなくなります。作り直しますか？",
  "calendar.legend": "分別の種類",

  "settings.language": "言語 / Language",
  "settings.region": "お住まいの地域",
  "settings.municipality": "市区町村",
  "settings.district": "収集地区",
  "settings.notSet": "未設定",
  "settings.change": "変更",
  "settings.account": "アカウント",
  "settings.loginBenefit": "ログインすると、スマホを替えても設定やデータを引き継げます。カレンダーアプリへの追加もできます。",
  "settings.loginNotReady": "ログイン機能は準備中です。",
  "settings.loggedIn": "ログイン中",
  "settings.privacyLogin": "メールアドレスはそのまま保存せず、照合用に変換した値だけを保存します。確認メールなどは送りません。名前や写真は保存しません。",
  "settings.logout": "ログアウト",
  "settings.deleteAccount": "アカウントを削除",
  "settings.deleteConfirm": "アカウントと保存したデータをすべて削除します。元に戻せません。よろしいですか？",
  "settings.deleted": "アカウントを削除しました",
  "settings.myItems": "自分で登録したゴミ",
  "settings.myItemsHint": "一覧にないゴミを登録すると、検索で見つかるようになります。",
  "settings.itemName": "ゴミの名前",
  "settings.itemKind": "分別の種類",
  "settings.itemNote": "メモ（出し方など）",
  "settings.add": "登録",
  "settings.delete": "削除",
  "settings.noItems": "まだ登録していません",
  "settings.contacts": "粗大ごみ・連絡先",
  "settings.oversizedOfficial": "粗大ごみの受付（公式）",
  "settings.myPhone": "電話番号メモ",
  "settings.myUrl": "WebサイトのURLメモ",
  "settings.memo": "メモ",
  "settings.save": "保存",
  "settings.saved": "保存しました",
  "settings.about": "このアプリについて",
  "settings.version": "バージョン",
  "settings.sources": "データの出典",
  "settings.disclaimer": "収集日や分け方は変わることがあります。最新の情報は各自治体の公式サイトで確認してください。",
  "settings.privacy": "プライバシー",
  "settings.privacyText":
    "ログインしない場合、設定や登録したデータはこの端末の中だけに保存します。現在地は、国土地理院のサービスで市区町村を調べるためだけに使い、このアプリのサーバーには送りません。カメラの画像は判定のためだけに使い、保存しません。",

  "region.title": "地域を選ぶ",
  "region.gps": "現在地から探す",
  "region.gpsHint": "現在地は国土地理院のサービスで市区町村を調べるためだけに使い、このアプリのサーバーには送りません。",
  "region.gpsFail": "現在地を取得できませんでした",
  "region.outside": "対応している地域（宮崎県・東京都）の外です",
  "region.zip": "郵便番号から探す",
  "region.zipPlaceholder": "例：8800001",
  "region.zipFail": "郵便番号が見つかりませんでした",
  "region.search": "探す",
  "region.or": "または、一覧から選ぶ",
  "region.verified": "収集日あり",
  "region.town": "町名から探す",
  "region.townPlaceholder": "町名を入力（例：{example}）",
  "region.townNone": "見つかりません。地区の一覧から選んでください。",
  "region.districtList": "地区の一覧から選ぶ",
  "region.found": "{name}が見つかりました",
  "region.back": "市区町村を選び直す",
  "region.noDistricts": "この自治体は地区の情報がありません。",
  "region.done": "これで決定",

  "auth.login": "ログイン",
  "auth.register": "新規登録",
  "auth.reset": "パスワードの再設定",
  "auth.email": "メールアドレス",
  "auth.password": "パスワード",
  "auth.newPassword": "新しいパスワード",
  "auth.passwordHint": "{min}文字以上",
  "auth.showPassword": "パスワードを表示",
  "auth.recoveryCode": "復旧コード",
  "auth.forgot": "パスワードを忘れたとき",
  "auth.backToLogin": "ログインにもどる",
  "auth.registerNote": "メールアドレスはログインのときの名前として使います。確認メールは届きません。",
  "auth.resetNote": "登録したときに表示された「復旧コード」を使って、新しいパスワードを決めます。",
  "auth.loggedIn": "ログインしました",
  "auth.registered": "登録しました",
  "auth.resetDone": "パスワードを変更しました",
  "auth.err.invalid_email": "メールアドレスの形を確認してください",
  "auth.err.password_too_short": "パスワードは{min}文字以上にしてください",
  "auth.err.password_too_long": "パスワードが長すぎます",
  "auth.err.email_taken": "このメールアドレスはすでに登録されています。ログインしてください。",
  "auth.err.invalid_login": "メールアドレスかパスワードが違います",
  "auth.err.invalid_recovery": "メールアドレスか復旧コードが違います",
  "auth.err.login_not_configured": "ログイン機能は準備中です。",
  "auth.recoveryTitle": "復旧コードを保存してください",
  "auth.recoveryText": "パスワードを忘れたときに必要です。この画面でしか表示しません。メモ帳に書く・スクリーンショットを撮るなどして、なくさないように保存してください。",
  "auth.copy": "コピー",
  "auth.copied": "コピーしました",
  "auth.recoverySaved": "保存しました",
  "auth.recoveryRegen": "復旧コードを作り直す",
  "auth.recoveryRegenNote": "今の復旧コードは使えなくなります。確認のためパスワードを入力してください。",
  "auth.recoveryRegenSubmit": "作り直す",
  "auth.cancel": "キャンセル",
  "welcome.title": "ようこそ",
  "welcome.lead": "ゴミの分け方と収集日が、すぐにわかるアプリです。",
  "welcome.chooseLang": "言語を選んでください",
  "welcome.loginTitle": "ログイン（しなくても使えます）",
  "welcome.start": "はじめる",
  "welcome.skip": "ログインしないで使う",

  "error.offline": "オフラインです。前回のデータを表示しています。",
  "error.generic": "エラーが発生しました。時間をおいてもう一度お試しください。",
  "error.loginFailed": "ログインできませんでした",
  "error.tooMany": "試行回数が多すぎます。15分ほど待ってからもう一度お試しください。",
  "error.invalid": "入力内容を確認してください",
  "loading": "読み込み中…",

  "kind.burnable": "燃えるごみ",
  "kind.unburnable": "燃えないごみ",
  "kind.plastic": "プラスチック",
  "kind.pet_bottle": "ペットボトル",
  "kind.can_bottle": "缶・びん",
  "kind.metal": "金属類",
  "kind.resource": "古紙・古布",
  "kind.hazardous": "有害ごみ（蛍光管・電池など）",
  "kind.oversized": "粗大ごみ",
  "kind.appliance": "家電リサイクル",
  "kind.dropoff": "拠点回収・店頭回収",
  "kind.not_collected": "市区町村では収集しないもの",
  "pref.45": "宮崎県",
  "pref.13": "東京都",
  "lang.inJapanese": "日本語：{text}",
  // 区切りの記号（日本語・中国語は全角、ほかは半角）
  "format.colon": "{label}：",
  "format.paren": "（{text}）",
  // カメラ（AI判定）
  "scan.title": "カメラで調べる",
  "scan.lead": "ゴミを写すと、AIが品目の候補を出します。捨て方は、お住まいの市区町村のデータで表示します。",
  "scan.start": "カメラを起動",
  "scan.pick": "写真を選ぶ",
  "scan.privacy": "写真は判定にだけ使い、保存しません。",
  "scan.hint": "ゴミを1つ、枠の中に入れてください",
  "scan.shoot": "撮影",
  "scan.close": "カメラを閉じる",
  "scan.checking": "AIが調べています…",
  "scan.result": "これかもしれません",
  "scan.others": "ほかの候補",
  "scan.notSure": "はっきりわかりませんでした。明るい場所で、ゴミを1つだけ大きく写してください。",
  "scan.retake": "撮り直す",
  "scan.details": "捨て方をくわしく見る",
  "scan.search": "ちがうときは名前で検索",
  "scan.remaining": "今日はあと {n} 回使えます",
  "scan.aiNote": "AIはまちがえることがあります。品目名が合っているか確かめてください。",
  "scan.fake": "テスト用の結果です（AIは使っていません）",
  "scan.unavailable": "今はAIの判定を使えません。名前で検索してください。",
  "scan.err.permission": "カメラを使う許可がありません。ブラウザの設定で許可するか、「写真を選ぶ」を使ってください。",
  "scan.err.noCamera": "カメラを起動できませんでした。「写真を選ぶ」を使ってください。",
  "scan.err.limit": "今日のAI判定の回数の上限になりました。名前で検索してください。",
  "scan.err.failed": "判定できませんでした。もう一度ためしてください。",
  "scan.err.image": "この写真は読みこめませんでした。",
  "lang.aiNote": "この言語の文章はAIで翻訳したもので、まちがいがあるかもしれません。大切なことは、市区町村の公式の案内で確認してください。",
} as const;

export type MessageKey = keyof typeof ja;
/** ほかの言語の辞書は、日本語と同じキーをすべて持つ（足りないと型チェックで分かる） */
export type Dict = Record<MessageKey, string>;

const loaders: Record<Exclude<Lang, "ja">, () => Promise<{ default: Dict }>> = {
  "ja-easy": () => import("./locales/ja-easy.ts"),
  en: () => import("./locales/en.ts"),
  "zh-CN": () => import("./locales/zh-CN.ts"),
  ko: () => import("./locales/ko.ts"),
  vi: () => import("./locales/vi.ts"),
  id: () => import("./locales/id.ts"),
  ne: () => import("./locales/ne.ts"),
  my: () => import("./locales/my.ts"),
};

const dictionaries: Partial<Record<Lang, Dict>> = { ja };

let current: Lang = "ja";

/** 画面の言葉を読み込む。読み込めなければ（オフラインで未保存など）false */
export async function loadDictionary(lang: Lang): Promise<boolean> {
  if (dictionaries[lang]) return true;
  if (lang === "ja") return true;
  try {
    dictionaries[lang] = (await loaders[lang]()).default;
    return true;
  } catch (e) {
    console.warn("language", lang, e);
    return false;
  }
}

/** 読み込み済みならその言語に切り替える。まだなら false（読み込みが終わってから描き直す） */
export function useLang(lang: Lang): boolean {
  if (!dictionaries[lang]) return false;
  current = lang;
  const info = LANG_INFO[lang];
  document.documentElement.lang = info.htmlLang;
  return true;
}

/** 日本語（ふつうの日本語）で表示しているか */
export function isJapanese(): boolean {
  return current === "ja";
}

// ── データの文（品目名・条件・出し方など）の翻訳 ──
const contents: Partial<Record<Lang, { text: Map<string, string>; aliases: Record<string, string[]> }>> = {};

export function hasContent(lang: Lang): boolean {
  return lang === "ja" || contents[lang] !== undefined;
}

export function setContent(data: TranslationsResponse): void {
  contents[data.lang] = { text: new Map(Object.entries(data.text)), aliases: data.aliases };
}

/** データの日本語の文を、今の言語にする（訳がなければ日本語のまま） */
export function tc(text: string): string {
  return contents[current]?.text.get(text) ?? text;
}

/** 今の言語での品目の別名（検索用） */
export function contentAliases(itemId: string): string[] {
  return contents[current]?.aliases[itemId] ?? [];
}

export function getLang(): Lang {
  return current;
}

export function locale(): string {
  return LANG_INFO[current].locale;
}

/** 言葉を取り出す。{name} のような部分は params で置きかえる */
export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  const text = dictionaries[current]?.[key] || ja[key];
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? `{${k}}`));
}

// ── 日付の表示 ──
function dateFromYmd(ymd: string): Date {
  return new Date(`${ymd}T00:00:00Z`);
}

// ネパール語・ビルマ語は、ブラウザによっては日付のデータがなく日本語の形で出てしまう
// （確認: アプリ内ブラウザ）。どの端末でも同じになるよう、月と曜日の名前をここに持つ。
const DATE_NAMES: Partial<Record<Lang, { months: string[]; weekdays: string[]; narrow: string[]; date: string; month: string }>> = {
  ne: {
    months: ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"],
    weekdays: ["आइत", "सोम", "मङ्गल", "बुध", "बिहि", "शुक्र", "शनि"],
    narrow: ["आ", "सो", "म", "बु", "बि", "शु", "श"],
    date: "{month} {day}, {weekday}",
    month: "{year} {month}",
  },
  my: {
    months: ["ဇန်နဝါရီ", "ဖေဖော်ဝါရီ", "မတ်", "ဧပြီ", "မေ", "ဇွန်", "ဇူလိုင်", "ဩဂုတ်", "စက်တင်ဘာ", "အောက်တိုဘာ", "နိုဝင်ဘာ", "ဒီဇင်ဘာ"],
    weekdays: ["တနင်္ဂနွေ", "တနင်္လာ", "အင်္ဂါ", "ဗုဒ္ဓဟူး", "ကြာသပတေး", "သောကြာ", "စနေ"],
    // 1文字だと日・月がどちらも「တ」になるので、カレンダーでよく使う2文字の略にする
    narrow: ["နွေ", "လာ", "ဂါ", "ဟူး", "တေး", "ကြာ", "နေ"],
    date: "{month} {day} ({weekday})",
    month: "{year} {month}",
  },
};

function fill(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? ""));
}

/** 例: 12月10日(木) / Thu, Dec 10 */
export function formatDate(ymd: string, opts: { year?: boolean } = {}): string {
  const d = dateFromYmd(ymd);
  const names = DATE_NAMES[current];
  if (names) {
    const s = fill(names.date, { month: names.months[d.getUTCMonth()]!, day: d.getUTCDate(), weekday: names.weekdays[d.getUTCDay()]! });
    return opts.year ? `${d.getUTCFullYear()} ${s}` : s;
  }
  return new Intl.DateTimeFormat(locale(), {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    weekday: "short",
    numberingSystem: "latn",
    ...(opts.year ? { year: "numeric" } : {}),
  }).format(d);
}

export function formatMonth(year: number, month: number): string {
  const names = DATE_NAMES[current];
  if (names) return fill(names.month, { year, month: names.months[month - 1]! });
  return new Intl.DateTimeFormat(locale(), { timeZone: "UTC", year: "numeric", month: "long", numberingSystem: "latn" }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
}

/** 日〜土の短い曜日名 */
export function weekdayNames(): string[] {
  const names = DATE_NAMES[current];
  if (names) return [...names.narrow];
  const fmt = new Intl.DateTimeFormat(locale(), { timeZone: "UTC", weekday: "narrow" });
  // 2026-11-01 は日曜日
  return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(Date.UTC(2026, 10, 1 + i))));
}

/** "8:30" → 8:30（日本語では「8時30分」） */
export function formatTime(hm: string): string {
  const [h, m] = hm.split(":").map(Number);
  if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m)) return hm;
  if (current === "ja" || current === "ja-easy") return m === 0 ? `${h}時` : `${h}時${m}分`;
  return new Intl.DateTimeFormat(locale(), { timeZone: "UTC", hour: "numeric", minute: "2-digit", hourCycle: "h23", numberingSystem: "latn" }).format(
    new Date(Date.UTC(2026, 0, 1, h, m)),
  );
}
