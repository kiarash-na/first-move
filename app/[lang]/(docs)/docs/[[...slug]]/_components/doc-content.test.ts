import { existsSync } from "node:fs"
import path from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { MDXContent } from "mdx/types"
import { DOC_SLUGS } from "@/lib/docs/pages"
import { contentLanguage, DOC_CONTENT, loadDocContent } from "./doc-content"

const root = path.resolve(__dirname, "../../../../../..")
const fake = (() => null) as unknown as MDXContent
const original = { en: { ...DOC_CONTENT.en }, de: { ...DOC_CONTENT.de } }

afterEach(() => {
  Object.assign(DOC_CONTENT.en, original.en)
  for (const key of Object.keys(DOC_CONTENT.de)) delete DOC_CONTENT.de[key as keyof typeof DOC_CONTENT.de]
  Object.assign(DOC_CONTENT.de, original.de)
})

describe("doc content", () => {
  it("has an English page for every slug, each with its MDX file", () => {
    expect(Object.keys(DOC_CONTENT.en)).toEqual(DOC_SLUGS)
    for (const slug of DOC_SLUGS) expect(existsSync(path.join(root, `content/docs/en/${slug}.mdx`)), slug).toBe(true)
  })

  it("has a German page for every slug, each with its MDX file, so German shows German (D-32)", () => {
    expect(Object.keys(DOC_CONTENT.de)).toEqual(DOC_SLUGS)
    for (const slug of DOC_SLUGS) expect(existsSync(path.join(root, `content/docs/de/${slug}.mdx`)), slug).toBe(true)
    expect(contentLanguage("quick-check", "de")).toBe("de")
    expect(contentLanguage("quick-check", "en")).toBe("en")
  })

  it("falls back to the English page when a page has no German file, and reports the language it is shown in", async () => {
    delete DOC_CONTENT.de.index
    DOC_CONTENT.en.index = async () => ({ default: fake })
    expect(contentLanguage("index", "de")).toBe("en")
    expect(await loadDocContent("index", "de")).toBe(fake)
  })

  it("loads a translated page in its own language", async () => {
    DOC_CONTENT.de["quick-check"] = async () => ({ default: fake })
    expect(contentLanguage("quick-check", "de")).toBe("de")
    expect(await loadDocContent("quick-check", "de")).toBe(fake)
  })

  it("keeps a loaded page, marked as ready, so a page that shows it never waits", async () => {
    let loads = 0
    DOC_CONTENT.en.index = async () => {
      loads++
      return { default: fake }
    }
    const first = loadDocContent("index", "en")
    await first
    expect(loadDocContent("index", "en")).toBe(first)
    expect(first).toMatchObject({ status: "fulfilled", value: fake })
    expect(loads).toBe(1)
  })

  it("tries again after a load that failed", async () => {
    DOC_CONTENT.en.index = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ default: fake })
    await expect(loadDocContent("index", "en")).rejects.toThrow("offline")
    expect(await loadDocContent("index", "en")).toBe(fake)
  })
})
