import { defineConfig } from "vitest/config";

// テストは Cloudflare プラグインを使わず、純粋な計算ロジックだけを検証する
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
  },
});
