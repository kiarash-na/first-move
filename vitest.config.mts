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
      // Both modules exist only inside a Worker.
      "cloudflare:workers": fileURLToPath(new URL("./workflows/test-utils/cloudflare-workers.ts", import.meta.url)),
      "cloudflare:workflows": fileURLToPath(new URL("./workflows/test-utils/cloudflare-workflows.ts", import.meta.url)),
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
