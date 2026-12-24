import { code, firstLoads } from "./support/first-load"
import { expect, test } from "./support/test"

import { openExample, PROJECT_PAGES, settle } from "./support/session"

/**
 * PLAN-DASH-11 step 3: first-load JavaScript per route, lazy charts, no layout shift and no
 * hydration warnings. The bundle numbers come from the production build:
 * the scripts each finished page names (`support/first-load.ts`).
 */

test.describe("first-load JavaScript", () => {
  test("charts and the 3D scene never ship with a dashboard route", () => {
    const dashboard = firstLoads().filter(({ route }) => route.startsWith("/dashboard"))
    expect(dashboard).toHaveLength(PROJECT_PAGES.length + 1)
    for (const { route, files } of dashboard) {
      expect(files.length, route).toBeGreaterThan(0)
      for (const file of files) {
        expect(code(file), `${route} ${file}`).not.toContain("recharts-wrapper")
        expect(code(file), `${route} ${file}`).not.toContain("WebGLRenderer")
      }
    }
  })

  test("the landing's 3D scene and the formula MathML load lazily, never with the first load", () => {
    for (const { route, files } of firstLoads()) {
      for (const file of files) {
        // three.js loads after hydration (DistrictScene → districtWorld).
        expect(code(file), `${route} ${file}`).not.toContain("WebGLRenderer")
        // The MathML loads when a "How we calculate" opens (lazy-calc-explanation.tsx).
        expect(code(file), `${route} ${file}`).not.toContain('<annotation encoding="application/x-tex">')
      }
    }
  })

  test("no math library ships to the client (D-33): equations are pre-rendered MathML", () => {
    for (const { route, files } of firstLoads()) {
      for (const file of files) {
        expect(code(file), `${route} ${file}`).not.toMatch(/katex\.renderToString|ParseError.*KaTeX|KaTeX parse error/)
      }
    }
  })

  test("the overview stays within its first-load budget", () => {
    const overview = firstLoads().find(({ route }) => route === "/dashboard/overview")
    expect(overview).toBeDefined()
    const bytes = overview!.files.reduce((sum, file) => sum + Buffer.byteLength(code(file)), 0)
    // Uncompressed JS of the first load; about 300 kB over the wire (gzip). Raise only with a note.
    expect(bytes).toBeLessThan(1_150_000)
  })
})

test.describe("layout shift and hydration", () => {
  for (const width of [375, 1440]) {
    test(`cumulative layout shift stays under 0.1 on every page at ${width}px`, async ({ page }) => {
      test.setTimeout(180_000)
      await page.setViewportSize({ width, height: 900 })
      const problems: string[] = []
      page.on("console", (message) => {
        if ((message.type() === "error" || message.type() === "warning") && !/GL Driver|WebGL/.test(message.text())) problems.push(message.text())
      })
      page.on("pageerror", (error) => problems.push(error.message))
      await page.addInitScript(() => {
        const state = window as unknown as { __cls: number }
        state.__cls = 0
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
            if (!entry.hadRecentInput) state.__cls += entry.value
          }
        }).observe({ type: "layout-shift", buffered: true })
      })

      await openExample(page, "en")
      const worst: string[] = []
      for (const route of [...PROJECT_PAGES, ""]) {
        await page.goto(`/en/dashboard${route ? `/${route}` : ""}`)
        await settle(page)
        await page.waitForTimeout(1200)
        const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls)
        if (cls >= 0.1) worst.push(`${route || "start"}: ${cls.toFixed(3)}`)
      }
      expect(worst).toEqual([])
      expect(problems, "console errors, warnings and hydration messages").toEqual([])
    })
  }

  test("the charts load as their own request after the page, not with it", async ({ page }) => {
    await openExample(page, "en")
    const scripts: string[] = []
    page.on("response", (response) => {
      if (response.url().endsWith(".js")) scripts.push(response.url())
    })
    const html = await page.request.get("/en/dashboard/overview").then((response) => response.text())
    const inHtml = [...html.matchAll(/assets\/([\w.-]+\.js)/g)].map((match) => match[1])
    expect(inHtml.length).toBeGreaterThan(0)
    await page.goto("/en/dashboard/overview")
    await expect(page.locator("[data-chart]").first()).toBeVisible()
    const charts = scripts.filter((url) => code(new URL(url).pathname).includes("recharts-wrapper"))
    expect(charts.length).toBeGreaterThan(0)
    for (const url of charts) expect(inHtml).not.toContain(url.split("/").pop())
  })
})
