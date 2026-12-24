---
id: NOTE-2026-12-24-cloudflare
date: 2026-12-24
author: Claude (cloud session, move to Cloudflare)
relates_to: [PLAN-DASH-00, PLAN-AGENT-00, D-48, D-57, D-67, D-72]
---

# From Next.js on Vercel to TanStack Start on Cloudflare

The owner, 2026-12-24: move First Move fully; the animations of the home page stay. Same pages, texts, design and mail agent, as few parts as possible, stored data in the EU. The branch is `claude/cloudflare-beta`; every push is published on the closed beta. The public site stays on Vercel until the switch: [go-live.md](../../go-live.md).

## What was built

| Part | Before | Now |
|---|---|---|
| Pages | Next.js 16, App Router | TanStack Start on Vite. 64 pages built in advance and served as files; `routes/` holds the routes, `app/[lang]/` still holds what they show |
| Server | Vercel Functions, `proxy.ts` | One Worker (`server/`): language redirect, `/api/mail/*`, missing pages |
| Headers | `next.config.ts` | `lib/http/`, one source for the files and the Worker |
| Settings | Vercel's settings page | `config/target.ts` (beta and public site); only secrets live in Cloudflare |
| Mail records | Upstash Redis | D1, EU. Same contract tests, same key names, same sealing |
| Mail runs | Vercel Workflow | Two Cloudflare Workflows, EU. Only ids, codes and numbers pass between steps |
| Models of the mail agent | Vercel AI Gateway | The Worker's AI binding through Cloudflare's AI Gateway: no text of a mail in its logs, no cache, zero data retention set on the gateway, one allowed provider per model |

The landing, scroll story, 3D scene and presentation were taken over as they were; only their imports changed.

New on the beta only: `/outbox` shows every mail the agent would have sent and lets an invented one in. It checks the Access login itself, and exists only with `EMAIL_AGENT_SANDBOX`. The models there are fakes unless `EMAIL_AGENT_MODELS` says `real`.

## Decisions

- `/api/mail/*` answers 404 while the agent's settings are incomplete, so the pages can go live alone.
- The site's own logs stay on, Cloudflare's line per request is off: it would keep visitors' IP addresses. Our lines hold codes and shortened ids.
- Workflow records are forgotten after 1 day, after an error 3 days.
- `scripts/email-agent-on.mjs` is gone: the switches are two lines in `config/target.ts`.
- The Privacy Policy used the host's name for the AI Plan Score's gateway too. It has its own placeholder now (`gateway.name`), so that text stays with Vercel when the host changes. Today's pages read the same.
- `ai` and `@ai-sdk/openai-compatible` stay. They are open-source packages written by Vercel, run in the visitor's browser for the assistant and the AI Plan Score, and contact Vercel only with the visitor's own key. The mail agent's guard uses `ai` as well.

- After an update, a page can name files that are gone: in tabs opened before it, and for some seconds everywhere ([version skew](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/)). A small script in every page's head reloads it once when a script or style does not load, and not again for five minutes. It asks first whether the site answers, so a dropped connection closes nobody's page. An open page that only loads another one ahead stays as it is; a click on that link opens the new version.

## Texts for the switch

