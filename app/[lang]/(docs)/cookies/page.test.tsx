// @vitest-environment node
import { describe, expect, it } from "vitest"

import de from "@/dictionaries/de/cookies.json"
import en from "@/dictionaries/en/cookies.json"
import { LegalDoc } from "../_components/legal/legal-doc"
import CookiesPage, { generateMetadata, load } from "./page"

const props = (lang: string) => ({ params: { lang } })

describe("cookies page", () => {
  it("titles the page from its document, per language", async () => {
    const meta = await generateMetadata(props("en"))
    expect(meta).toMatchObject({ title: en.meta.title, description: en.meta.description })
    expect(meta.alternates).toMatchObject({ canonical: "https://www.firstmove.energy/en/cookies" })
    expect((await generateMetadata(props("de"))).title).toBeTruthy()
  })

  it("renders the shared legal document for its slug and language", async () => {
    const tree = CookiesPage(await load(props("de")))
    expect(tree.type).toBe(LegalDoc)
    expect(tree.props).toMatchObject({ slug: "cookies", lang: "de", doc: { meta: de.meta } })
  })
})
