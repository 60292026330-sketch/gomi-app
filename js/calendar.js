// ── calendar.js: 月間カレンダー描画 ──────────────────────────────────────
// ※ トップレベルで他モジュールを分割代入しない（ロード順エラー回避）

/** 現在表示中の年月 */
let _calState = (() => {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
})();

/** カテゴリ選択状態 */
let _selectedCatId = null;

/** 未保存の編集中データ（保存ボタンを押すまでlocalStorageに書かない） */
let _pendingDates = null;

/** 保存済みデータからのコピーを _pendingDates に読み込む */
function _initPending() {
  if (_pendingDates !== null) return; // 既に初期化済み
  const saved = window.ScheduleEditor ? window.ScheduleEditor.getCustomDates() : {};
  // ディープコピー
  _pendingDates = JSON.parse(JSON.stringify(saved));
}

/** _pendingDates と保存済みデータを比較して差分があるか */
function _hasUnsaved() {
  const saved = window.ScheduleEditor ? window.ScheduleEditor.getCustomDates() : {};
  return JSON.stringify(_pendingDates) !== JSON.stringify(saved);
}

// ── メイン描画 ────────────────────────────────────────────────────────────

function renderCalendar(containerId, municipality) {
  _initPending();

  const container = document.getElementById(containerId);
  if (!container) return;

  const { year, month } = _calState;
  const schedules       = window.Region.getCurrentSchedules();

  // 曜日パターン + 保存済み確定データのマップ（カレンダー表示用）
  const savedDates  = window.ScheduleEditor ? window.ScheduleEditor.getCustomDates() : {};
  const patternMap  = buildCollectionMap(year, month, schedules);
  const displayMap  = _mergeCustomDates(patternMap, _pendingDates, year, month);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const DOW_JA     = ["日", "月", "火", "水", "木", "金", "土"];
  const monthNames = ["1月","2月","3月","4月","5月","6月",
                      "7月","8月","9月","10月","11月","12月"];

  const firstDay = new Date(year, month, 1);
  const lastDay  = new Date(year, month + 1, 0);
  const startDow = firstDay.getDay();

  // ── 日付セル ───────────────────────────────────────────────────────────
  let cells = "";
  for (let i = 0; i < startDow; i++) cells += `<div></div>`;

  for (let d = 1; d <= lastDay.getDate(); d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const cats    = displayMap[dateStr] || [];
    const isToday = (new Date(year, month, d)).getTime() === today.getTime();

    const dotHtml = cats.map((catId) => {
      const style = window.Utils.getCategoryStyle(catId);
      return `<span class="w-1.5 h-1.5 rounded-full inline-block ${style.badge}" data-dot="${catId}"></span>`;
    }).join("");

    const bgClass  = isToday ? "bg-brand ring-2 ring-brand/40" : "hover:bg-gray-50";
    const numClass = isToday ? "text-white font-bold" : (cats.length ? "font-semibold text-gray-800" : "text-gray-600");

    cells += `
      <div class="flex flex-col items-center py-1 rounded-lg cursor-pointer ${bgClass} transition cal-day select-none"
           data-date="${dateStr}">
        <span class="text-xs ${numClass}">${d}</span>
        <div class="flex flex-wrap gap-0.5 mt-0.5 min-h-[8px] justify-center" id="dots-${dateStr}">${dotHtml}</div>
      </div>`;
  }

  // ── カテゴリパレット ────────────────────────────────────────────────────
  const catDefs = window.ScheduleEditor ? window.ScheduleEditor.CATEGORY_DEFS : [];
  const paletteHtml = catDefs.map((cat) => {
    const style    = window.Utils.getCategoryStyle(cat.id);
    const isActive = _selectedCatId === cat.id;
    const actCls   = isActive ? `ring-2 ring-offset-1 ring-${cat.color}-500 ${style.bg} scale-105` : "bg-white hover:bg-gray-50";
    return `
      <button class="cat-palette-btn flex items-center gap-1.5 px-3 py-2 rounded-xl border ${style.border}
                     ${actCls} transition text-sm font-bold ${style.text} active:scale-95"
              data-cat="${cat.id}">
        <span>${cat.icon}</span>
        <span class="text-xs">${cat.label}</span>
      </button>`;
  }).join("");

  // ── 凡例 ──────────────────────────────────────────────────────────────
  const legendEntries = Object.entries(schedules).filter(
    ([, s]) => s.schedule.type !== "on_request" && s.schedule.type !== "unknown" && s.schedule.type !== "none"
  );
  const catInPending = new Set(
    catDefs.filter((c) => (_pendingDates[c.id] || []).length > 0).map((c) => c.id)
  );
  const legendIds = new Set([...legendEntries.map(([id]) => id), ...catInPending]);

  const legendHtml = legendIds.size
    ? [...legendIds].map((id) => {
        const style = window.Utils.getCategoryStyle(id);
        const label = schedules[id]?.label || catDefs.find((c) => c.id === id)?.label || id;
        return `<div class="flex items-center gap-1.5">
          <span class="w-2.5 h-2.5 rounded-full flex-shrink-0 inline-block ${style.badge}"></span>
          <span class="text-xs text-gray-600">${label}</span>
        </div>`;
      }).join("")
    : `<p class="text-xs text-yellow-700 col-span-2">カテゴリを選択してから日付をタップすると収集日を追加できます。</p>`;

  // ── 未保存バッジ ─────────────────────────────────────────────────────
  const unsaved = _hasUnsaved();
  const saveBtnClass = unsaved
    ? "bg-brand text-white font-bold shadow-md animate-pulse"
    : "bg-gray-100 text-gray-500 font-medium";
  const saveBtnLabel = unsaved ? "💾 保存する（未保存の変更あり）" : "💾 保存済み";

  // ── HTML出力 ─────────────────────────────────────────────────────────
  container.innerHTML = `
    <!-- 月ナビゲーション -->
    <div class="flex items-center justify-between mb-3">
      <button id="cal-prev"
        class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-gray-100 transition text-gray-600 font-bold text-xl">‹</button>
      <span class="font-bold text-gray-800">${year}年 ${monthNames[month]}</span>
      <button id="cal-next"
        class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-gray-100 transition text-gray-600 font-bold text-xl">›</button>
    </div>

    <!-- 曜日ヘッダー -->
    <div class="grid grid-cols-7 mb-1">
      ${DOW_JA.map((d, i) => `
        <div class="text-center text-xs font-bold py-1
          ${i === 0 ? "text-red-400" : i === 6 ? "text-blue-400" : "text-gray-400"}">${d}</div>
      `).join("")}
    </div>

    <!-- 日付グリッド -->
    <div class="grid grid-cols-7 gap-y-1" id="cal-grid">
      ${cells}
    </div>

    <!-- 分別カテゴリパレット -->
    <div class="mt-5 p-3 rounded-2xl bg-white border border-gray-100 shadow-sm">
      <div class="flex items-center gap-2 mb-3">
        <span class="text-sm font-bold text-gray-700">🎨 分別カテゴリ</span>
        <span class="text-xs text-gray-400">（選択してから日付をタップ）</span>
      </div>
      <div class="grid grid-cols-2 gap-2" id="cat-palette">
        ${paletteHtml}
      </div>
      <div class="mt-3 text-xs text-center min-h-[1.4em] ${_selectedCatId ? "text-brand font-bold" : "text-gray-400"}">
        ${_selectedCatId
          ? `「${catDefs.find(c => c.id === _selectedCatId)?.label}」を選択中 — 日付をタップして追加/削除`
          : "ゴミの種類を選んでから日付をタップしてください"}
      </div>
    </div>

    <!-- 保存ボタン -->
    <button id="cal-save-btn"
      class="mt-3 w-full py-3 rounded-xl text-sm transition ${saveBtnClass}">
      ${saveBtnLabel}
    </button>

    <!-- 凡例 -->
    <div class="mt-3 p-3 rounded-xl bg-gray-50 border border-gray-100">
      <p class="text-xs font-bold text-gray-500 mb-2">凡例</p>
      <div class="grid grid-cols-2 gap-1.5">${legendHtml}</div>
    </div>

    <!-- 選択日の収集情報 -->
    <div id="cal-day-detail" class="mt-3"></div>`;

  // ── イベント ─────────────────────────────────────────────────────────

  document.getElementById("cal-prev").addEventListener("click", () => {
    _calState.month--;
    if (_calState.month < 0) { _calState.month = 11; _calState.year--; }
    renderCalendar(containerId, municipality);
  });
  document.getElementById("cal-next").addEventListener("click", () => {
    _calState.month++;
    if (_calState.month > 11) { _calState.month = 0; _calState.year++; }
    renderCalendar(containerId, municipality);
  });

  // 保存ボタン
  document.getElementById("cal-save-btn").addEventListener("click", () => {
    if (!window.ScheduleEditor) return;
    window.ScheduleEditor.saveCustomDates(_pendingDates);
    // ホーム画面の今日の収集・次回収集日を更新
    window.dispatchEvent(new CustomEvent("customDatesChanged"));
    // ボタンを即時「保存済み」状態に更新
    renderCalendar(containerId, municipality);
  });

  // カテゴリパレット選択
  document.getElementById("cat-palette").addEventListener("click", (e) => {
    const btn = e.target.closest(".cat-palette-btn");
    if (!btn) return;
    const catId = btn.dataset.cat;
    _selectedCatId = (_selectedCatId === catId) ? null : catId;
    renderCalendar(containerId, municipality);
  });

  // 日付セルクリック
  document.getElementById("cal-grid").addEventListener("click", (e) => {
    const cell = e.target.closest(".cal-day");
    if (!cell) return;
    const dateStr = cell.dataset.date;

    if (_selectedCatId) {
      _handleDateToggle(dateStr, displayMap, schedules, containerId, municipality);
    } else {
      const cats = displayMap[dateStr] || [];
      renderDayDetail("cal-day-detail", dateStr, cats, schedules);
    }
  });
}

