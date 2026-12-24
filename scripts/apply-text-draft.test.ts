// @vitest-environment node
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { RELOAD_KEY } from "@/lib/navigation/reload-guard"
import draft from "../docs/90_work/drafts/2026-12-24_cloudflare-texts.json"
import { applyDraft, gaps, reviewPage } from "./apply-text-draft.mjs"

describe("the texts for the move to Cloudflare", () => {
  const files = applyDraft(draft, "2027-01-02")
  const privacy = (lang: string) => JSON.parse(files[`dictionaries/${lang}/privacy.json`]) as { version: string; updated: string; sections: { id: string; body: string[] }[] }

  it("still fits today's texts, in both languages alike", () => {
    const texts = Object.keys(draft).filter((file) => file !== "lib/legal/operator.ts") as (keyof typeof draft)[]
    expect(texts).toHaveLength(10)
    for (const file of texts) expect(draft[file], file).toHaveLength(draft[file.replace("/en/", "/de/") as keyof typeof draft].length)
    for (const file of texts.filter((name) => name.endsWith(".json"))) expect(() => JSON.parse(files[file]) as unknown, file).not.toThrow()
    for (const lang of ["en", "de"]) expect(privacy(lang)).toMatchObject({ version: "1.5", updated: "2027-01-02" })
    expect(privacy("en").sections.map((section) => [section.id, section.body.length])).toEqual(privacy("de").sections.map((section) => [section.id, section.body.length]))
  })

  it("names Vercel only where the visitor's own key goes there, and Upstash nowhere", () => {
    for (const [file, content] of Object.entries(files)) expect(content, file).not.toContain("Upstash")
    for (const lang of ["en", "de"]) {
      expect(files[`content/docs/${lang}/email-agent.mdx`]).not.toContain("Vercel")
      for (const { id, body } of privacy(lang).sections) {
        if (["hosting", "email", "email-tracking"].includes(id)) expect(body.join(), `${lang} ${id}`).not.toMatch(/Vercel|\{\{gateway/)
        if (id === "ai-plan-score") expect(body.join(), lang).not.toContain("{{hosting")
        if (id === "recipients") expect(body.filter((row) => /emailAgent|#email|#hosting/.test(row)).join(), lang).not.toMatch(/Vercel|\{\{gateway/)
      }
    }
  })

  it("names Cloudflare for the mailbox on the AI page, and Vercel for the visitor's own key", () => {
    for (const lang of ["en", "de"]) {
      const mailbox = files[`dictionaries/${lang}/ai.json`].split("\n").filter((line: string) => /through .*writes the answer|über .*verfasst die Antwort/.test(line))
      expect(mailbox).toHaveLength(1)
      expect(mailbox[0]).toContain("{{hosting.name}}")
      expect(mailbox[0]).not.toContain("Vercel")
    }
  })

  it("lists the storage entry of the reload guard once", () => {
    for (const lang of ["en", "de"]) expect(files[`dictionaries/${lang}/cookies.json`].split(RELOAD_KEY), lang).toHaveLength(2)
  })

  it("leaves the owner's own mailbox provider open, and never goes live with the gap", () => {
    expect(gaps(draft)).toHaveLength(4)
  })

  it("shows the owner every change side by side", () => {
    expect(readFileSync("docs/90_work/drafts/2026-12-24_cloudflare-texts.md", "utf8")).toBe(reviewPage(draft))
  })

  it("shows a new line next to nothing", () => {
    const page = reviewPage({ "a.json": [{ find: "one\n", replace: "one\nnew\n" }] }, () => "one\ntwo\n")
    expect(page).toContain("| 2 | (nothing) | new |")
    expect(page).not.toContain("two")
  })

  it("changes nothing when a text has moved on", () => {
    const read = () => "other text"
    expect(() => applyDraft({ "a.json": [{ find: "old", replace: "new" }] }, "2027-01-02", read)).toThrow("a.json")
    expect(() => applyDraft({ "a.json": [{ find: "t", replace: "new" }] }, "2027-01-02", read)).toThrow("exactly once")
  })
})
