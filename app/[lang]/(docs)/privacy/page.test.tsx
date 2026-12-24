// @vitest-environment node
import { describe, expect, it } from "vitest"

import de from "@/dictionaries/de/privacy.json"
import en from "@/dictionaries/en/privacy.json"
import { LegalDoc } from "../_components/legal/legal-doc"
import PrivacyPage, { generateMetadata, load } from "./page"

const props = (lang: string) => ({ params: { lang } })

describe("privacy page", () => {
  it("titles the page from its document, per language", async () => {
    const meta = await generateMetadata(props("en"))
    expect(meta).toMatchObject({ title: en.meta.title, description: en.meta.description })
    expect(meta.alternates).toMatchObject({ canonical: "https://www.firstmove.energy/en/privacy" })
    expect((await generateMetadata(props("de"))).title).toBeTruthy()
  })

  it("renders the shared legal document for its slug and language", async () => {
    const tree = PrivacyPage(await load(props("de")))
    expect(tree.type).toBe(LegalDoc)
    expect(tree.props).toMatchObject({ slug: "privacy", lang: "de", doc: { meta: de.meta } })
  })
})