// ── 日付トグル処理（_pendingDates を更新するだけ） ─────────────────────────

function _handleDateToggle(dateStr, displayMap, schedules, containerId, municipality) {
  if (!_selectedCatId) return;
  _initPending();

  if (!Array.isArray(_pendingDates[_selectedCatId])) _pendingDates[_selectedCatId] = [];
  const idx = _pendingDates[_selectedCatId].indexOf(dateStr);
  let added;
  if (idx >= 0) {
    _pendingDates[_selectedCatId].splice(idx, 1);
    added = false;
  } else {
    _pendingDates[_selectedCatId].push(dateStr);
    added = true;
  }

  // ドットを動的に更新
  const dotsEl = document.getElementById(`dots-${dateStr}`);
  if (dotsEl) {
    if (added) {
      if (!dotsEl.querySelector(`[data-dot="${_selectedCatId}"]`)) {
        const style     = window.Utils.getCategoryStyle(_selectedCatId);
        const dot       = document.createElement("span");
        dot.className   = `w-1.5 h-1.5 rounded-full inline-block ${style.badge}`;
        dot.dataset.dot = _selectedCatId;
        dotsEl.appendChild(dot);
      }
      const cell = dotsEl.closest(".cal-day");
      if (cell) { cell.classList.add("scale-110"); setTimeout(() => cell.classList.remove("scale-110"), 120); }
    } else {
      dotsEl.querySelector(`[data-dot="${_selectedCatId}"]`)?.remove();
    }
  }

  // 保存ボタンを未保存状態に更新（再描画で反映）
  renderCalendar(containerId, municipality);
}

