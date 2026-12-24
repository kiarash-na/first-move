/** What the Worker gets from `cloudflare.config.ts`. */
export interface Env {
  SITE_URL: string
  /** "true" keeps search engines away (the beta). */
  NOINDEX: string
}
