// ── custom-items.js: ユーザー自作ゴミアイテムの管理 ─────────────────────
// localStorage に保存・読み込みし、検索対象に動的追加する

const _CUSTOM_ITEMS_KEY = "gomi_app_custom_items";

// カテゴリ定義（表示名・色・アイコン）
const CUSTOM_ITEM_CATEGORIES = [
  { id: "burnable",   label: "燃えるゴミ",   icon: "🔴", textClass: "text-red-600",    bgClass: "bg-red-50",    borderClass: "border-red-200"    },
  { id: "unburnable", label: "燃えないゴミ", icon: "⚫", textClass: "text-gray-600",   bgClass: "bg-gray-50",   borderClass: "border-gray-200"   },
  { id: "can_bottle", label: "かん・びん",   icon: "🟢", textClass: "text-green-600",  bgClass: "bg-green-50",  borderClass: "border-green-200"  },
  { id: "pet_bottle", label: "ペットボトル", icon: "🟣", textClass: "text-purple-600", bgClass: "bg-purple-50", borderClass: "border-purple-200" },
  { id: "resource",   label: "資源ごみ",      icon: "🔵", textClass: "text-blue-600",   bgClass: "bg-blue-50",   borderClass: "border-blue-200"   },
  { id: "oversized",  label: "粗大ごみ",      icon: "🟠", textClass: "text-orange-600", bgClass: "bg-orange-50", borderClass: "border-orange-200" },
];

// ── 保存・読み込み ────────────────────────────────────────────────────────

