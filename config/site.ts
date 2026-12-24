import { headersFile } from "@/lib/http/headers-file"
import { sitePages } from "@/lib/navigation/site-pages"
import { robotsTxt } from "@/lib/seo/robots"
import { sitemapXml } from "@/lib/seo/sitemap"

/** What the build needs from the app's own code; `vite.config.ts` runs it before it starts. */
export function describeSite(noindex: boolean): { pages: string[]; files: Record<string, string> } {
  return {
    pages: sitePages(),
    files: { "robots.txt": robotsTxt(), "sitemap.xml": sitemapXml(), _headers: headersFile(noindex) },
  }
}