`docs/90_work/drafts/2026-12-24_cloudflare-texts.json` holds the drafted changes to the Privacy Policy (1.5), the Cookie Policy (1.5: the storage entry of the reload), the page on AI (1.4: the host of the mailbox's gateway), the email agent's doc page and one sentence in its mails, in both languages; the `.md` next to it shows them side by side. `scripts/apply-text-draft.mjs` puts them live; it refuses while the two gaps for the owner's own mailbox provider are open. A test keeps the draft fitting today's texts. New in the draft: Cloudflare as host and processor, no Upstash, the forwarding of human@, storage in the EU (and only storage), backups up to 30 days, technical logs up to 7 days.

## What differs from today's site

- `/en/` (with a slash) redirects with 307 instead of 308. `/en/docs/index` redirects to `/en/docs`.
- `/en/opengraph-image` is an error 500 on the live site today; the picture works here.

## Known limits

- A Worker has 128 MB of memory, so mail attachments have caps of their own (`EMAIL_LIMITS`): 10 MB of unpacked XML per Word or Excel file (pictures don't count), 100,000 tags left in a Word file once its formatting is cut (some 16,000 paragraphs; charts and other parts without text are left out), and 500,000 cells per workbook, where every row counts as at least two. What is above gets the sentence "the file is too large when unpacked". Measured in Node with a heap of 96 MB, which gave the same results for Word as the beta; `scripts/gen-limit-files.mjs` writes files for a test there.
- Before the parser sees a Word file, `slim-docx.ts` takes the formatting out of its XML. Word writes a formatted run for every few words, and mammoth ran out of memory at 3 MB of that; now 9.5 MB fit. The text is the same, compared case by case.
- An Excel file with a part above 512 KB was reported as damaged: the library unpacks those in a `Worker`, which a Worker of Cloudflare cannot start. We unpack the parts ourselves and hand them over uncompressed (`stored-zip.ts`). `runtime.test.ts` reads such files inside Cloudflare's runtime.
- A file that ends the run all the same is noted (`attachments/crash.ts`). After the second time the answer goes out without it, about 15 seconds later, and names the file.
- The lock of a run that died lasts two minutes; the retries of a waiting mail now last longer than that (15, 15, then 30 seconds each).
- The mail endpoints finish their work when the caller hangs up (`server/finish.ts`): Cloudflare stops a request without a listener, and a confirm link works only once.
- The real models have not been asked through Cloudflare yet: no session here has an account key.

## Independent review before the switch

Four reviewers read the move against `main` and tried to break it, and a second one checked every finding. Fixed, each with a test:

- In Firefox a click on a link was lost while a file of the page was still loading: Firefox drops the file, and the reload guard took it for a missing one. The guard now leaves a page alone that somebody is leaving. Tried in Firefox 162 and WebKit 2.52; a click there was lost before in Firefox only.
- After an update, an open dashboard could reload while somebody talked to the assistant, and the key and the conversation were gone. From the first key on, a page never reloads itself, and passing over "How we calculate" is no reason either. A part whose file is gone keeps its placeholder instead of taking the page down.
- Closing the tab right after the confirm click could use up the link without the consent (`server/finish.ts`).
- Word: a report with a chart of hourly values was refused, a text box could disappear in files put together by a program, and a file made for it could keep the reader busy for more than 30 seconds.
- The waiting time for a busy sender never applied, because Cloudflare hands only the text of an error to the delay.
- An address with `^` was redirected to itself without end; it is a missing page now.

Not a defect, but not proven either: passing on a mail of 15 MB needs up to about 100 MB of memory in Cloudflare's local runtime. `docs/go-live.md` has a check for the day.

## Tests

Lint, types and both builds (beta and public site) are clean. Unit tests: 4301 passed, 10 skipped (live tests that need keys). Browser tests against the built Worker: 198 passed, 3 skipped, 7 failed.

- Five of the seven are the three journeys and the two layout-shift tests. Each fails only on a warning of the newer Chromium: `Unrecognized feature: 'browsing-topics'`, a word in our `Permissions-Policy` header. Today's site gets the same warning. Without that word all five pass. The header stays as it is until the owner decides.
- Two are the contrast tests of the phone landing (`landing-mobile.spec.ts`). They read the menu's text while it fades in: 8 of 12 runs failed here and 4 of 12 on today's site, and with a pause until the menu is open all 12 pass. The tests stay as they are; that pause would mend them.

New tests cover a second mail while the first runs, a repeated webhook, a confirm link used twice, expired records and a retry after the reply was sent. `scripts/gen-limit-files.mjs` has no test of its own: it only calls the tested file makers of `lib/ai/documents/test-utils/`.

The files of the 3D scene, scroll story, score playback, phone reveals and the landing page around them (19) are the same, byte for byte, as on `main`.
