// ── ui.js: DOM描画コンポーネント ──────────────────────────────────────────
// ※ トップレベルで他モジュールを分割代入しない（ロード順エラー回避）
//    各関数内で window.Utils を参照する

// ── 今日の収集ゴミ バナー ────────────────────────────────────────────────

function renderTodayBanner(containerId, schedules) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // カスタム日付が1件以上保存されていればunknown地域でも処理を続ける
  const customDates   = window.ScheduleEditor ? window.ScheduleEditor.getCustomDates() : {};
  const hasCustom     = Object.values(customDates).some((d) => Array.isArray(d) && d.length > 0);

  const allUnknown = Object.values(schedules).every(
    (s) => s.schedule.type === "unknown" || s.schedule.type === "on_request"
  );

  // カスタムデータがなく、かつ地域スケジュール未対応 → 案内メッセージ
  if (allUnknown && !hasCustom) {
    container.innerHTML = `
      <div class="flex items-center gap-2 text-yellow-700 text-sm">
        <span class="text-xl">📋</span>
        <span>収集日は市区町村の公式サイトをご確認ください</span>
      </div>`;
    return;
  }

  const todayIds = window.Utils.getTodayCategories(schedules);

  if (todayIds.length === 0) {
    container.innerHTML = `
      <div class="flex items-center gap-2 text-gray-500 text-sm">
        <span class="text-xl">📭</span>
        <span>今日の収集はありません</span>
      </div>`;
    return;
  }

  const badges = todayIds.map((id) => {
    const cat   = schedules[id];
    const style = window.Utils.getCategoryStyle(id);
    return `<span class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-white text-sm font-bold ${style.badge}">
      ${getCategoryIcon(id)} ${cat.label}
    </span>`;
  }).join("");

  container.innerHTML = `
    <div class="flex flex-wrap items-center gap-2">
      <span class="text-sm font-bold text-gray-600">今日のゴミ：</span>
      ${badges}
    </div>`;
}

// ── 次回収集日一覧 ────────────────────────────────────────────────────────

function renderWeekSchedule(containerId, schedules) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // カスタム日付が1件以上保存されていればunknown地域でも処理を続ける
  const customDates = window.ScheduleEditor ? window.ScheduleEditor.getCustomDates() : {};
  const hasCustom   = Object.values(customDates).some((d) => Array.isArray(d) && d.length > 0);

  const allUnknown = Object.values(schedules).every(
    (s) => s.schedule.type === "unknown" || s.schedule.type === "on_request"
  );

  // カスタムデータがなく、かつ地域スケジュール未対応 → 案内メッセージ
  if (allUnknown && !hasCustom) {
    container.innerHTML = `
      <div class="rounded-xl bg-yellow-50 border border-yellow-200 px-4 py-3 text-sm text-yellow-800">
        <p class="font-bold mb-1">📋 収集スケジュール未対応の地域です</p>
        <p class="text-xs leading-relaxed">
          カレンダータブで収集日を設定すると、ここに表示されます。<br>
          ゴミの分別検索（種類・捨て方）はご利用いただけます。
        </p>
      </div>`;
    return;
  }

  const items = Object.entries(schedules)
    .filter(([, s]) => s.schedule.type !== "on_request" && s.schedule.type !== "unknown")
    .map(([id, s]) => {
      const style = window.Utils.getCategoryStyle(id);
      const next  = window.Utils.getNextCollectionDate(s.schedule, null, id);
      return { id, label: s.label, style, nextLabel: next.label };
    });

  // カスタム日付のみ設定（type:unknown/none含む）のカテゴリも追加
  if (window.ScheduleEditor) {
    const catDefs = window.ScheduleEditor.CATEGORY_DEFS;
    catDefs.forEach(({ id, label }) => {
      if ((customDates[id] || []).length === 0) return;
      if (items.some((i) => i.id === id)) return;
      const style = window.Utils.getCategoryStyle(id);
      const next  = window.Utils.getNextCollectionDate({ type: "none" }, null, id);
      if (next.date) items.push({ id, label, style, nextLabel: next.label });
    });
  }

  // 表示するアイテムがない場合
  if (items.length === 0) {
    container.innerHTML = `
      <div class="flex items-center gap-2 text-gray-500 text-sm">
        <span class="text-xl">📭</span>
        <span>次回の収集日はありません</span>
      </div>`;
    return;
  }

  container.innerHTML = items.map(({ id, label, style, nextLabel }) => `
    <div class="flex items-center justify-between p-3 rounded-xl border ${style.border} ${style.bg}">
      <div class="flex items-center gap-2">
        <span class="text-lg">${getCategoryIcon(id)}</span>
        <span class="font-bold text-sm ${style.text}">${label}</span>
      </div>
      <span class="text-xs text-gray-500">${nextLabel}</span>
    </div>
  `).join("");
}

// ── 検索結果カード群 ──────────────────────────────────────────────────────

function renderSearchResults(containerId, items, schedules) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (items.length === 0) {
    container.innerHTML = `
      <div class="text-center py-12 text-gray-400">
        <div class="text-5xl mb-3">🔍</div>
        <p class="text-sm">該当するゴミが見つかりませんでした</p>
        <p class="text-xs mt-1">別のキーワードで試してみてください</p>
      </div>`;
    return;
  }

  container.innerHTML = items.map((item) => renderItemCard(item, schedules)).join("");
}

