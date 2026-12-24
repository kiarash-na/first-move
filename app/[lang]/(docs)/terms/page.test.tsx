// @vitest-environment node
import { describe, expect, it } from "vitest"

import de from "@/dictionaries/de/terms.json"
import en from "@/dictionaries/en/terms.json"
import { LegalDoc } from "../_components/legal/legal-doc"
import TermsPage, { generateMetadata, load } from "./page"

const props = (lang: string) => ({ params: { lang } })

describe("terms page", () => {
  it("titles the page from its document, per language", async () => {
    const meta = await generateMetadata(props("en"))
    expect(meta).toMatchObject({ title: en.meta.title, description: en.meta.description })
    expect(meta.alternates).toMatchObject({ canonical: "https://www.firstmove.energy/en/terms" })
    expect((await generateMetadata(props("de"))).title).toBeTruthy()
  })

  it("renders the shared legal document for its slug and language", async () => {
    const tree = TermsPage(await load(props("de")))
    expect(tree.type).toBe(LegalDoc)
    expect(tree.props).toMatchObject({ slug: "terms", lang: "de", doc: { meta: de.meta } })
  })
})
