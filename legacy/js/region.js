// ── region.js: 地域設定管理（全国対応版） ────────────────────────────────
// zipcloud API で郵便番号→住所取得、国土交通省APIで市区町村一覧取得
// ※ トップレベルで他モジュールを分割代入しない

const _STORAGE_KEY = "gomi_app_region_v2";
const _DEFAULT = { pref: "東京都", city: "渋谷区", municipalityId: "shibuya" };

// ── 47都道府県リスト ──────────────────────────────────────────────────────
const PREFECTURES = [
  "北海道","青森県","岩手県","宮城県","秋田県","山形県","福島県",
  "茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県",
  "新潟県","富山県","石川県","福井県","山梨県","長野県","岐阜県",
  "静岡県","愛知県","三重県","滋賀県","京都府","大阪府","兵庫県",
  "奈良県","和歌山県","鳥取県","島根県","岡山県","広島県","山口県",
  "徳島県","香川県","愛媛県","高知県","福岡県","佐賀県","長崎県",
  "熊本県","大分県","宮崎県","鹿児島県","沖縄県",
];

// ── 現在地域の取得・保存 ──────────────────────────────────────────────────

function getCurrentRegion() {
  try {
    const saved = JSON.parse(localStorage.getItem(_STORAGE_KEY) || "null");
    if (saved && saved.pref && saved.city) return saved;
  } catch (_) {}

  // 旧バージョンのキー（"gomi_app_region"）からの移行
  const oldId = localStorage.getItem("gomi_app_region");
  if (oldId) {
    const m = window.MunicipalityData.MUNICIPALITIES[oldId];
    if (m) {
      const migrated = { pref: m.prefecture, city: m.name, municipalityId: oldId };
      localStorage.setItem(_STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  }

  return { ..._DEFAULT };
}

function setCurrentRegion(pref, city) {
  // 既知自治体IDを解決
  const knownId = _resolveKnownId(pref, city);
  const region = { pref, city, municipalityId: knownId };
  localStorage.setItem(_STORAGE_KEY, JSON.stringify(region));
  window.dispatchEvent(new CustomEvent("regionChanged", { detail: region }));
}

/** 既知自治体マッピング（schedules付き） */
function _resolveKnownId(pref, city) {
  const m = window.MunicipalityData.MUNICIPALITIES;
  for (const [id, data] of Object.entries(m)) {
    if (data.prefecture === pref && data.name === city) return id;
  }
  return null; // 未対応 → フォールバック
}

/**
 * 現在地域の schedules を返す。
 * 優先順位: カスタム設定 > 既知自治体スケジュール > FALLBACK_SCHEDULES
 */
function getCurrentSchedules() {
  // 既知自治体のスケジュール
  const r = getCurrentRegion();
  if (r.municipalityId) {
    const m = window.MunicipalityData.MUNICIPALITIES[r.municipalityId];
    if (m) return m.schedules;
  }
  // フォールバック
  return window.MunicipalityData.FALLBACK_SCHEDULES;
}

/** 後方互換: 旧 getCurrentMunicipality() */
function getCurrentMunicipality() {
  const r = getCurrentRegion();
  if (r.municipalityId) {
    const m = window.MunicipalityData.MUNICIPALITIES[r.municipalityId];
    if (m) return m;
  }
  // 未対応自治体の場合は動的生成
  return {
    id: null,
    name: r.city,
    prefecture: r.pref,
    schedules: window.MunicipalityData.FALLBACK_SCHEDULES,
    contact: { oversized: "—", oversizedWeb: "#", official: "#" },
  };
}

// ── 市区町村一覧取得（国土交通省 国土数値情報API） ───────────────────────
const _cityCache = {};

async function fetchCities(pref) {
  if (_cityCache[pref]) return _cityCache[pref];
  // 国土数値情報APIは都道府県名→コードが必要なため、独自マッピングを使用
  const code = PREF_CODES[pref];
  if (!code) return [];
  try {
    const res = await fetch(
      `https://www.land.mlit.go.jp/webland/api/CitySearch?area=${code}`
    );
    const json = await res.json();
    if (json.status === "OK" && Array.isArray(json.city)) {
      const names = json.city.map((c) => c.city_name);
      _cityCache[pref] = names;
      return names;
    }
  } catch (_) {}
  return [];
}

// 都道府県名 → 2桁コード
const PREF_CODES = {
  "北海道":"01","青森県":"02","岩手県":"03","宮城県":"04","秋田県":"05",
  "山形県":"06","福島県":"07","茨城県":"08","栃木県":"09","群馬県":"10",
  "埼玉県":"11","千葉県":"12","東京都":"13","神奈川県":"14","新潟県":"15",
  "富山県":"16","石川県":"17","福井県":"18","山梨県":"19","長野県":"20",
  "岐阜県":"21","静岡県":"22","愛知県":"23","三重県":"24","滋賀県":"25",
  "京都府":"26","大阪府":"27","兵庫県":"28","奈良県":"29","和歌山県":"30",
  "鳥取県":"31","島根県":"32","岡山県":"33","広島県":"34","山口県":"35",
  "徳島県":"36","香川県":"37","愛媛県":"38","高知県":"39","福岡県":"40",
  "佐賀県":"41","長崎県":"42","熊本県":"43","大分県":"44","宮崎県":"45",
  "鹿児島県":"46","沖縄県":"47",
};

// ── 郵便番号 → 住所（zipcloud API） ────────────────────────────────────────

async function fetchAddressByZip(zip) {
  const clean = zip.replace(/[^0-9０-９]/g, "").replace(/[０-９]/g, (c) =>
    String.fromCharCode(c.charCodeAt(0) - 0xfee0)
  );
  if (clean.length < 7) return null;
  try {
    const res = await fetch(
      `https://zipcloud.ibsnet.co.jp/api/search?zipcode=${clean}`
    );
    const json = await res.json();
    if (json.status === 200 && json.results && json.results[0]) {
      const r = json.results[0];
      return { pref: r.address1, city: r.address2 };
    }
  } catch (_) {}
  return null;
}

// ── 設定画面UI描画 ────────────────────────────────────────────────────────

function renderRegionSelector(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const current = getCurrentRegion();

  const prefOptions = PREFECTURES.map((p) =>
    `<option value="${p}" ${p === current.pref ? "selected" : ""}>${p}</option>`
  ).join("");

  container.innerHTML = `
    <div class="space-y-4">

      <!-- 現在地ボタン -->
      <button id="geolocate-btn"
        class="w-full flex items-center justify-center gap-2 py-3 rounded-xl
               border-2 border-brand text-brand font-bold text-sm
               hover:bg-brand/5 active:bg-brand/10 transition">
        <span class="text-lg">📍</span> 現在地から自動設定
      </button>
      <p id="geo-msg" class="text-xs -mt-2 min-h-[1.2em] text-gray-400 text-center"></p>

      <!-- 都道府県 -->
      <div>
        <label class="block text-xs font-bold text-gray-500 mb-1">都道府県</label>
        <select id="pref-select"
          class="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm
                 focus:outline-none focus:ring-2 focus:ring-brand/40 appearance-none">
          ${prefOptions}
        </select>
      </div>

      <!-- 市区町村 -->
      <div>
        <label class="block text-xs font-bold text-gray-500 mb-1">市区町村</label>
        <div class="relative">
          <select id="city-select"
            class="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm
                   focus:outline-none focus:ring-2 focus:ring-brand/40 appearance-none">
            <option value="${current.city}">${current.city}</option>
          </select>
          <span id="city-loading" class="hidden absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">読込中…</span>
        </div>
      </div>

      <!-- 郵便番号検索 -->
      <div>
        <label class="block text-xs font-bold text-gray-500 mb-1">郵便番号で自動入力</label>
        <div class="flex gap-2">
          <div class="flex-1 flex items-center border border-gray-200 rounded-xl bg-white
                      px-3 py-2 gap-2 focus-within:ring-2 focus-within:ring-brand/40">
            <span class="text-gray-400 text-sm flex-shrink-0">〒</span>
            <input id="zip-input" type="text" inputmode="numeric" maxlength="8"
              placeholder="例: 150-0001"
              class="flex-1 text-sm bg-transparent focus:outline-none min-w-0" />
          </div>
          <button id="zip-search-btn"
            class="flex-shrink-0 px-4 py-2 rounded-xl bg-brand text-white text-sm
                   font-bold hover:opacity-90 active:opacity-80 transition">
            検索
          </button>
        </div>
        <p id="zip-result-msg" class="text-xs mt-1 min-h-[1.2em] text-gray-400"></p>
      </div>

      <!-- 決定ボタン -->
      <button id="region-save-btn"
        class="w-full py-3 rounded-xl bg-brand text-white font-bold text-sm
               hover:opacity-90 active:opacity-80 transition">
        この地域に設定する
      </button>

      <!-- 現在の設定 -->
      <div class="rounded-xl bg-brand/5 border border-brand/20 p-3">
        <p class="text-xs text-gray-500 mb-0.5">現在の設定</p>
        <p class="font-bold text-brand" id="current-region-label">
          ${current.pref} ${current.city}
        </p>
      </div>
    </div>`;

  // 都道府県変更 → 市区町村を動的ロード
  const prefSel = document.getElementById("pref-select");
  const citySel = document.getElementById("city-select");
  const cityLoading = document.getElementById("city-loading");

  async function loadCities(pref, selectCity) {
    cityLoading.classList.remove("hidden");
    citySel.disabled = true;
    const cities = await fetchCities(pref);
    citySel.innerHTML = cities.length
      ? cities.map((c) => `<option value="${c}" ${c === selectCity ? "selected" : ""}>${c}</option>`).join("")
      : `<option value="${selectCity || ""}">${selectCity || "（取得できませんでした）"}</option>`;
    citySel.disabled = false;
    cityLoading.classList.add("hidden");
  }

  // 初期ロード
  loadCities(current.pref, current.city);

  prefSel.addEventListener("change", () => loadCities(prefSel.value, ""));

  // 現在地ボタン
  document.getElementById("geolocate-btn").addEventListener("click", () => {
    _handleGeolocate(prefSel, citySel, loadCities);
  });

  // 郵便番号検索
  document.getElementById("zip-search-btn").addEventListener("click", _handleZipSearch);
  document.getElementById("zip-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); _handleZipSearch(); }
  });

  // 決定ボタン
  document.getElementById("region-save-btn").addEventListener("click", () => {
    const pref = prefSel.value;
    const city = citySel.value;
    if (!pref || !city) return;
    setCurrentRegion(pref, city);
    const lbl = document.getElementById("current-region-label");
    if (lbl) lbl.textContent = `${pref} ${city}`;
    _showSaveSuccess(pref, city);
  });
}

async function _handleZipSearch() {
  const zip = document.getElementById("zip-input")?.value?.trim() ?? "";
  const msg = document.getElementById("zip-result-msg");
  if (!zip) {
    msg.textContent = "郵便番号を入力してください";
    msg.className = "text-xs mt-1 min-h-[1.2em] text-red-400";
    return;
  }
  msg.textContent = "検索中…";
  msg.className = "text-xs mt-1 min-h-[1.2em] text-gray-400";

  const addr = await fetchAddressByZip(zip);
  if (addr) {
    // 都道府県セレクトを更新
    const prefSel = document.getElementById("pref-select");
    if (prefSel) prefSel.value = addr.pref;
    // 市区町村リストを再ロードして該当市区町村を選択
    const cities = await fetchCities(addr.pref);
    const citySel = document.getElementById("city-select");
    if (citySel) {
      citySel.innerHTML = cities.length
        ? cities.map((c) => `<option value="${c}" ${c === addr.city ? "selected" : ""}>${c}</option>`).join("")
        : `<option value="${addr.city}">${addr.city}</option>`;
    }
    msg.textContent = `✅ ${addr.pref} ${addr.city} が見つかりました。「この地域に設定する」を押して確定してください。`;
    msg.className = "text-xs mt-1 min-h-[1.2em] text-green-600";
  } else {
    msg.textContent = "⚠ 住所が見つかりませんでした。郵便番号を確認してください。";
    msg.className = "text-xs mt-1 min-h-[1.2em] text-red-400";
  }
}

// ── 現在地取得 → 逆ジオコーディング ────────────────────────────────────

/**
 * Geolocation API で現在地を取得し、国土地理院の逆ジオコーディングAPIで
 * 都道府県・市区町村を特定してセレクトに反映する
 */
function _handleGeolocate(prefSel, citySel, loadCities) {
  const geoMsg = document.getElementById("geo-msg");
  const btn    = document.getElementById("geolocate-btn");

  if (!navigator.geolocation) {
    geoMsg.textContent = "⚠ このブラウザは位置情報に対応していません";
    geoMsg.className = "text-xs -mt-2 min-h-[1.2em] text-red-400 text-center";
    return;
  }

  // ボタンをローディング状態に
  btn.disabled = true;
  btn.innerHTML = `<span class="animate-spin inline-block mr-1">⏳</span> 位置情報を取得中…`;
  geoMsg.textContent = "";

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const { latitude, longitude } = pos.coords;
      geoMsg.textContent = "住所に変換中…";
      geoMsg.className = "text-xs -mt-2 min-h-[1.2em] text-gray-400 text-center";

      const addr = await _reverseGeocode(latitude, longitude);

      // ボタンを元に戻す
      btn.disabled = false;
      btn.innerHTML = `<span class="text-lg">📍</span> 現在地から自動設定`;

      if (addr) {
        // 都道府県セレクトを更新
        prefSel.value = addr.pref;
        // 市区町村リストを再ロードして選択
        await loadCities(addr.pref, addr.city);
        geoMsg.textContent = `✅ ${addr.pref} ${addr.city} を検出しました。「この地域に設定する」を押して確定してください。`;
        geoMsg.className = "text-xs -mt-2 min-h-[1.2em] text-green-600 text-center";
      } else {
        geoMsg.textContent = "⚠ 住所の取得に失敗しました。手動で選択してください。";
        geoMsg.className = "text-xs -mt-2 min-h-[1.2em] text-red-400 text-center";
      }
    },
    (err) => {
      btn.disabled = false;
      btn.innerHTML = `<span class="text-lg">📍</span> 現在地から自動設定`;
      const messages = {
        1: "位置情報の使用が拒否されました。ブラウザの設定を確認してください。",
        2: "位置情報を取得できませんでした。",
        3: "位置情報の取得がタイムアウトしました。",
      };
      geoMsg.textContent = `⚠ ${messages[err.code] || "位置情報の取得に失敗しました。"}`;
      geoMsg.className = "text-xs -mt-2 min-h-[1.2em] text-red-400 text-center";
    },
    { timeout: 10000, maximumAge: 60000 }
  );
}

