/** One of the two places the site runs: the closed beta and the public site. */
interface Target {
  worker: string
  database: string
  /** The address in canonical links, share cards and mails. */
  siteUrl: string
  /** Keeps search engines away. */
  noindex: boolean
}

const BETA: Target = {
  worker: "first-move-beta",
  database: "20eea8d1-8572-4e1e-91c8-8aa9865cd8fd",
  siteUrl: "https://beta.firstmove.energy",
  noindex: true,
}

const LIVE: Target = {
  worker: "first-move",
  database: "8176021d-e685-4c92-b08d-54d21b91cffb",
  siteUrl: "https://www.firstmove.energy",
  noindex: false,
}

/** Cloudflare builds `main` for the public site and every other branch for the beta. */
const chosen = process.env.WORKERS_CI_BRANCH === "main" ? LIVE : BETA

/** What this build is for. `SITE_URL` and `NOINDEX` override it for a local comparison. */
export const target: Target = {
  ...chosen,
  siteUrl: process.env.SITE_URL ?? chosen.siteUrl,
  noindex: process.env.NOINDEX ? process.env.NOINDEX === "true" : chosen.noindex,
}
