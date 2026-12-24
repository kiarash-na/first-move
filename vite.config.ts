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
  // `siteUrl()` reads it, here and in every page the build renders.
  process.env.SITE_URL = target.siteUrl
  const { module } = await runnerImport<typeof import("./config/site.ts")>("./config/site.ts", { resolve: { tsconfigPaths: true } })
  const { pages, files } = module.describeSite(target.noindex)

  return {
    resolve: { tsconfigPaths: true },
    build: { target: BROWSERS },
    define: { "process.env.SITE_URL": JSON.stringify(target.siteUrl) },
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
        server: { entry: "server/index.ts" },
        pages: pages.map((path) => ({ path })),
        prerender: { enabled: true, autoSubfolderIndex: false, crawlLinks: false, autoStaticPathsDiscovery: false },
      }),
      react(),
      siteFiles(files),
    ],
  }
})
