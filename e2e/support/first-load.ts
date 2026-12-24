import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"

/** The finished files of the production build, as Cloudflare serves them. */
const ASSETS = path.join(process.cwd(), ".cloudflare/output/v1/workers/default/assets")

export interface FirstLoad {
  /** The page, without its language: `/dashboard/overview`. */
  route: string
  /** The scripts its HTML names: what the browser loads with the page. */
  files: string[]
}

/** The code of a script by its address, `/assets/index-abc.js`. */
export function code(file: string): string {
  return readFileSync(path.join(ASSETS, file), "utf8")
}

function pages(folder = ""): string[] {
  return readdirSync(path.join(ASSETS, "en", folder), { withFileTypes: true }).flatMap((entry) => {
    const name = path.posix.join(folder, entry.name)
    if (entry.isDirectory()) return pages(name)
    return entry.name.endsWith(".html") ? [`/${name.replace(/\.html$/, "")}`] : []
  })
}

/** The first-load JavaScript of every English page, read from its finished HTML. */
export function firstLoads(): FirstLoad[] {
  return ["", ...pages()].map((route) => {
    const html = readFileSync(path.join(ASSETS, `en${route}.html`), "utf8")
    const files = [...html.matchAll(/(?:href|src)="(\/assets\/[^"]+\.js)"/g)].map((match) => match[1])
    return { route, files: [...new Set(files)] }
  })
}
