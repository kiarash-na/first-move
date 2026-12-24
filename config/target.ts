/** What the mail agent needs besides the site. */
interface Mailbox {
  database: string
  /** Its settings that are not secret (`.env.example` describes them). */
  settings: Readonly<Record<string, string>>
  /**
   * The secrets the Worker must have: a deploy stops when one is missing in Cloudflare. The public
   * site names none, so its pages can run before its mail agent is set up; `docs/go-live.md` lists
   * them. A deploy keeps secrets that are not named here.
   */
  secrets: readonly string[]
  /** When expired records are deleted; null for never. */
  cleanup: string | null
}

/** One of the two places the site runs: the closed beta and the public site. */
interface Target {
  /** The Worker's name, and its AI Gateway's. */
  worker: string
  /** The address in canonical links, share cards and mails. */
  siteUrl: string
  /** Keeps search engines away. */
  noindex: boolean
  /** Null while the mailboxes are inactive. */
  mailbox: Mailbox | null
}

/**
 * The switch of the mailboxes agent@ and human@. They are inactive: the Worker carries no database,
 * no model, no workflow and no secret, `/api/mail/*` answers 404, and both addresses show the tag of
 * `components/mailbox/`. `docs/go-live.md` says what switching them on takes. `MAILBOX=on` builds
 * the site with them, for their browser tests.
 */
const MAILBOX_ON = process.env.MAILBOX === "on"

const MAIL_LIMITS = {
  EMAIL_AGENT_DAILY_BUDGET_USD: "2",
  EMAIL_AGENT_SENDER_PER_HOUR: "10",
  EMAIL_AGENT_SENDER_PER_DAY: "30",
  EMAIL_AGENT_GLOBAL_PER_DAY: "500",
  EMAIL_AGENT_ADDRESS: "agent@mail.firstmove.energy",
}

const BETA_MAILBOX: Mailbox = {
  database: "20eea8d1-8572-4e1e-91c8-8aa9865cd8fd",
  settings: {
    ...MAIL_LIMITS,
    EMAIL_AGENT_ENABLED: "true",
    EMAIL_HUMAN_RELAY_ENABLED: "true",
    EMAIL_AGENT_MODELS: "fake",
    // No email leaves the beta: it goes to /outbox, behind the login of Cloudflare Access.
    EMAIL_AGENT_SANDBOX: "true",
    EMAIL_AGENT_ADMIN_ADDRESS: "admin@example.com",
    RESEND_AGENT_INBOX_ID: "sandbox-agent",
    // The browser tests bring their own login.
    ACCESS_ISSUER: process.env.ACCESS_ISSUER ?? "https://kiarash-os.cloudflareaccess.com",
    ACCESS_AUDIENCE: process.env.ACCESS_AUDIENCE ?? "36fc7102e2e4a395804115adfef0a810793a780ad7a247db51056c7a1aacb1ea",
  },
  secrets: ["RESEND_API_KEY", "RESEND_WEBHOOK_SECRET", "EMAIL_AGENT_HASH_SECRET", "EMAIL_AGENT_STATE_KEY", "EMAIL_CONFIRM_SECRET"],
  cleanup: null,
}

const LIVE_MAILBOX: Mailbox = {
  database: "8176021d-e685-4c92-b08d-54d21b91cffb",
  settings: {
    ...MAIL_LIMITS,
    EMAIL_AGENT_ENABLED: "false",
    EMAIL_HUMAN_RELAY_ENABLED: "false",
    EMAIL_AGENT_MODELS: "real",
  },
  secrets: [],
  cleanup: "41 2 * * *",
}

const BETA: Target = {
  worker: "first-move-beta",
  siteUrl: "https://beta.firstmove.energy",
  noindex: true,
  mailbox: MAILBOX_ON ? BETA_MAILBOX : null,
}

const LIVE: Target = {
  worker: "first-move",
  siteUrl: "https://www.firstmove.energy",
  noindex: false,
  mailbox: MAILBOX_ON ? LIVE_MAILBOX : null,
}

/** Cloudflare builds `main` for the public site and every other branch for the beta. */
const chosen = process.env.WORKERS_CI_BRANCH === "main" ? LIVE : BETA

/** What this build is for. `SITE_URL` and `NOINDEX` override it for a local comparison. */
export const target: Target = {
  ...chosen,
  siteUrl: process.env.SITE_URL ?? chosen.siteUrl,
  noindex: process.env.NOINDEX ? process.env.NOINDEX === "true" : chosen.noindex,
}
