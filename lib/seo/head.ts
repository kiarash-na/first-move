import type { Locale } from "@/lib/i18n/locales"
import type { PageMetadata, RobotsRules, ShareImage } from "./page-metadata"
import { defaultShareImage } from "./share-image"

/** A `<meta>` or `<link>` of the head, as React props. */
export type HeadTag =
  | { tag: "meta"; name?: string; property?: string; content: string }
  | { tag: "link"; rel: string; href: string; hrefLang?: string }

export interface PageHead {
  title: string
  tags: HeadTag[]
}

const meta = (name: string, content: string): HeadTag => ({ tag: "meta", name, content })
const property = (name: string, content: string): HeadTag => ({ tag: "meta", property: name, content })

/** The page's own title in its layout's template; a layout's default when the page has none. */
function resolveTitle(chain: readonly PageMetadata[]): string {
  let template = "%s"
  let title = ""
  for (const { title: own } of chain) {
    if (own === undefined) continue
    if (typeof own === "string") {
      title = template.replace("%s", own)
    } else {
      title = own.default
      template = own.template
    }
  }
  return title
}

/** The last value a chain sets for one key. */
function last<K extends keyof PageMetadata>(chain: readonly PageMetadata[], key: K): PageMetadata[K] {
  return chain.findLast((entry) => entry[key] !== undefined)?.[key]
}

function robotsContent({ index, follow }: RobotsRules): string {
  return `${index ? "index" : "noindex"}, ${follow ? "follow" : "nofollow"}`
}

function openGraphImage(image: ShareImage): HeadTag[] {
  return [
    property("og:image", image.url),
    ...(image.type ? [property("og:image:type", image.type)] : []),
    property("og:image:width", String(image.width)),
    property("og:image:height", String(image.height)),
    property("og:image:alt", image.alt),
  ]
}

function twitterImage(image: ShareImage): HeadTag[] {
  return [
    meta("twitter:image", image.url),
    meta("twitter:image:alt", image.alt),
    ...(image.type ? [meta("twitter:image:type", image.type)] : []),
    meta("twitter:image:width", String(image.width)),
    meta("twitter:image:height", String(image.height)),
  ]
}

/**
 * The head of a page from its layouts' and its own metadata, outermost first: title, description,
 * robots, canonical and language links, and the Open Graph and Twitter cards. The cards take their
 * title and description from the page, and their image from it or from the language's share image.
 */
export function resolveHead(chain: readonly PageMetadata[], lang: Locale): PageHead {
  const title = resolveTitle(chain)
  const description = last(chain, "description")
  const robots = last(chain, "robots")
  const alternates = last(chain, "alternates")
  const openGraph = last(chain, "openGraph")
  const image = openGraph?.images[0] ?? defaultShareImage(lang)

  return {
    title,
    tags: [
      ...(description ? [meta("description", description)] : []),
      ...(robots ? [meta("robots", robotsContent(robots))] : []),
      ...(alternates
        ? [
            { tag: "link", rel: "canonical", href: alternates.canonical } as const,
            ...Object.entries(alternates.languages).map(([hrefLang, href]) => ({ tag: "link", rel: "alternate", hrefLang, href }) as const),
          ]
        : []),
      property("og:title", title),
      ...(description ? [property("og:description", description)] : []),
      ...(openGraph
        ? [property("og:url", openGraph.url), property("og:site_name", openGraph.siteName), property("og:locale", openGraph.locale)]
        : []),
      ...openGraphImage(image),
      ...(openGraph ? [property("og:locale:alternate", openGraph.alternateLocale), property("og:type", openGraph.type)] : []),
      meta("twitter:card", last(chain, "twitter")?.card ?? "summary_large_image"),
      meta("twitter:title", title),
      ...(description ? [meta("twitter:description", description)] : []),
      ...twitterImage(image),
    ],
  }
}