// ── カスタム日付をパターンマップにマージ ──────────────────────────────────

function _mergeCustomDates(patternMap, customDates, year, month) {
  const result = {};
  for (const [dateStr, cats] of Object.entries(patternMap)) result[dateStr] = [...cats];
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
  for (const [catId, dates] of Object.entries(customDates)) {
    for (const dateStr of (dates || [])) {
      if (!dateStr.startsWith(prefix)) continue;
      if (!result[dateStr]) result[dateStr] = [];
      if (!result[dateStr].includes(catId)) result[dateStr].push(catId);
    }
  }
  return result;
}

// ── 特定日の収集詳細を描画 ────────────────────────────────────────────────

function renderDayDetail(containerId, dateStr, cats, schedules) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const [, m, d] = dateStr.split("-").map(Number);
  const dateLabel = `${m}月${d}日`;

  if (cats.length === 0) {
    container.innerHTML = `
      <div class="p-3 rounded-xl bg-gray-50 border border-gray-100 text-sm text-gray-400 text-center">
        ${dateLabel} は収集なし
      </div>`;
    return;
  }

  const catDefs = window.ScheduleEditor ? window.ScheduleEditor.CATEGORY_DEFS : [];
  const items = cats.map((catId) => {
    const cat   = schedules[catId] || catDefs.find((c) => c.id === catId);
    if (!cat) return "";
    const style = window.Utils.getCategoryStyle(catId);
    return `<div class="flex items-center gap-2 px-3 py-2 rounded-lg ${style.bg} border ${style.border}">
      <span class="text-lg">${window.UI.getCategoryIcon(catId)}</span>
      <span class="font-bold text-sm ${style.text}">${cat.label}</span>
    </div>`;
  }).filter(Boolean).join("");

  container.innerHTML = `
    <div class="p-3 rounded-xl bg-white border border-gray-100 shadow-sm">
      <p class="text-xs font-bold text-gray-500 mb-2">${dateLabel} の収集</p>
      <div class="space-y-1.5">${items}</div>
    </div>`;
}

// ── 収集マップ生成（曜日パターンのみ） ────────────────────────────────────

function buildCollectionMap(year, month, schedules) {
  const map      = {};
  const lastDate = new Date(year, month + 1, 0).getDate();

  for (let d = 1; d <= lastDate; d++) {
    const date        = new Date(year, month, d);
    const dow         = date.getDay();
    const dateStr     = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const firstDow    = new Date(year, month, 1).getDay();
    const weekOfMonth = Math.ceil((d + firstDow) / 7);

    Object.entries(schedules).forEach(([catId, s]) => {
      const sc = s.schedule;
      if (!sc) return;
      if (sc.type === "unknown" || sc.type === "on_request" || sc.type === "none") return;
      let hit = false;
      if (sc.type === "weekly"   && Array.isArray(sc.weekdays)) hit = sc.weekdays.includes(dow);
      if (sc.type === "biweekly" && Array.isArray(sc.weekdays) && Array.isArray(sc.weeks)) {
        hit = sc.weekdays.includes(dow) && sc.weeks.includes(weekOfMonth);
      }
      if (hit) {
        if (!map[dateStr]) map[dateStr] = [];
        map[dateStr].push(catId);
      }
    });
  }
  return map;
}

window.Calendar = { renderCalendar, buildCollectionMap };
