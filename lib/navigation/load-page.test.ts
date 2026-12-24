import { describe, expect, it } from "vitest"
import { loadPage } from "./load-page"

const args = { params: { lang: "en" } }

describe("loadPage", () => {
  it("runs both loaders with the address and returns plain data", async () => {
    const page = { load: async ({ params }: typeof args) => ({ lang: params.lang }), generateMetadata: async () => ({ title: "Docs" }) }
    expect(await loadPage(page, args)).toEqual({ metadata: { title: "Docs" }, data: { lang: "en" } })
  })

  it("adds nothing to the head for a page without metadata of its own", async () => {
    expect(await loadPage({ load: async () => ({}) }, args)).toEqual({ metadata: {}, data: {} })
  })

  it("passes on what a loader throws, such as a 404", async () => {
    await expect(loadPage({ load: () => Promise.reject(new Error("no such page")) }, args)).rejects.toThrow("no such page")
  })
})