function renderItemCard(item, schedules) {
  // カテゴリIDからラベルを引く補助関数（schedulesにないIDも対応）
  function _catLabel(catId) {
    if (schedules[catId]?.label) return schedules[catId].label;
    const def = window.ScheduleEditor?.CATEGORY_DEFS?.find(d => d.id === catId);
    if (def) return def.label;
    const fallback = window.MunicipalityData?.FALLBACK_SCHEDULES?.[catId]?.label;
    if (fallback) return fallback;
    return catId;
  }
  function _catScheduleType(catId) {
    return schedules[catId]?.schedule?.type ?? "unknown";
  }

  const rulesHtml = item.rules.map((rule) => {
    const style = window.Utils.getCategoryStyle(rule.categoryId);
    const label = _catLabel(rule.categoryId);
    const schedType = _catScheduleType(rule.categoryId);
    const next  = window.Utils.getNextCollectionDate(
      schedules[rule.categoryId]?.schedule ?? { type: "unknown" },
      null,
      rule.categoryId
    );

    const conditionBadge = rule.condition
      ? `<span class="text-xs px-2 py-0.5 rounded-full bg-white border ${style.border} ${style.text} font-medium">${rule.condition}</span>`
      : "";

    const notesHtml = rule.notes.map((note) =>
      `<li class="flex items-start gap-1.5"><span class="mt-0.5 text-yellow-500">⚠</span><span>${note}</span></li>`
    ).join("");

    const nextCollectHtml = schedType === "on_request"
      ? `<div class="mt-3 rounded-lg bg-orange-50 border border-orange-200 px-3 py-2 text-xs text-orange-700">
           <span class="font-bold">📋 粗大ごみ受付センター</span><br>
           申込は設定画面の連絡先からご確認ください
         </div>`
      : "";

    return `
      <div class="rounded-xl border ${style.border} overflow-hidden mb-3">
        <div class="flex items-center gap-2 px-4 py-3 ${style.bg}">
          <span class="text-2xl">${getCategoryIcon(rule.categoryId)}</span>
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-bold ${style.text}">${label}</span>
            ${conditionBadge}
          </div>
        </div>
        <div class="px-4 py-3 bg-white">
          <ul class="text-sm text-gray-600 space-y-1.5">${notesHtml}</ul>
          ${nextCollectHtml}
        </div>
      </div>`;
  }).filter(Boolean).join("");

  return `
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-4 fade-in">
      <h2 class="text-xl font-bold text-gray-800 mb-3">「${item.name}」の捨て方</h2>
      ${rulesHtml || '<p class="text-sm text-gray-400">捨て方のデータがありません</p>'}
    </div>`;
}

// ── サジェストドロップダウン ──────────────────────────────────────────────

function renderSuggestions(containerId, suggestions, schedules, onSelect) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (suggestions.length === 0) {
    container.classList.add("hidden");
    return;
  }

  container.classList.remove("hidden");
  container.innerHTML = suggestions.map((item) => {
    const firstCatId = item.rules[0]?.categoryId;
    // schedules にない場合（カスタムアイテムなど）はCUSTOM_ITEM_CATEGORIESから引く
    const cat   = schedules[firstCatId]
      ?? window.CustomItems?.CUSTOM_ITEM_CATEGORIES?.find(c => c.id === firstCatId)
      ?? window.MunicipalityData?.FALLBACK_SCHEDULES?.[firstCatId];
    const style = window.Utils.getCategoryStyle(firstCatId);
    return `
      <button
        class="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-3 border-b border-gray-100 last:border-0 transition-colors"
        data-id="${item.id}">
        <span class="text-lg">${getCategoryIcon(firstCatId)}</span>
        <div>
          <span class="font-medium text-gray-800">${item.name}</span>
          <span class="text-xs ml-2 ${style.text}">${cat?.label ?? ""}</span>
        </div>
      </button>`;
  }).join("");

  container.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      // カスタムアイテムも含めたマージリストから検索
      const allItems = window.CustomItems
        ? window.CustomItems.getMergedItems()
        : window.WASTE_DATA.WASTE_ITEMS;
      const item = allItems.find((i) => i.id === id);
      if (item) onSelect(item);
    });
  });
}

// ── 空状態 ────────────────────────────────────────────────────────────────

function renderEmptyState(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = `
    <div class="text-center py-12 text-gray-400">
      <div class="text-6xl mb-4">🗑️</div>
      <p class="text-base font-medium text-gray-500">ゴミの名前を入力して検索</p>
      <p class="text-xs mt-2 text-gray-400">例：フライパン、スプレー缶、電池</p>
    </div>`;
}

// ── カテゴリアイコン ──────────────────────────────────────────────────────

function getCategoryIcon(categoryId) {
  const icons = {
    burnable:       "🔴",
    unburnable:     "⚫",
    can_bottle_pet: "🟢",
    can_bottle:     "🟢",
    pet_bottle:     "🟣",
    resource:       "🔵",
    oversized:      "🟠",
  };
  return icons[categoryId] ?? "⚪";
}

window.UI = {
  renderTodayBanner,
  renderWeekSchedule,
  renderSearchResults,
  renderSuggestions,
  renderEmptyState,
  getCategoryIcon,
};
