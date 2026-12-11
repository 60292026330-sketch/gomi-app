# 公開（デプロイ）の手順

ゴミ分別ガイド v2 を Cloudflare（Workers ＋ D1 ＋ Workers AI）に公開する手順です。
**無料プランのまま**使えます。支払い情報の登録は要りません。

- コマンドは PowerShell で、`C:\全情報コン\gomi-app` フォルダの中で実行します。

  ```powershell
  cd C:\全情報コン\gomi-app
  ```

- Cloudflare へのログインは、必ず本人が行ってください。

---

## はじめて公開するとき

### 1. Cloudflare にログインする

```powershell
npx wrangler login
```

1. ブラウザが開きます。学校の Cloudflare アカウントでログインします。
2. 「Allow（許可）」を押します。
3. PowerShell に `Successfully logged in` と出れば完了です。

### 2. セットアップを実行する

```powershell
npm run setup:cloudflare
```

次の6つを順番に自動で行います。途中で止まったら、原因を直して同じコマンドをもう一度実行します（済んだ手順は飛ばします）。

| 手順 | すること |
|---|---|
| 1 | ログインしているか確認 |
| 2 | データベース `gomi-db` を作り（場所：アジア太平洋）、`wrangler.jsonc` の `database_id` を書きかえる |
| 3 | 表を作る（`migrations/`）。`Ok to proceed?` と聞かれたら `y` |
| 4 | ゴミ・収集日・翻訳のデータを入れる（宮崎県26・東京都62の自治体、75品目、9言語） |
| 5 | 型チェック → テスト → ビルド → 公開 |
| 6 | ログイン用の秘密の鍵 `AUTH_SECRET` を乱数で作って登録する（値は画面にもファイルにも残りません） |

途中で聞かれることがあるもの：

- **workers.dev のサブドメイン**（はじめて Workers を使うアカウントのとき）
  - 公開URL `https://gomi-app.○○○.workers.dev` の「○○○」の部分です。
  - 個人名やメールアドレスは使わず、学校やチームの名前などにします。
- **アカウントの選択**（アカウントが複数あるとき）
  - 学校のアカウントを選びます。

最後に表示される公開URLを控えておきます。

### 3. 公開したアプリを確かめる

```powershell
npm run check:deploy -- https://gomi-app.○○○.workers.dev
```

外から次の項目を確かめ、すべて ✔ になれば OK です。

- 画面が開けるか
- セキュリティのヘッダー
- API
- データ（88自治体・75品目）
- ログイン機能
- AI の設定

**本物のAIも1回だけ試す**（無料枠を約8ニューロン使います）：

```powershell
npm run check:deploy -- https://gomi-app.○○○.workers.dev --ai
```

テスト画像は単純な図形なので、候補が合っていなくてもかまいません。「本物のAI判定 ✔」になれば、AI とのやりとりは正しく動いています。

### 4. スマホで確かめる

公開URLを iPhone（Safari）や Android（Chrome）で開いて、次を確かめます。

- [ ] 「カメラ」タブ →「カメラを起動」→ カメラの使用を許可 → 枠の中にゴミを入れて撮影 → 候補が出る
  - ペットボトル、乾電池、フライパンなど、いくつかの品目で試します。
- [ ] 候補の「捨て方をくわしく見る」で、延岡市・宮崎市のルールが出る
- [ ] 設定 → 言語を英語・やさしい日本語などに切りかえる
- [ ] アカウント登録 → ログアウト → ログイン
  - 登録のときに出る「復旧コード」も控えて確かめます。
- [ ] 「ホーム画面に追加」→ アプリとして開ける。機内モードでも開ける。

---

## 公開したあとに直すとき

