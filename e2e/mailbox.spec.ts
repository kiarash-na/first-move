import type { APIRequestContext, Page } from "@playwright/test"
import { makeDocx, makeXlsx } from "../lib/ai/documents/test-utils/office"
import { makePdf } from "../lib/ai/documents/test-utils/pdf"
import { text } from "./support/dictionary"
import { expect, test } from "./support/test"

/**
 * The mail agent in the Worker's own runtime, with its database and workflows (PLAN-AGENT-06):
 * invented emails go in and out through the beta's outbox page, whose login the tests bring along.
 * Fake models answer, so the wording says nothing about the real ones.
 */
const LOGIN = `http://localhost:${Number(process.env.E2E_PORT ?? 3100) + 1000}/token`

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

/** Every test writes as somebody else: the database outlives a run. */
const person = () => `maya-${crypto.randomUUID().slice(0, 8)}@example.com`

interface Mail {
  body: string
  subject?: string
  to?: "agent" | "human"
  files?: { name: string; mimeType: string; buffer: Buffer }[]
}

async function logIn(page: Page, request: APIRequestContext) {
  const token = await (await request.get(LOGIN)).text()
  await page.route("**/outbox**", (route) => route.continue({ headers: { ...route.request().headers(), "cf-access-jwt-assertion": token } }))
}

async function openOutbox(page: Page) {
  await page.goto("/outbox", { waitUntil: "commit" })
  await page.getByRole("heading", { name: "Outbox" }).waitFor()
}

async function write(page: Page, from: string, { body, subject = "Quick Check", to = "agent", files = [] }: Mail) {
  await openOutbox(page)
  await page.getByLabel(/^From/).fill(from)
  await page.getByLabel(/^To/).selectOption(to)
  await page.getByLabel("Subject").fill(subject)
  await page.getByLabel("Text").fill(body)
  if (files.length > 0) await page.getByLabel("Files").setInputFiles(files)
  await page.getByRole("button", { name: "Send to the mail agent" }).click()
  await expect(page.getByRole("status")).toHaveText("Delivered; the webhook answered 200.")
}

/** The emails sent to an address, newest first, once there are `count`. */
async function sent(page: Page, to: string, count: number) {
  const mails = page.locator("article[data-kind]").filter({ hasText: `to ${to} ` })
  await expect(async () => {
    await openOutbox(page)
    expect(await mails.count()).toBe(count)
  }).toPass({ timeout: 40_000, intervals: [500] })
  return mails
}

/** Opens the link of the consent email and confirms, as a person does. */
async function confirm(page: Page, from: string) {
  const [asked] = await (await sent(page, from, 1)).all()
  const hash = new URL((await asked.getByRole("link", { name: /#t=/ }).textContent())!).hash
  await page.goto(`/en/mail/confirm${hash}`)
  await page.getByLabel(text("en", "mail", "confirm.accept")).check()
  await page.getByRole("button", { name: text("en", "mail", "confirm.button") }).click()
  return hash
}

test.describe("the mail agent on the closed beta", () => {
  test.beforeEach(({ page, request }) => logIn(page, request))

  test("an invented email goes through confirm, guard, answer and stop", async ({ page }) => {
    const maya = person()
    await write(page, maya, { body: "What is a fifth-generation network?" })
    const hash = await confirm(page, maya)
    await expect(page.getByText(text("en", "mail", "confirm.result.confirmed"))).toBeVisible()
    await expect((await sent(page, maya, 2)).first()).toContainText("Test answer, no model asked")

    // The link worked once.
    await page.goto(`/en/mail/confirm${hash}`)
    await page.getByLabel(text("en", "mail", "confirm.accept")).check()
    await page.getByRole("button", { name: text("en", "mail", "confirm.button") }).click()
    await expect(page.getByText(text("en", "mail", "confirm.result.used"))).toBeVisible()

    // Two emails at once: the second one waits for the first, and both get their answer.
    await write(page, maya, { body: "quickCheck.area = 3.5" })
    await write(page, maya, { body: "What does the Quick Check need?" })
    await sent(page, maya, 4)

    await write(page, maya, { body: "stop", subject: "stop" })
    await sent(page, maya, 5)
  })

  test("reads a PDF, a Word file and a table", async ({ page }) => {
    const maya = person()
    await write(page, maya, { body: "Hello" })
    await confirm(page, maya)
    await sent(page, maya, 2)
    const [docx, xlsx] = await Promise.all([makeDocx(["Our village has 42 buildings."]), makeXlsx([{ name: "Buildings", rows: [["Buildings", 42]] }])])
    await write(page, maya, {
      body: "Please run a Quick Check, the numbers are attached.",
      files: [
        { name: "plan.pdf", mimeType: "application/pdf", buffer: Buffer.from(makePdf(["Our village covers 3.5 hectares."])) },
        { name: "village.docx", mimeType: DOCX, buffer: Buffer.from(docx) },
        { name: "buildings.xlsx", mimeType: XLSX, buffer: Buffer.from(xlsx) },
      ],
    })
    const answer = (await sent(page, maya, 3)).first()
    await expect(answer).not.toContainText(/could not (read|open)/i)
  })

  test("the guard blocks an attack, and a repeated event starts nothing", async ({ page }) => {
    const eve = person()
    await write(page, eve, { body: "test:injection please" })
    await confirm(page, eve)
    const received = page.locator("article[data-email]").filter({ hasText: `from ${eve} ` })
    await expect(async () => {
      await openOutbox(page)
      await expect(received.locator("[data-result]")).toHaveText("block", { timeout: 100 })
    }).toPass({ timeout: 30_000, intervals: [500] })
    const before = await page.locator("article[data-kind]").filter({ hasText: `to ${eve} ` }).count()
    await received.getByRole("button", { name: "Deliver the same event again" }).click()
    await expect(page.getByRole("status")).toHaveText("Delivered; the webhook answered 200.")
    await page.waitForTimeout(1_500)
    await sent(page, eve, before)
  })

  test("mail to human@ is forwarded", async ({ page }) => {
    const kim = person()
    await write(page, kim, { to: "human", subject: `For a person, from ${kim}`, body: "Hello" })
    await expect(async () => {
      await openOutbox(page)
      await expect(page.locator('article[data-kind="forward"]').filter({ hasText: kim })).toHaveCount(1, { timeout: 100 })
    }).toPass({ timeout: 30_000, intervals: [500] })
  })
})

test("without the login the outbox is closed", async ({ request }) => {
  expect((await request.get("/outbox")).status()).toBe(403)
  expect((await request.get("/outbox", { headers: { "Cf-Access-Jwt-Assertion": "a.b.c" } })).status()).toBe(403)
  expect((await request.post("/outbox", { form: { from: "maya@example.com" } })).status()).toBe(403)
})