/**
 * 緯度・経度から都道府県・市区町村を取得する（国土地理院 逆ジオコーディングAPI）
 * @param {number} lat
 * @param {number} lng
 * @returns {Promise<{pref:string, city:string}|null>}
 */
async function _reverseGeocode(lat, lng) {
  try {
    const res = await fetch(
      `https://mreversegeocoder.gsi.go.jp/reverse-geocoder/LonLatToAddress?lat=${lat}&lon=${lng}`
    );
    const json = await res.json();
    // レスポンス例: { results: { muniCd: "13113", lv01Nm: "渋谷区" } }
    if (json.results && json.results.muniCd) {
      const code = json.results.muniCd; // 5桁の自治体コード
      const prefCode = code.slice(0, 2);          // 先頭2桁 = 都道府県コード
      const cityName = json.results.lv01Nm || ""; // 市区町村名

      // 都道府県コード → 都道府県名
      const prefName = _prefCodeToName(prefCode);
      if (prefName && cityName) {
        return { pref: prefName, city: cityName };
      }
    }
  } catch (_) {}
  return null;
}

/** 都道府県コード（文字列2桁）→ 都道府県名 */
function _prefCodeToName(code) {
  const map = {
    "01":"北海道","02":"青森県","03":"岩手県","04":"宮城県","05":"秋田県",
    "06":"山形県","07":"福島県","08":"茨城県","09":"栃木県","10":"群馬県",
    "11":"埼玉県","12":"千葉県","13":"東京都","14":"神奈川県","15":"新潟県",
    "16":"富山県","17":"石川県","18":"福井県","19":"山梨県","20":"長野県",
    "21":"岐阜県","22":"静岡県","23":"愛知県","24":"三重県","25":"滋賀県",
    "26":"京都府","27":"大阪府","28":"兵庫県","29":"奈良県","30":"和歌山県",
    "31":"鳥取県","32":"島根県","33":"岡山県","34":"広島県","35":"山口県",
    "36":"徳島県","37":"香川県","38":"愛媛県","39":"高知県","40":"福岡県",
    "41":"佐賀県","42":"長崎県","43":"熊本県","44":"大分県","45":"宮崎県",
    "46":"鹿児島県","47":"沖縄県",
  };
  return map[code] || null;
}

function _showSaveSuccess(pref, city) {
  const msg = document.getElementById("zip-result-msg");
  if (msg) {
    msg.textContent = `✅ ${pref} ${city} に設定しました`;
    msg.className = "text-xs mt-1 min-h-[1.2em] text-green-600";
  }
}

// ── 公開 ─────────────────────────────────────────────────────────────────
window.Region = {
  getCurrentRegion,
  getCurrentMunicipality,
  getCurrentSchedules,
  setCurrentRegion,
  renderRegionSelector,
};
