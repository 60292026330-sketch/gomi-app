// ── app.js: メインエントリ・タブナビ・イベント制御 ───────────────────────
// ※ トップレベルで他モジュールを分割代入しない（ロード順エラー回避）

// ── 状態 ──────────────────────────────────────────────────────────────────
let currentTab       = "home";
let currentSchedules = window.Region.getCurrentSchedules();

// ── DOM 参照 ──────────────────────────────────────────────────────────────
const searchInput      = document.getElementById("search-input");
const searchClearBtn   = document.getElementById("search-clear");
const suggestionsBox   = document.getElementById("suggestions");
const resultsSection   = document.getElementById("results-section");
const resultsContainer = document.getElementById("results-container");
const tabHome          = document.getElementById("tab-home");
const tabCalendar      = document.getElementById("tab-calendar");
const tabSettings      = document.getElementById("tab-settings");
const tabButtons       = document.querySelectorAll("nav [data-tab]");

// ── 初期描画 ──────────────────────────────────────────────────────────────
_initHome();

// ── タブ切替 ─────────────────────────────────────────────────────────────
tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => _switchTab(btn.dataset.tab));
});

function _switchTab(tabId) {
  _hideResults();
  currentTab = tabId;
  [tabHome, tabCalendar, tabSettings].forEach((s) => s?.classList.add("hidden"));

  tabButtons.forEach((btn) => {
    const active = btn.dataset.tab === tabId;
    btn.classList.toggle("text-brand",         active);
    btn.classList.toggle("border-brand",       active);
    btn.classList.toggle("border-transparent", !active);
    btn.classList.toggle("text-gray-400",      !active);
  });

  if (tabId === "home") {
    tabHome?.classList.remove("hidden");
  } else if (tabId === "calendar") {
    tabCalendar?.classList.remove("hidden");
    window.Calendar.renderCalendar("calendar-container", window.Region.getCurrentMunicipality());
  } else if (tabId === "settings") {
    tabSettings?.classList.remove("hidden");
    _renderContactInfo("contact-info");
  }
}

// ── ホーム初期化 ──────────────────────────────────────────────────────────
function _initHome() {
  currentSchedules = window.Region.getCurrentSchedules();
  window.UI.renderTodayBanner("today-banner", currentSchedules);
  window.UI.renderWeekSchedule("week-schedule", currentSchedules);

  // カスタムゴミ登録UIを描画
  if (window.CustomItems) {
    window.CustomItems.renderCustomItemEditor("custom-item-editor", () => {
      window.CustomItems.renderCustomItemList("custom-item-list-body", () => {
        window.CustomItems.renderCustomItemList("custom-item-list-body", null);
      });
      _showToast("検索欄に追加しました ✅");
    });
    window.CustomItems.renderCustomItemList("custom-item-list-body", () => {
      window.CustomItems.renderCustomItemList("custom-item-list-body", null);
      _showToast("削除しました");
    });
  }
}

// ── カスタム日付変更イベント（「保存」ボタン押下時に発火）───────────────
window.addEventListener("customDatesChanged", () => {
  currentSchedules = window.Region.getCurrentSchedules();
  window.UI.renderTodayBanner("today-banner", currentSchedules);
  window.UI.renderWeekSchedule("week-schedule", currentSchedules);
  _showToast("カレンダーを保存しました ✅");
});

// ── 設定画面: 連絡先（ユーザーが自由に記入・保存） ─────────────────────
const _CONTACT_KEY = "gomi_app_contact_info";

function _renderContactInfo(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  // 保存済みデータを読み込む
  let saved = { phone: "", url: "", memo: "" };
  try {
    const raw = localStorage.getItem(_CONTACT_KEY);
    if (raw) saved = { ...saved, ...JSON.parse(raw) };
  } catch (_) {}

  el.innerHTML = `
    <div class="space-y-4">
      <p class="text-xs text-gray-500 leading-relaxed">
        お住まいの市区町村の電話番号や公式サイトをご記入ください
      </p>

      <!-- 電話番号 -->
      <div>
        <label class="block text-xs font-bold text-gray-500 mb-1">📞 電話番号</label>
        <input id="contact-phone" type="tel" inputmode="tel"
          placeholder="例: 03-0000-0000"
          value="${_escAttr(saved.phone)}"
          class="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm
                 focus:outline-none focus:ring-2 focus:ring-brand/40" />
        ${saved.phone ? `<a href="tel:${_escAttr(saved.phone)}" class="mt-1 inline-block text-xs text-brand font-bold">📞 発信する</a>` : ""}
      </div>

      <!-- URL -->
      <div>
        <label class="block text-xs font-bold text-gray-500 mb-1">🌐 公式サイトURL</label>
        <input id="contact-url" type="url" inputmode="url"
          placeholder="例: https://www.city.example.jp/"
          value="${_escAttr(saved.url)}"
          class="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm
                 focus:outline-none focus:ring-2 focus:ring-brand/40" />
        ${saved.url ? `<a href="${_escAttr(saved.url)}" target="_blank" rel="noopener" class="mt-1 inline-block text-xs text-brand underline break-all">${_escHtml(saved.url)}</a>` : ""}
      </div>

      <!-- メモ -->
      <div>
        <label class="block text-xs font-bold text-gray-500 mb-1">📝 メモ（受付時間など）</label>
        <textarea id="contact-memo" rows="2"
          placeholder="例: 平日9:00〜17:00受付"
          class="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm
                 focus:outline-none focus:ring-2 focus:ring-brand/40 resize-none"
        >${_escHtml(saved.memo)}</textarea>
      </div>

      <!-- 保存ボタン -->
      <button id="contact-save-btn"
        class="w-full py-3 rounded-xl bg-brand text-white font-bold text-sm
               hover:opacity-90 active:opacity-80 transition">
        保存する
      </button>
      <p id="contact-save-msg" class="text-xs text-center text-gray-400 min-h-[1em]"></p>
    </div>`;

  document.getElementById("contact-save-btn").addEventListener("click", () => {
    const data = {
      phone: document.getElementById("contact-phone").value.trim(),
      url:   document.getElementById("contact-url").value.trim(),
      memo:  document.getElementById("contact-memo").value.trim(),
    };
    localStorage.setItem(_CONTACT_KEY, JSON.stringify(data));
    // 再描画して保存結果を反映
    _renderContactInfo(containerId);
    const msg = document.getElementById("contact-save-msg");
    if (msg) { msg.textContent = "✅ 保存しました"; setTimeout(() => { msg.textContent = ""; }, 2000); }
  });
}

