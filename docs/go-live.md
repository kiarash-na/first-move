---
id: GO-LIVE
title: How www.firstmove.energy runs on Cloudflare, the way back, and the mailbox on hold
source: null
flags: []
---

# First Move on Cloudflare

`https://www.firstmove.energy` runs on Cloudflare since 2026-12-24, 21:21 UTC. This page says how it is built and published, how to go back, what is on hold and how to switch it on. **Account** = done in Cloudflare, Resend or Vercel by whoever holds the keys. **Code** = a pull request into `main`; the branch takes no direct push. No key belongs in this repo, in a chat or on a command line.

## How it is built

| Part | Where |
|---|---|
| Pages, both languages | Finished files, made by `pnpm build`; the Worker answers only `/`, addresses without a language and missing pages |
| Settings | `config/target.ts`: one block for the beta, one for the public site. They differ in the Worker's name, the address and `noindex`; the login in front of the beta is set in the account. A setting typed into Cloudflare by hand is gone after the next deploy |

Cloudflare builds `main` for the Worker `first-move` and `claude/cloudflare-beta` for `first-move-beta`: build command `pnpm run build`, deploy command `pnpm cf deploy --prebuilt --no-provision`. The branch decides the target (`WORKERS_CI_BRANCH`), so the beta's Worker must never build `main`.

## Settings of the zone that must stay

- **Off,** because they change pages or set cookies, and the Cookie Policy names one cookie: "Email Address Obfuscation" (on by default; it rewrites addresses in a page and adds a script), "Bot Fight Mode" (cookie `__cf_bm`), "Rocket Loader" and the automatic setup of Web Analytics (scripts).
- **On:** "Always Use HTTPS", and the permanent redirect from `firstmove.energy` to `https://www.firstmove.energy` with path and query. Projects are saved in people's browsers under the address with `www`, so that one must never change.

**Check after a change there:** `/`, `/de`, `/en`, a docs page, the dashboard and a missing page; `robots.txt` allows search engines and no page sends `X-Robots-Tag`; `https://firstmove.energy/en/docs` leads to `www`; `/api/mail/inbound` answers 404; the address on `/en/imprint` reads `email@kiara.sh` in the page's source; the browser holds only the cookie `NEXT_LOCALE`.

## Going back

**A bad deploy:** in the Worker's deployments, roll back to the version before, then fix `main`.

After every deploy and every rollback, pages that are open still name the files of the other version. Such a page reloads itself once (`lib/navigation/reload-guard.ts`), but never while it holds a key for the assistant; a link in an old tab opens the new version.

**The old site on Vercel** can come back only while its project exists: put the DNS records of `firstmove.energy` and `www` from before the switch back, and Vercel serves its last build, with the old texts.

## Before the Vercel project is deleted

The owner decides on this. In this order:

1. **Account:** `curl -sI https://firstmove.energy` must not say `server: Vercel` any more. Until then the address without `www` depends on that project.
2. **Account:** the project holds the keys of the old mailbox. The records in Upstash are sealed with `EMAIL_AGENT_STATE_KEY` and `EMAIL_AGENT_HASH_SECRET`; without these two, nobody can read them or match them to an address again. Whoever wants to keep the records usable saves both first, in a password manager.
3. **Code:** `vercel.json` stays as long as the project exists: it keeps Vercel from building this repo. It goes right after the project.

## On hold: the mailboxes

agent@ and human@ are inactive. The Worker has no database, no model, no workflow, no schedule and no secret, `/api/mail/*` answers 404, and both addresses carry the tag "Currently inactive".

**Nothing of the mail part is to be deleted** (owner, 2026-12-24): it is on hold. That covers

- in this repo: `lib/mail-agent/`, `workflows/`, `emails/`, `server/with-mailbox.ts` and what it uses, `/outbox`, `scripts/mail-agent-doctor.mjs`, and all their tests;
- at Cloudflare: the two D1 databases named in `config/target.ts` and the AI gateways;
- Resend: the domain, the two addresses and the webhook. Mail sent there anyway stays for up to 30 days;
- Upstash: the database with the records of the old mailbox. The site no longer reaches it. **On the free plan Upstash deletes a database after about 30 days without requests,** after two warning mails, and keeps a backup that can be restored in its console ([source](https://upstash.com/docs/redis/help/faq)). Keeping it longer takes a request now and then, a paid plan or an own export.

## Switching the mailbox on

All code and its tests are in the repo: `pnpm test` covers it, `MAILBOX=on pnpm test:e2e` runs it in the Worker's runtime with invented mail.

1. **Account:** Workers Paid plan (the agent needs more than the 10 ms of computing time of the free plan), and the D1 database named in `config/target.ts`, location EU.
2. **Account:** credit for the AI Gateway (Unified Billing) with a spending limit, and the setting `zdr` on for the gateway `first-move`. Only this setting asks our models for zero data retention, and only for traffic billed this way.
3. **Account:** the secrets on the Worker, the last three new, 32 random bytes each in base64: `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `RESEND_AGENT_INBOX_ID`, `EMAIL_AGENT_ADMIN_ADDRESS`, `EMAIL_AGENT_HASH_SECRET`, `EMAIL_AGENT_STATE_KEY`, `EMAIL_CONFIRM_SECRET`.
4. **Code, the switch:** in `config/target.ts`, `MAILBOX_ON` to `true`, and in the block `LIVE_MAILBOX` both `…_ENABLED` settings to `"true"`. The tags disappear by themselves.
5. **Code, the texts, in the same commit:** Imprint, Privacy Policy, Terms, the page on AI and `content/docs/*/email-agent.mdx` say that the mailboxes are not in use. The wording for a running mailbox is in the history of this repo: `git show 0fdb920:dictionaries/en/privacy.json`, version 1.4; its host is Cloudflare now, for the runs, the records and the gateway. New records go to D1, not to Upstash. New: the forwarding of human@, backups of the database (up to 30 days) and storage in the EU, with processing outside it. Then `pnpm gen:knowledge`.
6. **Account:** the webhook in Resend for `inbox.email.received` points at `https://www.firstmove.energy/api/mail/inbound`. The address without `www` is a redirect, and webhooks follow none.
7. **Know:** the new mailbox starts empty. The old records in Upstash are not moved, so everybody confirms once more, and old blocks do not apply.
8. **Check:** copy `.env.example` to `.env.local`, fill it in and run `node --env-file=.env.local scripts/mail-agent-doctor.mjs`; it only reads. Then write to agent@ from a private address: confirm link, answer, "stop". Write to human@, once more with about 10 MB of attachments: that needs up to 100 of the 128 MB a Worker has.

On the beta the same switch brings back `/outbox`, where invented mail goes in and nothing is sent.
