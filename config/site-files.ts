import type { Plugin } from "vite"

/** Writes finished text files beside the pages: `{ "robots.txt": "User-Agent: *…" }`. */
export function siteFiles(files: Record<string, string>): Plugin {
  return {
    name: "first-move:site-files",
    applyToEnvironment: (environment) => environment.name === "client",
    generateBundle() {
      for (const [fileName, source] of Object.entries(files)) this.emitFile({ type: "asset", fileName, source })
    },
  }
}
