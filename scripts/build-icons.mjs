// ── アプリのアイコン（PNG）を作る ─────────────────────────────────────────────
// 旧バージョンは manifest で icon-192.png / icon-512.png を指定していたのに、
// ファイルが存在しなかった（ホーム画面に追加したときにアイコンが出ない）。
// public/icons/icon.svg と同じ図形を、追加のライブラリなしで PNG に描き出す。
// 使い方: node scripts/build-icons.mjs

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");

const BRAND = [0x2d, 0x7d, 0xd2];
const WHITE = [255, 255, 255];

// icon.svg と同じ図形（192×192 の座標）
const SHAPES = [
  { x: 52, y: 80, w: 88, h: 76, r: 10, color: WHITE, alpha: 0.95 }, // ゴミ箱本体
  { x: 44, y: 62, w: 104, h: 20, r: 8, color: WHITE, alpha: 1 }, // フタ
  { x: 80, y: 48, w: 32, h: 16, r: 6, color: WHITE, alpha: 1 }, // 取っ手
  { x: 76, y: 96, w: 8, h: 44, r: 4, color: BRAND, alpha: 0.5 }, // 線
  { x: 92, y: 96, w: 8, h: 44, r: 4, color: BRAND, alpha: 0.5 },
  { x: 108, y: 96, w: 8, h: 44, r: 4, color: BRAND, alpha: 0.5 },
];

function inRoundRect(px, py, { x, y, w, h, r }) {
  if (px < x || py < y || px > x + w || py > y + h) return false;
  const cx = Math.min(Math.max(px, x + r), x + w - r);
  const cy = Math.min(Math.max(py, y + r), y + h - r);
  return (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
}

/**
 * @param size 出力の大きさ
 * @param opts.rounded 背景の角を丸めるか（false なら四角く塗りつぶす）
 * @param opts.scale 図形の縮小率（maskable アイコンは安全領域に収めるため小さくする）
 */
function render(size, { rounded, scale }) {
  const SS = 4; // 1ピクセルを 4×4 に分けてなめらかにする
  const px = new Uint8Array(size * size * 4);
  const k = 192 / size;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sj = 0; sj < SS; sj++) {
        for (let si = 0; si < SS; si++) {
          const X = (i + (si + 0.5) / SS) * k;
          const Y = (j + (sj + 0.5) / SS) * k;
          const inBg = rounded ? inRoundRect(X, Y, { x: 0, y: 0, w: 192, h: 192, r: 40 }) : true;
          if (!inBg) continue;
          let col = [...BRAND];
          // 中心から縮小した座標で図形を判定する
          const sx = 96 + (X - 96) / scale;
          const sy = 96 + (Y - 96) / scale;
          for (const s of SHAPES) {
            if (inRoundRect(sx, sy, s)) col = col.map((c, n) => c * (1 - s.alpha) + s.color[n] * s.alpha);
          }
          r += col[0]; g += col[1]; b += col[2]; a += 1;
        }
      }
      const n = SS * SS;
      const o = (j * size + i) * 4;
      if (a > 0) {
        px[o] = Math.round(r / a);
        px[o + 1] = Math.round(g / a);
        px[o + 2] = Math.round(b / a);
      }
      px[o + 3] = Math.round((a / n) * 255);
    }
  }
  return px;
}

// ── PNG 形式に書き出す ──
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // 8bit
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // フィルターなし
    Buffer.from(rgba.buffer, y * size * 4, size * 4).copy(raw, y * (size * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const outputs = [
  { file: "icon-192.png", size: 192, rounded: true, scale: 1 },
  { file: "icon-512.png", size: 512, rounded: true, scale: 1 },
  // maskable：端末ごとに円や角丸に切り抜かれるので、背景は四角く、図形は中央の安全領域に収める
  { file: "icon-maskable-512.png", size: 512, rounded: false, scale: 0.78 },
  // iPhone のホーム画面用（角は端末が丸める）
  { file: "apple-touch-icon.png", size: 180, rounded: false, scale: 0.9 },
];

mkdirSync(OUT, { recursive: true });
for (const o of outputs) {
  const png = encodePng(o.size, render(o.size, o));
  writeFileSync(join(OUT, o.file), png);
  console.log(`${o.file.padEnd(24)} ${o.size}×${o.size}  ${png.length} bytes`);
}
