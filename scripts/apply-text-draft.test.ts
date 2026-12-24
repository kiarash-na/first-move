// @vitest-environment node
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import draft from "../docs/90_work/drafts/2026-12-24_cloudflare-texts.json"
import { applyDraft, gaps, reviewPage } from "./apply-text-draft.mjs"

describe("the texts for the move to Cloudflare", () => {
  const files = applyDraft(draft, "2027-01-02")
  const privacy = (lang: string) => JSON.parse(files[`dictionaries/${lang}/privacy.json`]) as { version: string; updated: string; sections: { id: string; body: string[] }[] }

  it("still fits today's texts, in both languages alike", () => {
    expect(Object.keys(draft)).toHaveLength(5)
    expect(draft["dictionaries/en/privacy.json"]).toHaveLength(draft["dictionaries/de/privacy.json"].length)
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

  it("leaves the owner's own mailbox provider open, and never goes live with the gap", () => {
    expect(gaps(draft)).toHaveLength(4)
  })

  it("shows the owner every change side by side", () => {
    expect(readFileSync("docs/90_work/drafts/2026-12-24_cloudflare-texts.md", "utf8")).toBe(reviewPage(draft))
  })

  it("changes nothing when a text has moved on", () => {
    const read = () => "other text"
    expect(() => applyDraft({ "a.json": [{ find: "old", replace: "new" }] }, "2027-01-02", read)).toThrow("a.json")
    expect(() => applyDraft({ "a.json": [{ find: "t", replace: "new" }] }, "2027-01-02", read)).toThrow("exactly once")
  })
})
