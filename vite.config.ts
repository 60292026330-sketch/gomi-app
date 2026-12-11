import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    cloudflare({
      // Workers AI（カメラ判定）は Cloudflare 上でしか動かない。
      // 手元で AI も試すときだけ `wrangler login` のあと CF_REMOTE=1 を付けて起動する。
      // それ以外（データベースなど）は手元のパソコンの中だけで動く。
      remoteBindings: process.env.CF_REMOTE === "1",
    }),
    tailwindcss(),
  ],
  build: {
    // 古いスマホのブラウザでも動くようにする
    target: "es2022",
  },
});
