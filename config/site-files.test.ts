// @vitest-environment node
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { build } from "vite"
import { describe, expect, it } from "vitest"
import { siteFiles } from "./site-files"

describe("siteFiles", () => {
  it("writes the files beside the built pages, under their plain names", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "site-files-"))
    try {
      await writeFile(path.join(root, "index.html"), "<!doctype html><title>Page</title>")
      await build({ root, configFile: false, logLevel: "silent", plugins: [siteFiles({ "robots.txt": "User-Agent: *\n", _headers: "/*\n" })] })
      expect(await readFile(path.join(root, "dist/robots.txt"), "utf8")).toBe("User-Agent: *\n")
      expect(await readFile(path.join(root, "dist/_headers"), "utf8")).toBe("/*\n")
    } finally {
      await rm(root, { recursive: true })
    }
  })
})
