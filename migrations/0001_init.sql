-- ════════════════════════════════════════════════════════════════════
--  ゴミ分別ガイド データベース設計（Cloudflare D1 / SQLite）
--  方針: 同じ情報を二重に持たない（正規化）。個人を特定できる情報は保存しない。
-- ════════════════════════════════════════════════════════════════════

-- ── 自治体（市区町村） ─────────────────────────────────────────────────
CREATE TABLE municipalities (
  code            TEXT PRIMARY KEY,          -- 全国地方公共団体コード（5桁）例: 45201
  pref_code       TEXT NOT NULL,             -- 都道府県コード 例: 45
  pref_name       TEXT NOT NULL,
  name            TEXT NOT NULL,
  name_kana       TEXT NOT NULL,
  name_en         TEXT NOT NULL,
  data_status     TEXT NOT NULL DEFAULT 'none' CHECK (data_status IN ('verified', 'none')),
  official_url    TEXT,                      -- ごみ情報の公式ページ
  oversized_phone TEXT,                      -- 粗大ごみ受付の電話
  oversized_url   TEXT,                      -- 粗大ごみ受付のWebページ
  put_out_time    TEXT,                      -- 出す時間（例: 8:30）
  valid_from      TEXT,                      -- データの有効期間（年度）
  valid_to        TEXT,
  notes           TEXT NOT NULL DEFAULT '[]', -- 出し方の共通ルール（JSON配列）
  sources         TEXT NOT NULL DEFAULT '[]'  -- 出典URL（JSON配列）
);
CREATE INDEX idx_municipalities_pref ON municipalities(pref_code);

-- ── 自治体ごとの分別区分 ───────────────────────────────────────────────
-- municipality_code = '00000' は「標準（未対応の自治体用）」
CREATE TABLE categories (
  municipality_code TEXT NOT NULL,
  kind              TEXT NOT NULL,           -- 共通の種類（burnable など）
  label             TEXT NOT NULL,           -- 自治体での呼び名（例: 燃やせるごみ）
  note              TEXT,                    -- 袋の色・出し方など
  sort              INTEGER NOT NULL,
  PRIMARY KEY (municipality_code, kind)
);

-- 自治体に区分がない種類を、どの区分で出すか（例: 目黒区では缶・びん → 資源）
CREATE TABLE kind_map (
  municipality_code TEXT NOT NULL,
  from_kind         TEXT NOT NULL,
  to_kind           TEXT NOT NULL,
  PRIMARY KEY (municipality_code, from_kind)
);

