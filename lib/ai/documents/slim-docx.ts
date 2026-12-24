/** What decides whether text counts, and so stays: tracked changes and merged table cells. */
const KEPT = String.raw`(?!(?:del|ins|vMerge|gridSpan)\b|move)`
/** An element without content that only formats. */
const FLAT = String.raw`<w:${KEPT}\w+(?: [^<>]*)?\/>`
/** Formatting of a run, paragraph, table or section, up to one level deep; anything more unusual stays as it is. */
const FORMATTING = new RegExp(String.raw`<w:(rPr|pPr|tblPr|tblPrEx|tblGrid|trPr|tcPr|sectPr)(?: [^<>]*)?>(?:${FLAT}|<w:${KEPT}(\w+)>(?:${FLAT})*<\/w:\2>)*<\/w:\1>`, "g")
const MARKS = /<w:(?:proofErr|lastRenderedPageBreak|bookmarkStart|bookmarkEnd)(?: [^<>]*)?\/>/g
const ATTRIBUTES = /<w:(p|r|tr)(?: [\w:]+="[^"<>]*")+(\/?)>/g
/** The end of one run's text and the start of the next: together they are one text. */
const SEAM = /<\/w:t><\/w:r><w:r><w:t(?: xml:space="preserve")?>/g
const PARAGRAPH_END = "</w:p>"

/**
 * Takes out of a Word part (`word/document.xml`) what only formats the text. Word writes a
 * formatted run for every few words; the parser would build three trees of all of it and need
 * more than the 128 MB of a Worker for 3 MB of XML. The raw text stays the same. Works paragraph
 * by paragraph, so the whole part is never copied.
 */
export function slimDocxXml(xml: string): string {
  const out: string[] = []
  for (let start = 0; start < xml.length; ) {
    const next = xml.indexOf(PARAGRAPH_END, start)
    const end = next < 0 ? xml.length : next + PARAGRAPH_END.length
    out.push(xml.slice(start, end).replace(FORMATTING, "").replace(MARKS, "").replace(ATTRIBUTES, "<w:$1$2>").replace(SEAM, ""))
    start = end
  }
  return out.join("")
}
