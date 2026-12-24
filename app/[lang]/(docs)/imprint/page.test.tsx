// @vitest-environment node
import { describe, expect, it } from "vitest"

import de from "@/dictionaries/de/imprint.json"
import en from "@/dictionaries/en/imprint.json"
import { LegalDoc } from "../_components/legal/legal-doc"
import ImprintPage, { generateMetadata, load } from "./page"

const props = (lang: string) => ({ params: { lang } })

describe("imprint page", () => {
  it("titles the page from its document, per language", async () => {
    const meta = await generateMetadata(props("en"))
    expect(meta).toMatchObject({ title: en.meta.title, description: en.meta.description })
    expect(meta.alternates).toMatchObject({ canonical: "https://www.firstmove.energy/en/imprint" })
    expect((await generateMetadata(props("de"))).title).toBeTruthy()
  })

  it("renders the shared legal document for its slug and language", async () => {
    const tree = ImprintPage(await load(props("de")))
    expect(tree.type).toBe(LegalDoc)
    expect(tree.props).toMatchObject({ slug: "imprint", lang: "de", doc: { meta: de.meta } })
  })
})