-- ── 収集地区と収集日 ──────────────────────────────────────────────────
CREATE TABLE districts (
  id                TEXT PRIMARY KEY,        -- 例: 45201-kita-a
  municipality_code TEXT NOT NULL REFERENCES municipalities(code),
  name              TEXT NOT NULL,           -- 例: 北A
  area_note         TEXT,                    -- 対象地域の説明
  sort              INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_districts_muni ON districts(municipality_code);

CREATE TABLE collection_rules (
  district_id TEXT NOT NULL REFERENCES districts(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,
  pattern     TEXT NOT NULL CHECK (pattern IN ('weekly', 'nth')),
  weekdays    TEXT NOT NULL,                 -- JSON 例: [1,4]（0=日〜6=土）
  nths        TEXT,                          -- JSON 例: [1,3]（第1・第3）
  label_ja    TEXT NOT NULL,                 -- 資料の元の表記（例: 第1・3火）
  PRIMARY KEY (district_id, kind)
);

-- 年末年始の休み・振替など、曜日のルールから外れる日
CREATE TABLE collection_exceptions (
  district_id TEXT NOT NULL REFERENCES districts(id) ON DELETE CASCADE,
  date        TEXT NOT NULL,                 -- YYYY-MM-DD
  kind        TEXT NOT NULL,                 -- '*' = すべて
  action      TEXT NOT NULL CHECK (action IN ('skip', 'add')),
  PRIMARY KEY (district_id, date, kind)
);

-- 町名 → 収集地区（住所から地区を探すため）
CREATE TABLE towns (
  municipality_code TEXT NOT NULL REFERENCES municipalities(code),
  name              TEXT NOT NULL,
  kana              TEXT NOT NULL,
  district_id       TEXT NOT NULL REFERENCES districts(id),
  note              TEXT,                    -- 例: 国道10号から西側
  PRIMARY KEY (municipality_code, name, district_id)
);

-- ── ゴミの品目と捨て方 ────────────────────────────────────────────────
CREATE TABLE waste_items (
  id   TEXT PRIMARY KEY,                     -- 例: frying-pan
  name TEXT NOT NULL,                        -- 日本語名
  sort INTEGER NOT NULL
);

-- 検索用の別名（ひらがな・英語・各言語の名前など）。lang = 'ja' は日本語の別名（いつも使う）
CREATE TABLE item_aliases (
  item_id TEXT NOT NULL REFERENCES waste_items(id) ON DELETE CASCADE,
  lang    TEXT NOT NULL DEFAULT 'ja',
  alias   TEXT NOT NULL,
  PRIMARY KEY (item_id, lang, alias)
);
CREATE INDEX idx_item_aliases_lang ON item_aliases(lang);

-- 捨て方のルール。municipality_code = '00000' は標準ルール。
-- 自治体のルールがあれば、そちらを優先して表示する。
CREATE TABLE item_rules (
  id                INTEGER PRIMARY KEY,
  item_id           TEXT NOT NULL REFERENCES waste_items(id) ON DELETE CASCADE,
  municipality_code TEXT NOT NULL,
  seq               INTEGER NOT NULL,
  kind              TEXT NOT NULL,
  condition         TEXT NOT NULL DEFAULT '',
  notes             TEXT NOT NULL DEFAULT '[]' -- JSON配列
);
CREATE INDEX idx_item_rules ON item_rules(municipality_code, item_id);

-- 翻訳辞書（データの日本語の原文 → 各言語）。元は data/translations/*.mjs
CREATE TABLE translations (
  lang   TEXT NOT NULL,
  source TEXT NOT NULL,
  text   TEXT NOT NULL,
  PRIMARY KEY (lang, source)
);

-- ── 利用者 ────────────────────────────────────────────────────────────
-- 氏名・顔写真は保存しない。メールアドレスもそのままは保存せず、
-- サーバーだけが知る秘密の鍵でハッシュ化した値（照合用）を持つ。
CREATE TABLE users (
  id                TEXT PRIMARY KEY,
  email_hash        TEXT NOT NULL UNIQUE,    -- HMAC-SHA256(AUTH_SECRET, メールアドレス)
  password_hash     TEXT NOT NULL,           -- pbkdf2-sha256$回数$salt$hash（秘密の鍵を混ぜてから計算）
  recovery_hash     TEXT NOT NULL,           -- パスワードを忘れたときの復旧コードのハッシュ
  lang              TEXT NOT NULL DEFAULT 'ja',
  municipality_code TEXT,
  district_id       TEXT,
  calendar_token    TEXT NOT NULL UNIQUE,    -- カレンダー購読URL用（推測できない乱数）
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL
);

-- ログイン状態。トークンそのものではなく、そのハッシュ値だけを保存する
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_sessions_user ON sessions(user_id);

-- 利用者が自分で追加したゴミ
CREATE TABLE user_items (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  kind       TEXT NOT NULL,
  notes      TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);
CREATE INDEX idx_user_items_user ON user_items(user_id);

-- 利用者が自分で追加した収集日
CREATE TABLE user_dates (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date    TEXT NOT NULL,
  kind    TEXT NOT NULL,
  PRIMARY KEY (user_id, date, kind)
);

-- 粗大ごみ・連絡先メモ
CREATE TABLE user_contacts (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  phone   TEXT NOT NULL DEFAULT '',
  url     TEXT NOT NULL DEFAULT '',
  memo    TEXT NOT NULL DEFAULT ''
);

-- AI画像判定の利用回数（使いすぎ防止）。画像そのものは保存しない
CREATE TABLE ai_usage (
  day        TEXT NOT NULL,
  client_key TEXT NOT NULL,                  -- 利用者ID または IPアドレスのハッシュ値
  count      INTEGER NOT NULL,
  PRIMARY KEY (day, client_key)
);

-- ログイン・登録・パスワード復旧の試行回数（総当たり対策）。key はハッシュ化した値
CREATE TABLE auth_attempts (
  key          TEXT PRIMARY KEY,             -- 例: login-email:<hash> / login-ip:<hash>
  window_start INTEGER NOT NULL,             -- 数え始めた時刻（UNIX秒）
  count        INTEGER NOT NULL
);

-- データの版（seed を作るたびに変わる）。画面側はこの値を URL に付けて、古いキャッシュを使わないようにする
CREATE TABLE meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