// HTML属性エスケープ（XSS防止）
function _escAttr(s) { return (s || "").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
function _escHtml(s) { return (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

// ── 検索入力イベント ──────────────────────────────────────────────────────
let _debounceTimer = null;

searchInput.addEventListener("input", () => {
  const q = searchInput.value.trim();
  searchClearBtn.classList.toggle("hidden", q === "");
  clearTimeout(_debounceTimer);
  _debounceTimer = setTimeout(() => {
    if (q === "") { _hideSuggestions(); _hideResults(); return; }
    const allItems  = window.CustomItems ? window.CustomItems.getMergedItems() : window.WASTE_DATA.WASTE_ITEMS;
    const suggestions = window.Search.getSuggestions(q, allItems);
    window.UI.renderSuggestions("suggestions", suggestions, currentSchedules, (item) => {
      searchInput.value = item.name;
      searchClearBtn.classList.remove("hidden");
      _hideSuggestions();
      _doSearch(item.name);
    });
  }, 150);
});

searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); _hideSuggestions(); _doSearch(searchInput.value.trim()); }
  if (e.key === "ArrowDown") { suggestionsBox.querySelector("button")?.focus(); }
});

searchClearBtn.addEventListener("click", () => {
  searchInput.value = "";
  searchClearBtn.classList.add("hidden");
  _hideSuggestions();
  _hideResults();
  searchInput.focus();
});

document.addEventListener("click", (e) => {
  if (!e.target.closest("#search-wrapper")) _hideSuggestions();
});

// ── 検索実行 ──────────────────────────────────────────────────────────────
function _doSearch(query) {
  if (!query || !query.trim()) { _hideResults(); return; }
  // カスタムアイテムも含めたマージリストで検索
  const allItems = window.CustomItems
    ? window.CustomItems.getMergedItems()
    : window.WASTE_DATA.WASTE_ITEMS;
  const results = window.Search.searchWasteItems(query.trim(), allItems);
  [tabHome, tabCalendar, tabSettings].forEach((s) => s?.classList.add("hidden"));
  resultsSection.classList.remove("hidden");
  window.UI.renderSearchResults("results-container", results, currentSchedules);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ── 「戻る」ボタン ────────────────────────────────────────────────────────
document.getElementById("back-btn")?.addEventListener("click", () => {
  searchInput.value = "";
  searchClearBtn.classList.add("hidden");
  _hideSuggestions();
  _hideResults();
});

// ── クイック検索タグ ──────────────────────────────────────────────────────
document.querySelectorAll(".quick-tag").forEach((btn) => {
  btn.addEventListener("click", () => {
    const q = btn.textContent.trim();
    searchInput.value = q;
    searchClearBtn.classList.remove("hidden");
    _hideSuggestions();
    _doSearch(q);
  });
});

// ── 表示ヘルパー ──────────────────────────────────────────────────────────
function _hideResults() {
  resultsSection.classList.add("hidden");
  if (resultsContainer) resultsContainer.innerHTML = "";
  if (currentTab === "home")     tabHome?.classList.remove("hidden");
  if (currentTab === "calendar") tabCalendar?.classList.remove("hidden");
  if (currentTab === "settings") tabSettings?.classList.remove("hidden");
}

function _hideSuggestions() {
  suggestionsBox.classList.add("hidden");
  suggestionsBox.innerHTML = "";
}

// ── トースト通知 ──────────────────────────────────────────────────────────
function _showToast(message) {
  const existing = document.getElementById("toast");
  if (existing) existing.remove();
  const toast = document.createElement("div");
  toast.id = "toast";
  toast.className = "fixed bottom-20 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-sm px-5 py-2.5 rounded-full shadow-lg z-50 whitespace-nowrap";
  toast.textContent = message;
  document.body.appendChild(toast);
  requestAnimationFrame(() => {
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.3s";
      setTimeout(() => toast.remove(), 300);
    }, 2200);
  });
}

window._doSearch = _doSearch;
