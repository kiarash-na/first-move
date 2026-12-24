---
id: GO-LIVE
title: Moving www.firstmove.energy to Cloudflare, back, and the mailbox later
source: null
flags: []
---

# Going live on Cloudflare

What happens on the day, how to go back, and what it takes to switch the mailbox on later. **Account** = done in Cloudflare, Resend or Vercel by whoever holds the keys. **Code** = a commit on `main`. No key belongs in this repo, in a chat or on a command line.

The pages go live alone. Both mailboxes, agent@ and human@, are inactive: the Worker has no database, no model, no workflow, no schedule and no secret, `/api/mail/*` answers 404, and both addresses carry the tag "Currently inactive".

## How it is built

| Part | Where |
|---|---|
| Pages, both languages | Finished files, made by `pnpm build`; the Worker answers only `/`, addresses without a language and missing pages |
| Settings | `config/target.ts`: one block for the beta, one for the public site. They differ in the Worker's name, the address and `noindex`; the login in front of the beta is set in the account. A setting typed into Cloudflare by hand is gone after the next deploy |

Cloudflare builds `main` for the Worker `first-move` and `claude/cloudflare-beta` for `first-move-beta`: build command `pnpm run build`, deploy command `pnpm cf deploy --prebuilt --no-provision`. The branch decides the target (`WORKERS_CI_BRANCH`), so the beta's Worker must never build `main`.

## Before the day

1. **Account:** accept Cloudflare's data processing agreement.
2. **Account:** write down the current DNS records of `firstmove.energy` and `www`, with their values. They are the way back.
3. **Account:** in the zone, switch off what changes pages or sets cookies. The Cookie Policy names one cookie, and the pages expect their own HTML:
   - "Email Address Obfuscation" (on by default): it rewrites every address in a page and adds a script;
   - "Bot Fight Mode": it sets the cookie `__cf_bm`;
   - "Rocket Loader" and the automatic setup of Web Analytics: both add scripts.
4. Every page and every animation is checked on the beta, on a desktop and a phone, in both languages.

## The day

Nothing changes for visitors until step 4.

1. **Code:** merge the branch into `main` as one commit. `vercel.json` keeps Vercel from building it, so the live site stays as it is. Cloudflare builds and publishes the Worker `first-move`, which has no address yet.
2. **Account:** attach a closed test address to `first-move`, open five pages in both languages, then detach it.
3. **Account:** in the zone, switch on "Always Use HTTPS" and add one redirect rule: host equals `firstmove.energy` → `https://www.firstmove.energy` plus the path and query, status 308. Vercel does this today.
4. **Account, the switch:** remove the DNS record of `www` and attach `www.firstmove.energy` to `first-move` as a custom domain. Point `firstmove.energy` at the proxy so the rule can answer.
5. **Check, in a browser that used the site before:**
   - an existing project is still there (projects belong to the address `https://www.firstmove.energy`, which does not change);
   - `/`, `/de`, `/en`, a docs page, the dashboard, a missing page (404 in the right language);
   - every animation on the home page, desktop and phone;
   - `https://www.firstmove.energy/robots.txt` allows search engines, and no page sends `X-Robots-Tag`;
   - `https://firstmove.energy/en/docs` answers 308 to `www`;
   - `https://www.firstmove.energy/api/mail/inbound` answers 404;
   - the address on `/en/imprint` reads `email@kiara.sh` in the page's source, and the browser holds only the cookie `NEXT_LOCALE`.
6. **Account:** pause the webhook in Resend. It would only get 404. Mail to the two mailboxes stays in Resend for 30 days.

## Going back

**Pages, a few minutes, while the Vercel project exists:**

1. **Account:** detach `www.firstmove.energy` from `first-move`, switch the redirect rule off, and put the old DNS records back.
2. Vercel serves its last build again, with the old texts. Nothing has to be built. People's projects stay where they are, in their browsers.

**A bad deploy on Cloudflare only:** in the Worker's deployments, roll back to the version before. Once Vercel is gone, this is the way back.

After every deploy and every rollback, pages that are open still name the files of the other version. Such a page reloads itself once (`lib/navigation/reload-guard.ts`), but never while it holds a key for the assistant; a link in an old tab opens the new version.

## After the switch

1. **Owner decides, Account:** delete the Vercel project and the Upstash database. The database holds the records of the old mailbox, and the Privacy Policy says that we keep none.
2. **Code:** remove `vercel.json` and what else names Vercel as the host.

## Switching the mailbox on later

All code and its tests are in the repo: `pnpm test` covers it, `MAILBOX=on pnpm test:e2e` runs it in the Worker's runtime with invented mail.

1. **Account:** Workers Paid plan (the agent needs more than the 10 ms of computing time of the free plan), and the D1 database named in `config/target.ts`, location EU.
2. **Account:** credit for the AI Gateway (Unified Billing) with a spending limit, and the setting `zdr` on for the gateway `first-move`. Only this setting asks our models for zero data retention, and only for traffic billed this way.
3. **Account:** the secrets on the Worker, the last three new, 32 random bytes each in base64: `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `RESEND_AGENT_INBOX_ID`, `EMAIL_AGENT_ADMIN_ADDRESS`, `EMAIL_AGENT_HASH_SECRET`, `EMAIL_AGENT_STATE_KEY`, `EMAIL_CONFIRM_SECRET`.
4. **Code, the switch:** in `config/target.ts`, `MAILBOX_ON` to `true`, and in the block `LIVE_MAILBOX` both `…_ENABLED` settings to `"true"`. The tags disappear by themselves.
5. **Code, the texts, in the same commit:** Imprint, Privacy Policy, Terms, the page on AI and `content/docs/*/email-agent.mdx` say that the mailboxes are not in use. The wording for a running mailbox is in the history of this repo: `git show 0fdb920:dictionaries/en/privacy.json`, version 1.4; its host is Cloudflare now, for the runs, the records and the gateway, and it needs no Upstash. New: the forwarding of human@, backups of the database (up to 30 days) and storage in the EU, with processing outside it. Then `pnpm gen:knowledge`.
6. **Account:** the webhook in Resend for `inbox.email.received` points at `https://www.firstmove.energy/api/mail/inbound`. The address without `www` is a redirect, and webhooks follow none.
7. **Check:** copy `.env.example` to `.env.local`, fill it in and run `node --env-file=.env.local scripts/mail-agent-doctor.mjs`; it only reads. Then write to agent@ from a private address: confirm link, answer, "stop". Write to human@, once more with about 10 MB of attachments: that needs up to 100 of the 128 MB a Worker has.

On the beta the same switch brings back `/outbox`, where invented mail goes in and nothing is sent.
