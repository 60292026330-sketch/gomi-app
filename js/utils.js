// ── utils.js: 日付・収集スケジュール計算ユーティリティ ──────────────────

/**
 * 指定カテゴリの次回収集日を返す
 * @param {object} schedule  schedules[id].schedule
 * @param {Date}   baseDate  基準日（省略時は今日）
 * @returns {{ date: Date|null, label: string }}
 */
function getNextCollectionDate(schedule, baseDate) {
  const today = baseDate ? new Date(baseDate) : new Date();
  today.setHours(0, 0, 0, 0);

  if (schedule.type === "on_request") {
    return { date: null, label: "事前申込制（随時受付）" };
  }
  if (schedule.type === "unknown") {
    return { date: null, label: "お住まいの自治体サイトをご確認ください" };
  }
  if (schedule.type === "weekly") {
    return calcWeekly(schedule.weekdays, today);
  }
  if (schedule.type === "biweekly") {
    return calcBiweekly(schedule.weekdays, schedule.weeks, today);
  }
  return { date: null, label: "スケジュール不明" };
}

/** 毎週型: 最も近い次の収集日（当日含む） */
function calcWeekly(weekdays, today) {
  const sorted = [...weekdays].sort((a, b) => a - b);
  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(today);
    candidate.setDate(today.getDate() + offset);
    if (sorted.includes(candidate.getDay())) {
      return { date: candidate, label: formatDateLabel(candidate, today) };
    }
  }
  return { date: null, label: "計算エラー" };
}

/** 隔週型: 第 weeks[n] 週の weekdays[0] 曜日 */
function calcBiweekly(weekdays, weeks, today) {
  const dow = weekdays[0];
  for (let monthOffset = 0; monthOffset <= 2; monthOffset++) {
    const year  = today.getFullYear();
    const month = today.getMonth() + monthOffset;
    const dates = getNthWeekdayDates(year, month, dow, weeks);
    for (const d of dates) {
      if (d >= today) {
        return { date: d, label: formatDateLabel(d, today) };
      }
    }
  }
  return { date: null, label: "計算エラー" };
}

/** 特定月の「第n週・指定曜日」の日付一覧 */
function getNthWeekdayDates(year, month, dow, weeks) {
  const results = [];
  const date = new Date(year, month, 1);
  const targetYear  = date.getFullYear();
  const targetMonth = date.getMonth();
  let count = 0;
  while (date.getFullYear() === targetYear && date.getMonth() === targetMonth) {
    if (date.getDay() === dow) {
      count++;
      if (weeks.includes(count)) results.push(new Date(date));
    }
    date.setDate(date.getDate() + 1);
  }
  return results;
}

/** 日付を「10月20日（月）・あとN日」形式に整形 */
function formatDateLabel(date, today) {
  const DOW_JA = ["日", "月", "火", "水", "木", "金", "土"];
  const diff = Math.round((date - today) / (1000 * 60 * 60 * 24));
  const m    = date.getMonth() + 1;
  const d    = date.getDate();
  const dow  = DOW_JA[date.getDay()];
  const diffStr = diff === 0 ? "今日！" : diff === 1 ? "明日" : `あと${diff}日`;
  return `${m}月${d}日（${dow}）・${diffStr}`;
}

/**
 * 今日収集があるカテゴリIDの一覧
 * カスタム日付（直接指定）も考慮する
 * @param {object} schedules  自治体の schedules オブジェクト
 */
function getTodayCategories(schedules) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayDow    = today.getDay();
  const firstDay    = new Date(today.getFullYear(), today.getMonth(), 1);
  const weekOfMonth = Math.ceil((today.getDate() + firstDay.getDay()) / 7);
  const todayStr    = _toDateStr(today);

  // カスタム日付（直接指定）
  const customDates = window.ScheduleEditor ? window.ScheduleEditor.getCustomDates() : {};

  const result = new Set();

  // 曜日パターン判定
  Object.entries(schedules).forEach(([id, s]) => {
    const sc = s.schedule;
    if (sc.type === "unknown" || sc.type === "on_request" || sc.type === "none") return;
    if (sc.type === "weekly"   && sc.weekdays.includes(todayDow))                               result.add(id);
    if (sc.type === "biweekly" && sc.weekdays.includes(todayDow) && sc.weeks.includes(weekOfMonth)) result.add(id);
  });

  // カスタム日付判定
  for (const [catId, dates] of Object.entries(customDates)) {
    if (Array.isArray(dates) && dates.includes(todayStr)) result.add(catId);
  }

  return [...result];
}

