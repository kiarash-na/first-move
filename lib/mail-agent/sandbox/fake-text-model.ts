import "@tanstack/react-start/server-only"
import { NO_USAGE, type StructuredRequest, type StructuredResult, type TextModel } from "../text/model"

const ASKED = /^(\d+)\. .* → (.+)$/gm
const NUMBERED = /^\s*(\d+)\s*[:.)]\s*(.+?)\s*$/gm
const NAMED = /^\s*([A-Za-z][\w.[\]-]*)\s*=\s*(.+?)\s*$/gm
const EXCERPT = /^\[([^\]\s]+)\] .*\n(.+)$/m
const WORDS = 40

/** "35 %" and "3,5" as numbers, anything else as it is written. */
function valueOf(text: string): string | number {
  const number = /^(-?\d+(?:[.,]\d+)?)\s*%?$/.exec(text)
  return number ? Number(number[1].replace(",", ".")) : text
}

/** The values of lines such as `3: 120` (the asked question with that number) and `field.id = 120`. */
function extraction({ system, user }: StructuredRequest<unknown>) {
  const asked = new Map([...system.matchAll(ASKED)].map(([, number, fields]) => [number, fields.split(", ")]))
  const numbered = [...user.matchAll(NUMBERED)].flatMap(([line, number, answer]) => {
    const fields = asked.get(number) ?? []
    return answer.split(/;\s*/).flatMap((part, index) => (fields[index] ? [{ field: fields[index], value: valueOf(part), quote: line.trim() }] : []))
  })
  const named = [...user.matchAll(NAMED)].map(([line, field, value]) => ({ field, value: valueOf(value), quote: line.trim() }))
  return { values: [...numbered, ...named], unclear: [] }
}

/** The start of the best excerpt, marked as a test answer. */
function answer({ system }: StructuredRequest<unknown>) {
  const [, page, text] = EXCERPT.exec(system) ?? []
  if (!page) return { covered: false, answer: "", page: null }
  return { covered: true, answer: `Test answer, no model asked: ${text.split(/\s+/).slice(0, WORDS).join(" ")}`, page }
}

/**
 * Stands in for Claude where no model may be asked (`EMAIL_AGENT_MODELS=fake`): it reads values
 * only from plain `number: value` and `field = value` lines, and answers a question with the start
 * of the page that was found for it.
 */
export function fakeTextModel(): TextModel {
  return {
    modelId: "fake/text",
    async structured<T>(request: StructuredRequest<T>): Promise<StructuredResult<T>> {
      const value = request.system.includes("Email rules:") ? extraction(request as StructuredRequest<unknown>) : answer(request as StructuredRequest<unknown>)
      const parsed = request.schema.safeParse(value)
      return parsed.success ? { ok: true, value: parsed.data, usage: NO_USAGE } : { ok: false, reason: "invalid", usage: NO_USAGE }
    },
  }
}
