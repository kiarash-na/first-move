import "@tanstack/react-start/server-only"
import type { Experimental_DecisionModel } from "ai"
import { EMAIL_LIMITS } from "@/lib/ai/documents/limits"
import { readDocument } from "@/lib/ai/documents/read-document"
import type { DocumentError } from "@/lib/ai/documents/types"
import type { Project } from "@/lib/project"
import type { ImportErrorCode } from "@/lib/storage/import"
import { sendAlert, type AlertDeps } from "../admin/alert"
import { decideAttachment, decisionCost } from "../guard/decide"
import { THRESHOLDS } from "../guard/thresholds"
import type { InboundEmail } from "../inbound/transport"
import { logEvent } from "../log"
import { addSpend } from "../store/budget"
import { clearReading, gaveUp, lastCrash, noteReading } from "./crash"

/** Characters of one document the guard checks and the extractor reads; the rest is left out. */
export const DOCUMENT_CHARS = 48_000
/** Jev judges the text in pieces this long, far below its context. */
const GUARD_PIECE = 12_000

export type SkipReason = DocumentError | "too-many" | "unsafe" | "unchecked" | "unavailable" | "no-text" | "project"

export type FileReport =
  | { name: string; status: "read" }
  | { name: string; status: "imported" }
  | { name: string; status: "skipped"; reason: SkipReason; detail?: ImportErrorCode }

export interface ReadFiles {
  documents: { name: string; text: string }[]
  /** First Move project files, validated and migrated like an import (D-13). */
  projects: { name: string; project: Project }[]
  reports: FileReport[]
}

export interface AttachmentDeps extends AlertDeps {
  decisionModel: Experimental_DecisionModel
}

/** Jev's highest P(injection) over the text's pieces; null when it gave no answer for one. */
async function injectionOf(deps: AttachmentDeps, text: string, now: number): Promise<number | null> {
  let highest = 0
  for (let start = 0; start < text.length; start += GUARD_PIECE) {
    const decision = await decideAttachment(deps.decisionModel, text.slice(start, start + GUARD_PIECE))
    if (!decision) return null
    await addSpend(deps.store, decisionCost(decision.inputTokens), now)
    highest = Math.max(highest, decision.injection)
    if (highest >= THRESHOLDS.block) break
  }
  return highest
}

/** Downloads, reads and checks one file, and adds what came of it to `out`. */
async function readFile(deps: AttachmentDeps, email: InboundEmail & { from: string }, file: InboundEmail["attachments"][number], out: ReadFiles, now: number): Promise<void> {
  const skip = (name: string, reason: SkipReason, detail?: ImportErrorCode) => void out.reports.push({ name, status: "skipped", reason, ...(detail && { detail }) })
  const name = file.name ?? "file"
  const bytes = await deps.transport.getAttachment(email.id, file.id, EMAIL_LIMITS.fileBytes)
  if (!bytes) return skip(name, file.size > EMAIL_LIMITS.fileBytes ? "too-large" : "unavailable")
  const read = await readDocument({ name, bytes }, EMAIL_LIMITS)
  if (!read.ok) return skip(read.name, read.error)
  if (read.type === "project") {
    if (!read.result.ok) return skip(read.name, "project", read.result.code)
    out.projects.push({ name: read.name, project: read.result.project })
    out.reports.push({ name: read.name, status: "imported" })
    return
  }
  const text = [...read.document.text].slice(0, DOCUMENT_CHARS).join("")
  if (!text.trim()) return skip(read.document.name, "no-text")
  // The extractor sees the file's name too, so Jev judges the name together with the text.
  const injection = await injectionOf(deps, `${read.document.name}\n${text}`, now)
  if (injection === null) return skip(read.document.name, "unchecked")
  if (injection >= THRESHOLDS.block) {
    skip(read.document.name, "unsafe")
    await sendAlert(deps, { kind: "attachment-injection", email, category: "injection", scores: { injection } }, now)
    logEvent("attachment", { status: "unsafe" })
    return
  }
  out.documents.push({ name: read.document.name, text })
  out.reports.push({ name: read.document.name, status: "read" })
}

/**
 * Reads an email's attachments (PLAN-AGENT-07 step 8, phase 06 step 9): at most five files,
 * signature images ignored; each downloaded within the size cap, read by `lib/ai/documents`
 * (type from the bytes, zip-bomb and sheet guards), and its name and text judged by Jev for instructions.
 * A file that tries to instruct the assistant is skipped and the admin is told, without a strike:
 * people forward documents they did not write. A `.firstmove.json` file is imported, not read.
 * When runs died on a file, it is skipped as too large, and the ones after it as unchecked.
 */
export async function readAttachments(deps: AttachmentDeps, email: InboundEmail & { from: string }, now: number): Promise<ReadFiles> {
  const out: ReadFiles = { documents: [], projects: [], reports: [] }
  const files = email.attachments.filter((file) => !file.inline)
  const crash = await lastCrash(deps.store, email.id)
  if (crash) logEvent("attachment", { status: "crashed", file: crash.file, times: crash.times })
  try {
    for (const [index, file] of files.entries()) {
      const lost = gaveUp(crash) && index >= crash.file
      if (index >= EMAIL_LIMITS.files) out.reports.push({ name: file.name ?? "file", status: "skipped", reason: "too-many" })
      else if (lost) out.reports.push({ name: file.name ?? "file", status: "skipped", reason: index === crash.file ? "zip-bomb" : "unchecked" })
      else {
        if (!gaveUp(crash)) await noteReading(deps.store, email.id, index, crash)
        await readFile(deps, email, file, out, now)
      }
    }
  } finally {
    // A run that gave up keeps the note: should the reply fail, the next one does not start over.
    if (files.length > 0 && !gaveUp(crash)) await clearReading(deps.store, email.id)
  }
  return out
}