/**
 * 指定カテゴリの次回収集日を返す
 * カスタム日付（直接指定）がある場合はそちらも考慮する
 * @param {object} schedule   schedules[id].schedule
 * @param {Date}   baseDate   基準日（省略時は今日）
 * @param {string} [catId]    カテゴリID（カスタム日付参照用）
 * @returns {{ date: Date|null, label: string }}
 */
function getNextCollectionDate(schedule, baseDate, catId) {
  const today = baseDate ? new Date(baseDate) : new Date();
  today.setHours(0, 0, 0, 0);

  // カスタム日付から最近日を探す
  let customNext = null;
  if (catId && window.ScheduleEditor) {
    const customDates = window.ScheduleEditor.getCustomDates();
    const dates = (customDates[catId] || [])
      .map((s) => { const d = new Date(s); d.setHours(0,0,0,0); return d; })
      .filter((d) => d >= today)
      .sort((a, b) => a - b);
    if (dates.length) customNext = dates[0];
  }

  // パターンから次回日を算出
  let patternNext = null;
  if (schedule.type === "on_request") {
    // カスタム日があればそちらを優先
    if (customNext) return { date: customNext, label: formatDateLabel(customNext, today) };
    return { date: null, label: "事前申込制（随時受付）" };
  }
  if (schedule.type === "unknown" || schedule.type === "none") {
    if (customNext) return { date: customNext, label: formatDateLabel(customNext, today) };
    return { date: null, label: "お住まいの自治体サイトをご確認ください" };
  }
  if (schedule.type === "weekly")   { const r = calcWeekly(schedule.weekdays, today);           patternNext = r.date; }
  if (schedule.type === "biweekly") { const r = calcBiweekly(schedule.weekdays, schedule.weeks, today); patternNext = r.date; }

  // 両方ある場合は早い方を返す
  if (patternNext && customNext) {
    const earlier = patternNext <= customNext ? patternNext : customNext;
    return { date: earlier, label: formatDateLabel(earlier, today) };
  }
  if (customNext)  return { date: customNext,  label: formatDateLabel(customNext, today) };
  if (patternNext) return { date: patternNext, label: formatDateLabel(patternNext, today) };
  return { date: null, label: "スケジュール不明" };
}

function _toDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function getCategoryStyle(categoryId) {
  const styles = {
    burnable:       { bg: "bg-red-100",    text: "text-red-700",    badge: "bg-red-500",    border: "border-red-300"    },
    unburnable:     { bg: "bg-gray-100",   text: "text-gray-700",   badge: "bg-gray-500",   border: "border-gray-300"   },
    can_bottle_pet: { bg: "bg-green-100",  text: "text-green-700",  badge: "bg-green-500",  border: "border-green-300"  },
    can_bottle:     { bg: "bg-green-100",  text: "text-green-700",  badge: "bg-green-500",  border: "border-green-300"  },
    pet_bottle:     { bg: "bg-purple-100", text: "text-purple-700", badge: "bg-purple-500", border: "border-purple-300" },
    resource:       { bg: "bg-blue-100",   text: "text-blue-700",   badge: "bg-blue-500",   border: "border-blue-300"   },
    oversized:      { bg: "bg-orange-100", text: "text-orange-700", badge: "bg-orange-500", border: "border-orange-300" },
  };
  return styles[categoryId] || styles.unburnable;
}

window.Utils = { getNextCollectionDate, getCategoryStyle, getTodayCategories, formatDateLabel };
