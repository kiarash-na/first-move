// @vitest-environment node
import { createMemoryHistory, createRootRoute, createRouter, RouterProvider } from "@tanstack/react-router"
import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"
import de from "@/dictionaries/de/common.json"
import GlobalNotFound, { load } from "./global-not-found"

describe("global not-found", () => {
  it("is a German page of its own, kept out of search engines, with a way to both languages", async () => {
    const props = await load()
    const router = createRouter({ routeTree: createRootRoute({ component: () => <GlobalNotFound {...props} /> }), history: createMemoryHistory() })
    await router.load()
    const html = renderToString(<RouterProvider router={router} />)
    expect(html).toContain('<html lang="de" data-theme="dark">')
    expect(html).toContain(`<title>${de.notFound.title} · First Move</title>`)
    expect(html).toContain('<meta name="robots" content="noindex"/>')
    expect(html).toContain('href="/de"')
    expect(html).toContain('href="/en"')
  })
})
