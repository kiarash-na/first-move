// @vitest-environment node
import { createMemoryHistory, createRootRoute, createRoute, createRouter, notFound, RouterProvider } from "@tanstack/react-router"
import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { RELOAD_KEY } from "@/lib/navigation/reload-guard"
import type { PageMetadata } from "@/lib/seo/page-metadata"
import { PageHead } from "./page-head"

/** The `<head>` of `/en/page` with a layout's and a page's metadata. */
async function headOf(page: PageMetadata | "missing", themeColor?: string): Promise<string> {
  const Head = () => (
    <html>
      <PageHead themeColor={themeColor}>
        <script dangerouslySetInnerHTML={{ __html: "first()" }} />
      </PageHead>
    </html>
  )
  const layout = createRootRoute({
    loader: () => ({ metadata: { title: { default: "First Move", template: "%s · First Move" } } }),
    component: Head,
  })
  const route = createRoute({
    getParentRoute: () => layout,
    path: "/en/page",
    loader: () => {
      if (page === "missing") throw notFound()
      return { metadata: page }
    },
    notFoundComponent: () => null,
  })
  const router = createRouter({ routeTree: layout.addChildren([route]), history: createMemoryHistory({ initialEntries: ["/en/page"] }) })
  await router.load()
  return renderToString(<RouterProvider router={router} />)
}

describe("PageHead", () => {
  it("fits the page to the device and names its title, tags and icons", async () => {
    const html = await headOf({ title: "Docs", description: "All about it" }, "#070b0e")
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>')
    expect(html).toContain('<meta name="theme-color" content="#070b0e"/>')
    expect(html).toContain("<title>Docs · First Move</title>")
    expect(html).toContain('<meta name="description" content="All about it"/>')
    expect(html).toContain('rel="apple-touch-icon"')
    expect(html).toContain("<script>first()</script></head>")
    expect(html).toContain(RELOAD_KEY)
    expect(html).not.toContain("noindex")
  })

  it("keeps a 404 out of search engines", async () => {
    const html = await headOf("missing")
    expect(html).toContain("<title>First Move</title>")
    expect(html).toContain('<meta name="robots" content="noindex"/>')
  })
})
