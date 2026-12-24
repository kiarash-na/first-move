---
id: GO-LIVE
title: Moving www.firstmove.energy to Cloudflare, and back
source: null
flags: []
---

# Going live on Cloudflare

What happens on the day, step by step, and how to go back. **Account** = done in Cloudflare, Resend or Vercel by whoever holds the keys. **Code** = a commit on `main`. No key belongs in this repo, in a chat or on a command line.

The pages and the mailbox go live together, in one switch: Resend writes to `www.firstmove.energy`, so mail follows the address. Without its secrets the mail agent answers 404 and changes nothing else.

## How it is built

| Part | Where |
|---|---|
| Pages, both languages | Finished files, made by `pnpm build`; the Worker answers only `/`, addresses without a language, `/api/mail/*` and missing pages |
| Settings that are not secret | `config/target.ts`: one block for the beta, one for the public site. A setting typed into Cloudflare by hand is gone after the next deploy, a secret stays |
| Mail records | D1 database, EU |
| Mail runs | Two Cloudflare Workflows, EU, forgotten after 1 day (3 days after an error) |
| Models | The Worker's AI binding, through the AI Gateway named like the Worker. No text of a mail in its logs; Cloudflare keeps an entry per request with model, time, tokens and costs, always, for traffic billed through it |

Cloudflare builds `main` for the Worker `first-move` and `claude/cloudflare-beta` for `first-move-beta`: build command `pnpm run build`, deploy command `pnpm cf deploy --prebuilt --no-provision`. The branch decides the target (`WORKERS_CI_BRANCH`), so the beta's Worker must never build `main`.

## Before the day

1. **Account:** accept Cloudflare's data processing agreement. Workers Paid plan (the mail agent needs more than the 10 ms of computing time of the free plan).
2. **Account:** write down the current DNS records of `firstmove.energy` and `www`, with their values. They are the way back.
3. **Account:** note where Resend's webhook points. It must be `https://www.firstmove.energy/api/mail/inbound`; the address without `www` is a redirect, and webhooks follow none.
4. **Account:** load a small credit for the AI Gateway (Unified Billing) and set a spending limit there. Zero data retention holds only for traffic billed this way, not with an own key of the model provider. The agent's own limit is 2 USD a day. Check that the setting `zdr` is on for the gateway `first-move`: only this setting asks for it, for our models Cloudflare does not read a request's own header.
5. **Account:** ask the real models once, on the beta: `EMAIL_AGENT_MODELS` to `"real"` in the block `BETA`, one invented mail in `/outbox`, then back to `"fake"`.
6. **Owner:** read the drafted texts, today's next to the new ones: `docs/90_work/drafts/2026-12-24_cloudflare-texts.md`. Two gaps marked `OWNER:` are open, in both languages. The answers go into the `.json` file next to it on the day; the `.md` is made from it.
7. **Owner decides** about the old mail records. Without them the new mailbox starts empty: everybody confirms once more, open conversations start again, warnings and blocks are forgotten, and confirm links sent before the switch say "This link is not valid"; those people have to write to agent@ once more. With them, they have to be moved before the switch, and the three keys below must be the old ones.
8. Every page and every animation is checked on the beta, on a desktop and a phone, in both languages.

## The day

Nothing changes for visitors until step 6.

1. **Code:** on the branch, in one commit. First put the owner's answers into the four `OWNER:` places of the `.json` file, then:
   ```bash
   node scripts/apply-text-draft.mjs docs/90_work/drafts/2026-12-24_cloudflare-texts.json
   pnpm gen:knowledge
   ```
   In `config/target.ts`, block `LIVE`, set `EMAIL_AGENT_ENABLED` and `EMAIL_HUMAN_RELAY_ENABLED` to `"true"`, and the same in `config/target.test.ts`, which expects them off. Remove `scripts/apply-text-draft.test.ts`: it checks a draft that is now live. Then:
   ```bash
   pnpm lint && pnpm typecheck && pnpm test && pnpm build
   ```
   The texts belong to the same step as the address: from the switch on, Cloudflare is the host.
2. **Code:** merge the branch into `main` as one commit. `vercel.json` keeps Vercel from building it, so the live site stays as it is. Cloudflare builds and publishes the Worker `first-move`, which has no address yet.
3. **Account:** set these secrets on `first-move`. The three keys at the end are new: 32 random bytes each, in base64.
   `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `RESEND_AGENT_INBOX_ID`, `EMAIL_AGENT_ADMIN_ADDRESS`, `EMAIL_AGENT_HASH_SECRET`, `EMAIL_AGENT_STATE_KEY`, `EMAIL_CONFIRM_SECRET`
4. **Account:** attach a closed test address to `first-move`, open five pages in both languages, then detach it.
5. **Account:** in the zone, switch on "Always Use HTTPS" and add one redirect rule: host equals `firstmove.energy` → `https://www.firstmove.energy` plus the path and query, status 308. Vercel does this today.
6. **Account, the switch:** remove the DNS record of `www` and attach `www.firstmove.energy` to `first-move` as a custom domain. Point `firstmove.energy` at the proxy so the rule can answer.
7. **Check the pages, in a browser that used the site before:**
   - an existing project is still there (projects belong to the address `https://www.firstmove.energy`, which does not change);
   - `/`, `/de`, `/en`, a docs page, the dashboard, a missing page (404 in the right language);
   - every animation on the home page, desktop and phone;
   - `https://www.firstmove.energy/robots.txt` allows search engines, and no page sends `X-Robots-Tag`;
   - `https://firstmove.energy/en/docs` answers 308 to `www`.
8. **Check the mailbox.** Copy `.env.example` to `.env.local`, fill it in, and run the check; it only reads:
   ```bash
   node --env-file=.env.local scripts/mail-agent-doctor.mjs
   ```
   `endpoint` must say "answers; unsigned POST refused". Then write to agent@ from a private address: confirm link, answer, "stop". Write to human@ and see it arrive; then once more with about 10 MB of attachments and a dash (–) in the subject, the largest mail that is passed on. It needs up to 100 of the 128 MB a Worker has, and the beta cannot show it.
9. **Account:** look at the Worker's logs. They hold codes and shortened ids, never an address or a text.

Mail that arrives in the minutes of the switch is not lost: Resend keeps it and tries its webhook again.

## Going back

**Pages, a few minutes:**

1. **Account:** detach `www.firstmove.energy` from `first-move`, switch the redirect rule off, and put the old DNS records back.
2. Vercel serves its last build again, with the old texts. Nothing has to be built. People's projects stay where they are, in their browsers.

**Mailbox:** the webhook's address is the same, so mail goes back to Vercel together with the pages. To stop only the agent, set both switches to `"false"` in `config/target.ts` and push `main`; Resend keeps what arrives for 30 days. What was confirmed on Cloudflare in between is not known to the old mailbox: those people confirm again.

**A bad deploy on Cloudflare only:** in the Worker's deployments, roll back to the version before.

For this to work, leave the Vercel project, its settings and the Upstash database untouched for at least two weeks.

After every deploy and every rollback, pages that are open still name the files of the other version. Such a page reloads itself once (`lib/navigation/reload-guard.ts`), but never while it holds a key for the assistant; a link in an old tab opens the new version.

## Two weeks later

1. **Owner decides:** delete the Upstash database (it holds the old mail records, which the privacy text no longer names) and the Vercel project.
2. **Code:** remove `vercel.json`.
