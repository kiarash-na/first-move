// @vitest-environment node
import { describe, expect, it } from "vitest"
import { CookieNotice } from "@/components/cookie-notice/cookie-notice"
import { PageHead } from "@/components/page-head/page-head"
import { ThemeScript } from "@/components/theme/theme-script"
import common from "@/dictionaries/de/common.json"
import { DeckBootScript } from "./_components/deck-boot-script"
import PresentationLayout, { generateMetadata, load } from "./layout"

const props = (lang: string) => ({ params: { lang } })

describe("presentation layout", () => {
  it("names pages after First Move", async () => {
    expect(await generateMetadata(props("de"))).toEqual({
      title: { default: common.app.name, template: `%s · ${common.app.name}` },
      description: common.app.slogan,
    })
  })

  it("renders a dark html root in the page language with the boot script in the head", async () => {
    const root = PresentationLayout({ ...(await load(props("de"))), children: null })
    expect(root.type).toBe("html")
    expect(root.props).toMatchObject({ lang: "de", "data-theme": "dark" })
    const [head] = root.props.children
    expect(head.type).toBe(PageHead)
    expect(head.props.children.map((child: { type: unknown }) => child.type)).toEqual([ThemeScript, DeckBootScript])
  })

  it("lifts the cookie notice above the deck's bottom bar", async () => {
    const root = PresentationLayout({ ...(await load(props("en"))), children: null })
    const [, body] = root.props.children
    const notice = [body.props.children].flat().find((child: { type?: unknown }) => child?.type === CookieNotice)
    expect(notice.props.className).toMatch(/^bottom-\[calc\(.+_\+_\d+px\)\]$/)
  })
})
