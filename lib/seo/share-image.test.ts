// @vitest-environment node
import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { LOCALES } from "@/lib/i18n/locales"
import { defaultShareImage, SHARE_IMAGE_SIZE, shareImageUrl } from "./share-image"

/** Width and height from the head of a PNG file. */
function pngSize(file: string) {
  const bytes = readFileSync(path.join(process.cwd(), "public", file))
  expect(bytes.subarray(1, 4).toString("latin1")).toBe("PNG")
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

describe("share images", () => {
  it("exist for every language in the size the cards name", () => {
    for (const lang of LOCALES) expect(pngSize(`${lang}/opengraph-image`)).toEqual(SHARE_IMAGE_SIZE)
    expect(pngSize("apple-icon")).toEqual({ width: 180, height: 180 })
  })

  it("have an absolute address, as cards need one", () => {
    expect(shareImageUrl("de")).toBe("https://www.firstmove.energy/de/opengraph-image")
    expect(defaultShareImage("en")).toMatchObject({ url: shareImageUrl("en"), type: "image/png", ...SHARE_IMAGE_SIZE })
  })
})
