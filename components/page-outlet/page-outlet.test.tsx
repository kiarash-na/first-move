import { createMemoryHistory, createRootRoute, createRoute, createRouter, notFound, RouterProvider } from "@tanstack/react-router"
import { act, render, screen } from "@testing-library/react"
import { useEffect } from "react"
import { describe, expect, it, vi } from "vitest"
import { pageView } from "./page-data"
import { PageOutlet } from "./page-outlet"

const effects = vi.fn()

function Page({ name }: { name: string }) {
  useEffect(() => {
    effects(`${name} on`)
    return () => effects(`${name} off`)
  }, [name])
  return <input aria-label={name} />
}

/** Pages `/a` … `/d` in one layout; `/missing` answers with a 404. */
async function setUp() {
  const root = createRootRoute()
  const layout = createRoute({ getParentRoute: () => root, id: "layout", component: PageOutlet, notFoundComponent: () => <p>404</p> })
  const page = createRoute({
    getParentRoute: () => layout,
    path: "$name",
    loader: async ({ params: { name } }) => {
      if (name === "missing") throw notFound()
      return { data: { name } }
    },
    staleTime: Infinity,
    component: pageView(Page),
  })
  const router = createRouter({ routeTree: root.addChildren([layout.addChildren([page])]), history: createMemoryHistory({ initialEntries: ["/a"] }) })
  render(<RouterProvider router={router} />)
  await screen.findByLabelText("a")
  return (to: string) => act(() => router.navigate({ to }))
}
const field = (name: string) => screen.queryByLabelText<HTMLInputElement>(name)

describe("PageOutlet", () => {
  it("keeps what a visitor typed while another page is open, and pauses the hidden page", async () => {
    const go = await setUp()
    const first = field("a")!
    first.value = "half-typed"
    effects.mockClear()
    await go("/b")
    expect(field("b")).toBeVisible()
    expect(field("a")).not.toBeVisible()
    expect(effects.mock.calls.flat()).toEqual(expect.arrayContaining(["a off", "b on"]))
    await go("/a")
    expect(field("a")).toBe(first)
    expect(first).toBeVisible()
    expect(first).toHaveValue("half-typed")
    expect(field("b")).not.toBeVisible()
  })

  it("keeps three pages, no more", async () => {
    const go = await setUp()
    for (const path of ["/b", "/c", "/d"]) await go(path)
    expect(field("a")).toBeNull()
    for (const name of ["b", "c", "d"]) expect(field(name)).toBeInTheDocument()
  })

  it("shows the 404 page of the layout for a page that does not exist", async () => {
    const go = await setUp()
    await go("/missing")
    expect(screen.getByText("404")).toBeVisible()
  })
})