function getCustomItems() {
  try {
    const raw = localStorage.getItem(_CUSTOM_ITEMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch (_) {}
  return [];
}

function saveCustomItems(items) {
  localStorage.setItem(_CUSTOM_ITEMS_KEY, JSON.stringify(items));
}

/**
 * カスタムアイテムを追加する
 * @param {string} name       ゴミの名前
 * @param {string} categoryId カテゴリID
 * @param {string} notes      捨て方の説明（改行区切りで複数可）
 * @returns {object} 追加したアイテム
 */
function addCustomItem(name, categoryId, notes) {
  const items = getCustomItems();
  const id    = "custom-" + Date.now();
  const item  = {
    id,
    name: name.trim(),
    aliases: [name.trim()],
    isCustom: true,
    rules: [
      {
        condition: "",
        categoryId,
        notes: notes.split("\n").map(s => s.trim()).filter(Boolean),
      },
    ],
  };
  items.push(item);
  saveCustomItems(items);
  return item;
}

/**
 * カスタムアイテムを削除する
 */
function removeCustomItem(id) {
  const items = getCustomItems().filter(item => item.id !== id);
  saveCustomItems(items);
}

// ── UI描画 ────────────────────────────────────────────────────────────────

/**
 * ホームの「カスタムゴミ登録」カードを描画する
 * @param {string} containerId
 * @param {Function} onAdd  追加後のコールバック
 */
function renderCustomItemEditor(containerId, onAdd) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const catOptions = CUSTOM_ITEM_CATEGORIES.map(c =>
    `<option value="${c.id}">${c.icon} ${c.label}</option>`
  ).join("");

  container.innerHTML = `
    <div class="space-y-3">
      <!-- ゴミの名前 -->
      <div>
        <label class="block text-xs font-bold text-gray-500 mb-1">ゴミの名前 <span class="text-red-400">*</span></label>
        <input id="ci-name" type="text" placeholder="例：バインダー、加湿器…"
          class="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm
                 focus:outline-none focus:ring-2 focus:ring-brand/40" />
      </div>

      <!-- ゴミの種類 -->
      <div>
        <label class="block text-xs font-bold text-gray-500 mb-1">ゴミの種類 <span class="text-red-400">*</span></label>
        <select id="ci-category"
          class="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm
                 focus:outline-none focus:ring-2 focus:ring-brand/40">
          <option value="">選択してください</option>
          ${catOptions}
        </select>
      </div>

      <!-- 捨て方 -->
      <div>
        <label class="block text-xs font-bold text-gray-500 mb-1">捨て方のメモ（任意・1行ずつ入力）</label>
        <textarea id="ci-notes" rows="3" placeholder="例：袋に入れて出す&#10;30cm以上は粗大ごみ"
          class="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm
                 focus:outline-none focus:ring-2 focus:ring-brand/40 resize-none"></textarea>
      </div>

      <!-- エラーメッセージ -->
      <p id="ci-error" class="text-xs text-red-500 hidden">ゴミの名前とゴミの種類は必須です。</p>

      <!-- 追加ボタン -->
      <button id="ci-add-btn"
        class="w-full py-3 rounded-xl bg-brand text-white font-bold text-sm
               hover:opacity-90 active:opacity-80 transition flex items-center justify-center gap-2">
        <span>＋</span> 検索欄に追加する
      </button>
    </div>`;

  document.getElementById("ci-add-btn").addEventListener("click", () => {
    const name     = document.getElementById("ci-name").value.trim();
    const category = document.getElementById("ci-category").value;
    const notes    = document.getElementById("ci-notes").value;
    const errEl    = document.getElementById("ci-error");

    if (!name || !category) {
      errEl.classList.remove("hidden");
      return;
    }
    errEl.classList.add("hidden");

    addCustomItem(name, category, notes);

    // フォームをリセット
    document.getElementById("ci-name").value     = "";
    document.getElementById("ci-category").value = "";
    document.getElementById("ci-notes").value    = "";

    if (onAdd) onAdd();
  });
}

/**
 * カスタムアイテム一覧を描画（ホームの登録済みリスト）
 * @param {string} containerId
 * @param {Function} onDelete  削除後のコールバック
 */
function renderCustomItemList(containerId, onDelete) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const items = getCustomItems();

  if (items.length === 0) {
    container.innerHTML = `
      <p class="text-xs text-gray-400 text-center py-3">
        まだ登録されたゴミはありません
      </p>`;
    return;
  }

  container.innerHTML = items.map(item => {
    const catId = item.rules[0]?.categoryId || "burnable";
    const cat   = CUSTOM_ITEM_CATEGORIES.find(c => c.id === catId) || CUSTOM_ITEM_CATEGORIES[0];
    return `
      <div class="flex items-center justify-between px-3 py-2.5 rounded-xl
                  border ${cat.borderClass} ${cat.bgClass} mb-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-base flex-shrink-0">${cat.icon}</span>
          <div class="min-w-0">
            <p class="font-bold text-sm ${cat.textClass} truncate">${item.name}</p>
            <p class="text-xs text-gray-400">${cat.label}</p>
          </div>
        </div>
        <button class="ci-delete-btn flex-shrink-0 ml-2 w-7 h-7 rounded-full bg-white
                       border border-gray-200 text-gray-400 hover:text-red-400
                       hover:border-red-300 transition text-sm flex items-center justify-center"
                data-id="${item.id}" aria-label="削除">✕</button>
      </div>`;
  }).join("");

  container.querySelectorAll(".ci-delete-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      removeCustomItem(btn.dataset.id);
      if (onDelete) onDelete();
    });
  });
}

// ── 検索統合 ──────────────────────────────────────────────────────────────

/**
 * WASTE_ITEMS にカスタムアイテムをマージして返す
 * （元の WASTE_ITEMS は変更しない）
 */
function getMergedItems() {
  return [...window.WASTE_DATA.WASTE_ITEMS, ...getCustomItems()];
}

// ── 公開 ─────────────────────────────────────────────────────────────────
window.CustomItems = {
  getCustomItems,
  addCustomItem,
  removeCustomItem,
  getMergedItems,
  renderCustomItemEditor,
  renderCustomItemList,
  CUSTOM_ITEM_CATEGORIES,
};
