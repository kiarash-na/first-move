import { bindings, defineConfig, exports, triggers } from "cf/config"

import { target } from "./config/target.ts"
import * as site from "./server/index.ts" with { type: "cf-worker" }
import * as withMailbox from "./server/with-mailbox.ts" with { type: "cf-worker" }

const { mailbox } = target

/** A run holds ids and codes only, stays in the EU, and is forgotten soon. */
const workflow = (name: string) =>
  exports.workflow({
    name: `${target.worker}-${name}`,
    jurisdiction: "eu",
    defaultRetention: { successRetention: "1 day", errorRetention: "3 days" },
  })

/** What the Worker may use for the mail agent; nothing while the mailboxes are inactive. */
const mailBindings = mailbox
  ? {
      DB: bindings.d1({ name: target.worker, id: mailbox.database }),
      AI: bindings.ai(),
      AI_GATEWAY_ID: bindings.text(target.worker),
      ...Object.fromEntries(Object.entries(mailbox.settings).map(([name, value]) => [name, bindings.text(value)])),
      ...Object.fromEntries(mailbox.secrets.map((name) => [name, bindings.secret()])),
    }
  : {}

/**
 * The Worker and what it may use. Its address is attached by hand in Cloudflare, so there is none
 * here. Deploy with `cf deploy --prebuilt --no-provision`: the database already exists.
 */
export default defineConfig({
  worker: {
    name: target.worker,
    entrypoint: mailbox ? withMailbox : site,
    compatibilityDate: "2026-12-17",
    compatibilityFlags: ["nodejs_compat"],
    placement: { region: "aws:eu-central-1" },
    workersDev: false,
    previewUrls: false,
    // Our own lines hold codes and shortened ids; Cloudflare's line per request would hold the visitor's IP address.
    observability: { enabled: true, logs: { enabled: true, invocationLogs: false } },
    assets: { htmlHandling: "drop-trailing-slash", notFoundHandling: "none" },
    env: {
      SITE_URL: bindings.text(target.siteUrl),
      NOINDEX: bindings.text(String(target.noindex)),
      ...mailBindings,
    },
    exports: mailbox ? { InboundEmail: workflow("inbound-email"), HumanRelay: workflow("human-relay") } : {},
    triggers: mailbox?.cleanup ? [triggers.scheduled({ schedule: mailbox.cleanup })] : [],
  },
})
