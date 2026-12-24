import { fileURLToPath } from "node:url"
import mdx from "@mdx-js/rollup"
import react from "@vitejs/plugin-react"
import remarkGfm from "remark-gfm"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [{ enforce: "pre", ...mdx({ remarkPlugins: [remarkGfm] }) }, react()],
  resolve: {
    tsconfigPaths: true,
    alias: {
      // `server-only` throws in a browser build; tests import server modules directly.
      "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/*.test.{ts,tsx}"],
    // e2e/ is Playwright; .claude/ holds parallel worktrees (D-35) that must never run here.
    exclude: ["node_modules/**", ".cloudflare/**", "e2e/**", ".claude/**"],
    css: false,
  },
})
