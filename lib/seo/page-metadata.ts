/** One share image: an absolute address, its size and its alt text. */
export interface ShareImage {
  url: string
  width: number
  height: number
  alt: string
  type?: string
}

/** Search-engine rules of a page. */
export interface RobotsRules {
  index: boolean
  follow: boolean
}

/**
 * What a layout or a page says about itself in the document head. A page's values win over its
 * layout's; `resolveHead` (`head.ts`) turns the chain into tags. Plain data, so a route's loader
 * can hand it to the browser.
 */
export interface PageMetadata {
  /** A text, or a layout's default with a template its pages fill in (`%s · First Move`). */
  title?: string | { default: string; template: string }
  description?: string
  robots?: RobotsRules
  alternates?: { canonical: string; languages: Record<string, string> }
  openGraph?: {
    type: "website"
    siteName: string
    url: string
    locale: string
    alternateLocale: string
    images: ShareImage[]
  }
  twitter?: { card: "summary_large_image" }
}
