import "@tanstack/react-start/server-only"
import type { D1Database } from "@cloudflare/workers-types"
import { splitValue } from "./split-value"
import type { MailStore } from "./store"

/** One row holds a value, or a part of one that is too large for a single row. */
const TABLE = `CREATE TABLE IF NOT EXISTS mail (
  key TEXT NOT NULL,
  part INTEGER NOT NULL,
  value TEXT NOT NULL,
  expires_at INTEGER,
  PRIMARY KEY (key, part)
) WITHOUT ROWID`
const INDEX = "CREATE INDEX IF NOT EXISTS mail_expires_at ON mail (expires_at) WHERE expires_at IS NOT NULL"

/** A row that has not expired; `?1` is always the current time. */
const LIVE = "(mail.expires_at IS NULL OR mail.expires_at > ?1)"

const created = new WeakSet<D1Database>()

/**
 * Creates the table on the first use of a database, so there is nothing to set up by hand.
 * Requests share only that it is done: a Worker may not wait for a promise of another request.
 */
async function ready(db: D1Database): Promise<void> {
  if (created.has(db)) return
  await db.batch([db.prepare(TABLE), db.prepare(INDEX)])
  created.add(db)
}

/**
 * The store contract on Cloudflare D1. An expired row counts as missing until it is written again
 * or `deleteExpired` removes it. Whatever must happen exactly once (`set` with `ifAbsent`,
 * `getdel`, `compareAndDelete`, `incr`) is one statement: D1 runs one at a time.
 */
export function createD1Store(db: D1Database, { now = () => Date.now() }: { now?: () => number } = {}): MailStore {
  const run = async <Row>(sql: string, ...values: (string | number | null)[]) => {
    await ready(db)
    return db.prepare(sql).bind(now(), ...values).run<Row>()
  }
  const expiry = (ttlMs?: number) => (ttlMs === undefined ? null : now() + ttlMs)
  const join = (rows: { part: number; value: string }[]) =>
    rows.length === 0
      ? null
      : rows
          .sort((a, b) => a.part - b.part)
          .map((row) => row.value)
          .join("")

  return {
    async get(key) {
      const { results } = await run<{ part: number; value: string }>(`SELECT part, value FROM mail WHERE key = ?2 AND ${LIVE}`, key)
      return join(results)
    },
    async set(key, value, { ttlMs, ifAbsent = false } = {}) {
      const parts = splitValue(value)
      if (ifAbsent) {
        if (parts.length > 1) throw new Error("A value this large cannot be written with ifAbsent")
        const { meta } = await run(
          `INSERT INTO mail (key, part, value, expires_at) VALUES (?2, 0, ?3, ?4)
           ON CONFLICT (key, part) DO UPDATE SET value = excluded.value, expires_at = excluded.expires_at WHERE NOT ${LIVE}`,
          key,
          value,
          expiry(ttlMs),
        )
        return meta.changes > 0
      }
      await ready(db)
      const insert = db.prepare("INSERT INTO mail (key, part, value, expires_at) VALUES (?1, ?2, ?3, ?4)")
      const expiresAt = expiry(ttlMs)
      await db.batch([db.prepare("DELETE FROM mail WHERE key = ?1").bind(key), ...parts.map((part, index) => insert.bind(key, index, part, expiresAt))])
      return true
    },
    async getdel(key) {
      const { results } = await run<{ part: number; value: string }>(`DELETE FROM mail WHERE key = ?2 AND ${LIVE} RETURNING part, value`, key)
      return join(results)
    },
    async compareAndDelete(key, expected) {
      const { meta } = await run(`DELETE FROM mail WHERE key = ?2 AND part = 0 AND value = ?3 AND ${LIVE}`, key, expected)
      return meta.changes > 0
    },
    async del(key) {
      await ready(db)
      await db.prepare("DELETE FROM mail WHERE key = ?1").bind(key).run()
    },
    async incr(key, ttlMs, by = 1) {
      const { results } = await run<{ value: string }>(
        `INSERT INTO mail (key, part, value, expires_at) VALUES (?2, 0, CAST(?3 AS INTEGER), ?4)
         ON CONFLICT (key, part) DO UPDATE SET
           value = CASE WHEN ${LIVE} THEN CAST(mail.value AS INTEGER) + CAST(?3 AS INTEGER) ELSE excluded.value END,
           expires_at = CASE WHEN ${LIVE} THEN mail.expires_at ELSE excluded.expires_at END
         RETURNING value`,
        key,
        by,
        expiry(ttlMs),
      )
      return Number(results[0].value)
    },
    async expire(key, ttlMs) {
      await run(`UPDATE mail SET expires_at = ?3 WHERE key = ?2 AND ${LIVE}`, key, expiry(ttlMs))
    },
  }
}

/** Removes every expired row for good; the daily cron of the public site runs it. Returns how many. */
export async function deleteExpired(db: D1Database, now: number): Promise<number> {
  await ready(db)
  const { meta } = await db.prepare("DELETE FROM mail WHERE expires_at <= ?1").bind(now).run()
  return meta.changes
}
