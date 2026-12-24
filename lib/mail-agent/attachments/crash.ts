import "@tanstack/react-start/server-only"
import { keys, TTL } from "../store/keys"
import type { MailStore } from "../store/store"

/** A run that reads files may die on one: a file can need more than the memory of a Worker, and that ends the run without an error to catch. */
export interface Crash {
  /** The place of the file that was being read. */
  file: number
  /** How many runs died while reading this email's files. */
  times: number
}

/** After this many deaths the files are left alone, so the sender gets an answer instead of silence. */
const MAX_CRASHES = 2

const RECORD = /^(\d+):(\d+)$/

/** What the run before this one was doing when it died; null when none did. */
export async function lastCrash(store: MailStore, emailId: string): Promise<Crash | null> {
  const match = RECORD.exec((await store.get(keys.reading(emailId))) ?? "")
  return match && { file: Number(match[1]), times: Number(match[2]) }
}

/** Notes which file is read next. Whoever finds this note later knows that the run died there. */
export async function noteReading(store: MailStore, emailId: string, file: number, before: Crash | null): Promise<void> {
  await store.set(keys.reading(emailId), `${file}:${(before?.times ?? 0) + 1}`, { ttlMs: TTL.reading })
}

/** All files were read, or failed with an error that was caught: no run died. */
export async function clearReading(store: MailStore, emailId: string): Promise<void> {
  await store.del(keys.reading(emailId))
}

export const gaveUp = (crash: Crash | null): crash is Crash => crash !== null && crash.times >= MAX_CRASHES
