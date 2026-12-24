import { bindings, defineConfig } from "cf/config"

import { target } from "./config/target.ts"
import * as entrypoint from "./server/index.ts" with { type: "cf-worker" }

/**
 * The Worker and what it may use. Its address is attached by hand in Cloudflare, so there is none
 * here. Deploy with `cf deploy --prebuilt --no-provision`: everything it uses already exists.
 */
export default defineConfig({
  worker: {
    name: target.worker,
    entrypoint,
    compatibilityDate: "2026-12-17",
    compatibilityFlags: ["nodejs_compat"],
    placement: { region: "aws:eu-central-1" },
    workersDev: false,
    previewUrls: false,
    assets: { htmlHandling: "drop-trailing-slash", notFoundHandling: "none" },
    env: {
      SITE_URL: bindings.text(target.siteUrl),
      NOINDEX: bindings.text(String(target.noindex)),
    },
  },
})
