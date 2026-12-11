// ── municipalities.js: 自治体マスターデータ ─────────────────────────────
// 収集スケジュールが判明している自治体と、全国共通フォールバック定義

// ── 未対応自治体向けフォールバックスケジュール ────────────────────────────
const FALLBACK_SCHEDULES = {
  burnable:    { label: "燃えるゴミ",               color: "red",    schedule: { type: "unknown" } },
  unburnable:  { label: "燃えないゴミ",             color: "gray",   schedule: { type: "unknown" } },
  can_bottle:  { label: "かん・びん",               color: "green",  schedule: { type: "unknown" } },
  pet_bottle:  { label: "ペットボトル",             color: "purple",   schedule: { type: "unknown" } },
  resource:    { label: "資源ごみ（古紙・古着）",    color: "blue",   schedule: { type: "unknown" } },
  oversized:   { label: "粗大ごみ",                  color: "orange", schedule: { type: "on_request" } },
};

const MUNICIPALITIES = {
  shibuya: {
    id: "shibuya",
    name: "渋谷区",
    prefecture: "東京都",
    zipPrefixes: ["150", "151"],
    contact: {
      oversized: "0570-090-530",
      oversizedWeb: "https://sodai.tokyokankyo.jp/",
      official: "https://www.city.shibuya.tokyo.jp/kurashi/gomi/",
    },
    schedules: {
      burnable:   { label: "燃えるゴミ",             color: "red",    schedule: { type: "weekly",   weekdays: [1, 4] } },
      unburnable: { label: "燃えないゴミ",           color: "gray",   schedule: { type: "biweekly", weekdays: [5], weeks: [2, 4] } },
      can_bottle: { label: "かん・びん",             color: "green",  schedule: { type: "weekly",   weekdays: [2] } },
      pet_bottle: { label: "ペットボトル",           color: "purple",   schedule: { type: "weekly",   weekdays: [2] } },
      resource:   { label: "資源ごみ（古紙・古着）",  color: "blue",   schedule: { type: "weekly",   weekdays: [3] } },
      oversized:  { label: "粗大ごみ",                color: "orange", schedule: { type: "on_request" } },
    },
  },
  setagaya: {
    id: "setagaya",
    name: "世田谷区",
    prefecture: "東京都",
    zipPrefixes: ["154", "155", "156", "157", "158"],
    contact: {
      oversized: "03-5715-1133",
      oversizedWeb: "https://sodai.tokyokankyo.jp/",
      official: "https://www.city.setagaya.lg.jp/kurashi/gomi/",
    },
    schedules: {
      burnable:   { label: "燃えるゴミ",             color: "red",    schedule: { type: "weekly",   weekdays: [2, 5] } },
      unburnable: { label: "燃えないゴミ",           color: "gray",   schedule: { type: "biweekly", weekdays: [3], weeks: [1, 3] } },
      can_bottle: { label: "かん・びん",             color: "green",  schedule: { type: "weekly",   weekdays: [1] } },
      pet_bottle: { label: "ペットボトル",           color: "purple",   schedule: { type: "weekly",   weekdays: [1] } },
      resource:   { label: "資源ごみ（古紙類）",      color: "blue",   schedule: { type: "biweekly", weekdays: [4], weeks: [2, 4] } },
      oversized:  { label: "粗大ごみ",                color: "orange", schedule: { type: "on_request" } },
    },
  },
  shinjuku: {
    id: "shinjuku",
    name: "新宿区",
    prefecture: "東京都",
    zipPrefixes: ["160", "161", "162", "163", "169"],
    contact: {
      oversized: "03-3232-3001",
      oversizedWeb: "https://sodai.tokyokankyo.jp/",
      official: "https://www.city.shinjuku.lg.jp/kurashi/gomi/",
    },
    schedules: {
      burnable:   { label: "燃えるゴミ",             color: "red",    schedule: { type: "weekly",   weekdays: [1, 3, 5] } },
      unburnable: { label: "燃えないゴミ",           color: "gray",   schedule: { type: "biweekly", weekdays: [6], weeks: [1, 3] } },
      can_bottle: { label: "かん・びん",             color: "green",  schedule: { type: "weekly",   weekdays: [2] } },
      pet_bottle: { label: "ペットボトル",           color: "purple",   schedule: { type: "weekly",   weekdays: [2] } },
      resource:   { label: "資源ごみ（古紙・古着）",  color: "blue",   schedule: { type: "weekly",   weekdays: [4] } },
      oversized:  { label: "粗大ごみ",                color: "orange", schedule: { type: "on_request" } },
    },
  },
};

// 郵便番号（3桁プレフィックス）→ 自治体ID の逆引きマップ
const ZIP_TO_MUNICIPALITY = {};
Object.values(MUNICIPALITIES).forEach((m) => {
  m.zipPrefixes.forEach((prefix) => { ZIP_TO_MUNICIPALITY[prefix] = m.id; });
});

function getMunicipalityByZip(zip) {
  const clean = zip.replace(/[-ー－]/g, "").replace(/[０-９]/g, (c) =>
    String.fromCharCode(c.charCodeAt(0) - 0xfee0)
  );
  const id = ZIP_TO_MUNICIPALITY[clean.slice(0, 3)];
  return id ? MUNICIPALITIES[id] : null;
}

window.MunicipalityData = { MUNICIPALITIES, FALLBACK_SCHEDULES, getMunicipalityByZip };

