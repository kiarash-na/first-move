# First Move

Bilingual (EN/DE) app for 5GDHC (5th-gen district heating and cooling) screening. A project has two optional modules, **Quick Check** and **Business Plan**. User data lives only in the browser (IndexedDB), and users can export and import it. The pages are finished files on Cloudflare; the Worker answers a few redirects (`server/`). The two mailboxes (`server/with-mailbox.ts`, `workflows/`) are switched off by `MAILBOX_ON` in `config/target.ts` and are not part of the published Worker. They are on hold: delete nothing of them.

@AGENTS.md

## Docs are the source of truth and the build log

- `docs/` holds the requirements. Start at `docs/CLAUDE.md` and cite requirement IDs (`EQ-3.4a`, `QCT-IN-04`, `BM-STEP-03`, `OQ-17`).
- `docs/90_work/plans/CONTEXT.md` says what to build next and the status of each phase.
- `docs/90_work/notes/` is the log: what was built, what was decided, what deviated. Every phase writes a note there.
- Never edit `docs/00_originals/` or requirement text. If a requirement is unclear, open or extend an `OQ-xx` file.

## Commands

`pnpm dev` · `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm test:e2e` · `pnpm build` · `pnpm gen:reference` · `pnpm gen:knowledge`

## Rules

- TanStack Start and Cloudflare differ from your training data. Read https://tanstack.com/start and `https://developers.cloudflare.com/<page>/index.md` before using an API. A route is a small file in `routes/`; what it shows lives in `app/[lang]/`.
- The Worker has no files to read and 128 MB of memory. Use a binding only inside a request or a workflow step, never while a file loads. Settings that are not secret belong in `config/target.ts`; how the public site runs, the way back and switching the mailboxes on are in `docs/go-live.md`.
- Keep files small: one component, equation or step per file. Co-locate: a route's components go in its `_components/`, shared dashboard parts in `app/[lang]/(dashboard)/dashboard/_components/`, and only cross-layout components in `components/` (D-34, PLAN-DASH-00 § Folders). Logic without JSX goes in `lib/`.
- Every unit gets a test next to it (`x.test.ts`).
- All visible text comes from `dictionaries/{en,de}`, and numbers go through `lib/i18n/format`. Never hard-code copy. Write EN; DE may stay partial and falls back to EN until the owner's review (D-32).
- Every input step and every computed number offers a collapsed "How we calculate" with the equations used (D-33).
- Inputs are declared once in `lib/project/fields/` and changed only through `applyPatch`, so agents can fill them later.
- Quick Check math follows the equation files and the resolved OQ answers exactly. Never invent methodology.
- Style comes from tokens in `app/globals.css` (`docs/02_design/`): 0 radius, cyan = Quick Check, orange = Business Plan or risk, no new hues.
- Never send project data over the network, with the two exceptions of D-48: the in-app assistant sends what the user asks, from dashboard pages, straight to the provider the user configured; the email agent, once switched on, processes on the server what a person sends to its mailbox. An address of the two mailboxes is always drawn by `components/mailbox/`, which adds the tag "Currently inactive"; the contact is `OPERATOR.email`. Never read browser storage during render.
- The AI layer (`lib/ai`, `lib/assistant`, `lib/mail-agent`, `workflows`, `emails`, `_agent`) stays apart from core code (PLAN-AGENT-00 § Folders; `boundary.test.ts`).
- Before you finish, run `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, then update the plan status, write the note, and commit and push.