| 直したもの | 実行するコマンド |
|---|---|
| プログラム（`src/` など） | `npm run deploy`（型チェック・テストが通ったときだけ公開します） |
| ゴミ・収集日・翻訳のデータ（`data/`） | `npm run db:seed:remote`（アプリは次に開いたときに新しいデータを読み込みます） |
| 表の形（`migrations/` に新しいファイルを足したとき） | `npm run db:migrate:remote` のあとに `npm run deploy` |

---

## 大事な注意

### `AUTH_SECRET` は一度登録したら変えない

`AUTH_SECRET` は、メールアドレスを照合するときの鍵にも使っています。変えると、登録した人が**全員ログインできなくなります**。

- `npx wrangler secret put AUTH_SECRET` を自分で実行しないでください。
- セットアップをやり直しても、登録済みなら変えません。

### 延岡市のデータは 2026年12月31日まで

- 2027年の収集カレンダーは、まだ公開されていません。
- 延岡市が公開したら、データを更新して `npm run db:seed:remote` を実行します。
  - 作り直す道具は `tools/nobeoka/` にあります。
- 宮崎市のデータは令和8年度（2027年3月31日）までです。

### 秘密のファイルを公開しない

`.dev.vars` には、手元の開発用の鍵とテスト用アカウントが入っています。

- `.gitignore` で除外してあります。
- GitHub に上げるときは、`git status` で `.dev.vars` が入っていないことを確かめます。

### 無料枠の目安

2026年12月時点の値です。変わることがあるので、公式の料金ページも確かめてください。

| サービス | 無料枠 | このアプリでの使い方 |
|---|---|---|
| Workers | 1日10万リクエスト、1回の処理の CPU 10ms | パスワードの計算回数を CPU 10ms に収まるようにしています |
| D1 | 読み取り 1日500万行、書き込み 1日10万行、容量 5GB | データの投入1回で約1万6千行を書き込みます（1日6回まで） |
| Workers AI | 1日1万ニューロン（日本時間 9:00 にリセット） | AI判定1回で約8ニューロン。1人1日30回・全体で1日800回までに制限しています |

公式の料金ページ：

- Workers：https://developers.cloudflare.com/workers/platform/pricing/
- D1：https://developers.cloudflare.com/d1/platform/pricing/
- Workers AI：https://developers.cloudflare.com/workers-ai/platform/pricing/

---

## うまくいかないとき

| 症状 | 原因と直し方 |
|---|---|
| `Not logged in` / `Authentication error` | `npx wrangler login` をやり直す |
| `npm run deploy` で「database_id がまだ仮の値です」 | まだセットアップしていません。`npm run setup:cloudflare` を実行 |
| 確認で「データが入っている」が ✖ | `npm run db:seed:remote` |
| 確認で「ログインが使える」が ✖ | `npm run setup:cloudflare` をもう一度（手順6だけ行われます） |
| アプリに「今はAIの判定を使えません」と出る | 無料枠の上限に達した可能性があります（日本時間 9:00 に戻ります）。Cloudflare の管理画面 → Workers & Pages → gomi-app → Logs で `ai_error` を探す |
| 確認で AI が「答えの形が想定と違います」 | ログの `ai_bad_answer` を見て、`src/worker/classify.ts` の `readAnswer` を直す |
| スマホでカメラが起動しない | `https://` で開いているか確かめる。ブラウザの設定でカメラを許可する（iPhone は 設定 → Safari → カメラ） |

---

## 手元での開発（参考）

```powershell
npm run dev
```

- 開くURL：http://localhost:5173
- `.dev.vars` の `AI_FAKE=1` が有効なあいだは、カメラのAI判定が作り物の答えになります（画面に「テスト用の結果です」と出ます）。
- 手元で本物のAIを試すとき：`npx wrangler login` のあと、`.dev.vars` の `AI_FAKE=1` の行を消して `npm run dev` をやり直します。
- 公開前のビルドを手元で確かめるとき：

  ```powershell
  npm run preview
  ```

  - 開くURL：http://localhost:4173
  - 確かめるとき：`npm run check:deploy -- http://localhost:4173`
