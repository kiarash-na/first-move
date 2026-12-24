import { cloudflare } from "@cloudflare/vite-plugin"
import mdx from "@mdx-js/rollup"
import tailwindcss from "@tailwindcss/vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import react from "@vitejs/plugin-react"
import remarkGfm from "remark-gfm"
import { defineConfig, runnerImport } from "vite"

import { siteFiles } from "./config/site-files.ts"
import { target } from "./config/target.ts"

/** The oldest browsers the site supports: scripts and styles are written so that these understand them. */
const BROWSERS = ["chrome111", "edge111", "firefox111", "safari16.4"]

export default defineConfig(async () => {
  // `siteUrl()` and `MAILBOX_ON` read them, here and in every page the build renders.
  const env = { SITE_URL: target.siteUrl, MAILBOX: target.mailbox ? "on" : "" }
  Object.assign(process.env, env)
  const { module } = await runnerImport<typeof import("./config/site.ts")>("./config/site.ts", { resolve: { tsconfigPaths: true } })
  const { pages, files } = module.describeSite(target.noindex)

  return {
    resolve: { tsconfigPaths: true },
    build: { target: BROWSERS },
    define: Object.fromEntries(Object.entries(env).map(([name, value]) => [`process.env.${name}`, JSON.stringify(value)])),
    plugins: [
      tailwindcss(),
      { enforce: "pre" as const, ...mdx({ remarkPlugins: [remarkGfm] }) },
      cloudflare({ viteEnvironment: { name: "ssr" }, remoteBindings: false }),
      tanstackStart({
        srcDirectory: ".",
        router: {
          entry: "router.tsx",
          routesDirectory: "routes",
          generatedRouteTree: "routeTree.gen.ts",
          // A page's code and copy load with the page, not with the first one.
          codeSplittingOptions: { defaultBehavior: [["loader", "component"], ["notFoundComponent"]] },
        },
        server: { entry: target.mailbox ? "server/with-mailbox.ts" : "server/index.ts" },
        pages: pages.map((path) => ({ path })),
        prerender: { enabled: true, autoSubfolderIndex: false, crawlLinks: false, autoStaticPathsDiscovery: false },
      }),
      react(),
      siteFiles(files),
    ],
  }
})
