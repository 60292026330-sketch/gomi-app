# 延岡市の収集日データを作る道具

延岡市が公開している「ごみ収集カレンダー」（地区ごとの PDF、23 種類）から、
アプリの `data/municipalities/45203-nobeoka.mjs` を作るためのスクリプトです。
アプリ本体とは別に使います（アプリの実行やビルドには関係しません）。

- 収集カレンダーのページ: https://www.city.nobeoka.miyazaki.jp/soshiki/25/22498.html
- 今入っているデータ: **令和8年（2026年1月1日〜12月31日）**
- 令和9年のカレンダーが公開されたら、下の手順で作り直します。

## 準備

```powershell
cd tools/nobeoka
npm install
```

PDF は市のページから 23 個すべてダウンロードし、1 つのフォルダー（例: `pdfs/`）に入れます。
（PDF はリポジトリには入れません）

## 手順

| 順番 | コマンド | すること |
|---|---|---|
| 1 | `node extract.mjs pdfs/*.pdf > all.json` | PDF の文字の位置から、日ごとの収集の種類を読み取る（曜日の見出し行を手がかりに 12 か月分） |
| 2 | `node colors.mjs all.json pdfs/*.pdf` | マスの背景色でも種類を判定し、文字と食い違う日を一覧にする（食い違いは画像で目視確認） |
| 3 | `node render.mjs <pdf> out.png x0 y0 x1 y1` | 気になる部分を画像に切り出して確認する |
| 4 | `node analyze.mjs all.json` | 「毎週◯曜」「第1・3◯曜」などの決まりを推定し、例外の日を一覧にする |
| 5 | `node gen.mjs all.json --json > districts.json` | 地区ごとの決まり＋例外（年末年始・祝日など）を作る |
| 6 | `node towns.mjs nobeoka-zip.json all.json > towns.txt` | 町名と読み（日本郵便の郵便番号データ）を地区に結びつける |
| 7 | `node compose.mjs districts.json towns.txt ../../data/municipalities/45203-nobeoka.mjs` | アプリのデータファイルを書き出す |
| 8 | `node fixture.mjs ../../tests/fixtures/nobeoka-2026-calendar.json` | テスト用に「PDF から読んだ 1 年分の答え」を保存する |

最後にアプリのフォルダーで確認します。

```powershell
npx vitest run
npm run seed:build
```

`tests/seed.test.ts` が、作ったデータから計算した 1 年分の収集日と、PDF から直接読んだ答え（fixture）を
全地区・全日で比べます。1 日でも違えばテストが失敗します。

## 年が変わるときに直すところ

- `gen.mjs` の `MAP`：PDF のファイル名 → 地区 の対応（ダウンロードし直すとファイル名が変わる）
- `gen.mjs` の `FIX`：文字が小さい・色だけのマスなど、自動で読めなかった日の手直し（目視で確認したもの）
- `extract.mjs` / `analyze.mjs` / `gen.mjs` / `colors.mjs` の `YEAR`
- `compose.mjs` の `validFrom` / `validTo`、地区の説明（市が地区割りを変えた場合）
- `tests/seed.test.ts` の延岡市のテスト（年・fixture のファイル名）

※ 地区の名前（`old-1` など）は変えないでください。利用者が選んだ地区の保存に使っています。
