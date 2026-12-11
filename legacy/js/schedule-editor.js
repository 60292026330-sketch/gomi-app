// ── schedule-editor.js: カスタム収集スケジュール管理 ─────────────────────
// ※ トップレベルで他モジュールを分割代入しない

const _CUSTOM_SCHEDULE_KEY = "gomi_app_custom_schedule";
const _CUSTOM_DATES_KEY    = "gomi_app_custom_dates";

// ── カテゴリ定義 ──────────────────────────────────────────────────────────
const CATEGORY_DEFS = [
  { id: "burnable",   label: "燃えるゴミ",   icon: "🔴", color: "red"    },
  { id: "unburnable", label: "燃えないゴミ", icon: "⚫", color: "gray"   },
  { id: "can_bottle", label: "かん・びん",   icon: "🟢", color: "green"  },
  { id: "pet_bottle", label: "ペットボトル", icon: "🟣", color: "purple" },
  { id: "resource",   label: "資源ごみ",      icon: "🔵", color: "blue"   },
  { id: "oversized",  label: "粗大ごみ",      icon: "🟠", color: "orange" },
];

// ── カスタムスケジュール（曜日パターン）── 後方互換のため保持 ───────────────

function getCustomSchedule() {
  try {
    const raw = localStorage.getItem(_CUSTOM_SCHEDULE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && parsed.burnable) return parsed;
  } catch (_) {}
  return null;
}

function clearCustomSchedule() {
  localStorage.removeItem(_CUSTOM_SCHEDULE_KEY);
}

// ── カスタム日付（日付直接指定） ──────────────────────────────────────────

/**
 * 保存済みカスタム日付データを返す
 * 形式: { burnable: ["2026-10-23", ...], ... }
 */
function getCustomDates() {
  try {
    const raw = localStorage.getItem(_CUSTOM_DATES_KEY);
    if (!raw) return _emptyCustomDates();
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      const result = _emptyCustomDates();
      for (const id of Object.keys(result)) {
        if (Array.isArray(parsed[id])) result[id] = parsed[id];
      }
      return result;
    }
  } catch (_) {}
  return _emptyCustomDates();
}

/**
 * カスタム日付データを localStorage に確定保存する（「保存」ボタン押下時）
 * @param {Object} dates  { burnable: ["YYYY-MM-DD", ...], ... }
 */
function saveCustomDates(dates) {
  localStorage.setItem(_CUSTOM_DATES_KEY, JSON.stringify(dates));
  window.dispatchEvent(new CustomEvent("customDatesChanged", { detail: dates }));
}

/** カスタム日付を全削除 */
function clearCustomDates() {
  localStorage.removeItem(_CUSTOM_DATES_KEY);
  window.dispatchEvent(new CustomEvent("customDatesChanged", { detail: null }));
}

function _emptyCustomDates() {
  return { burnable: [], unburnable: [], can_bottle: [], pet_bottle: [], resource: [], oversized: [] };
}

// ── 公開 ─────────────────────────────────────────────────────────────────
window.ScheduleEditor = {
  getCustomSchedule,
  clearCustomSchedule,
  getCustomDates,
  saveCustomDates,
  clearCustomDates,
  CATEGORY_DEFS,
};
