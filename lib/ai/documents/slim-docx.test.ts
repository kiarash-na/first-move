// @vitest-environment node
import { describe, expect, it } from "vitest"
import { readDocx } from "./docx"
import { slimDocxXml } from "./slim-docx"
import { makeWordPart } from "./test-utils/office"

const FONT = '<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:b/><w:sz w:val="22"/></w:rPr>'
const run = (text: string, properties = FONT) => `<w:r w:rsidR="00A1B2C3" w:rsidRPr="00D4E5F6">${properties}<w:t xml:space="preserve">${text}</w:t></w:r>`
const paragraph = (content: string, properties = '<w:pPr><w:pStyle w:val="Heading1"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:jc w:val="both"/><w:rPr><w:b/></w:rPr></w:pPr>') =>
  `<w:p w14:paraId="1F2E3D4C" w:rsidR="00A1B2C3" w:rsidRDefault="00A1B2C3">${properties}${content}</w:p>`

/** What Word writes, and the cases where a careless cut would change the text. */
const CASES: Record<string, string> = {
  "formatted runs": paragraph(run("Our ") + run("village ") + run("has 42 &amp; more")),
  "proofing and page marks": paragraph(`${run("Wärme")}<w:proofErr w:type="spellStart"/>${run("netz")}<w:proofErr w:type="spellEnd"/><w:r><w:lastRenderedPageBreak/><w:t>next</w:t></w:r>`),
  "tabs, breaks, special hyphens": paragraph(`<w:r><w:t>a</w:t><w:tab/><w:t>b</w:t><w:br/><w:t>c</w:t><w:noBreakHyphen/><w:softHyphen/><w:t>d</w:t></w:r>`),
  "a deleted paragraph mark joins two paragraphs": paragraph(run("one "), '<w:pPr><w:rPr><w:del w:id="1" w:author="Maya"/></w:rPr></w:pPr>') + paragraph(run("two")),
  "deleted and inserted text": paragraph(`<w:del w:id="2"><w:r><w:delText>gone</w:delText></w:r></w:del><w:ins w:id="3">${run("new")}</w:ins>${run(" old")}`),
  "tracked formatting": paragraph(run("changed", '<w:rPr><w:b/><w:rPrChange w:id="4"><w:rPr><w:i/></w:rPr></w:rPrChange></w:rPr>') + run(" text")),
  "a table": `<w:tbl><w:tblPr><w:tblW w:w="0"/></w:tblPr><w:tr w:rsidR="00A1B2C3"><w:tc><w:tcPr><w:tcW w:w="1"/></w:tcPr>${paragraph(run("Buildings"))}</w:tc><w:tc>${paragraph(run("42"))}</w:tc></w:tr></w:tbl>`,
  "merged and deleted table rows": `<w:tbl><w:tblGrid><w:gridCol w:w="1"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="1"/><w:vMerge w:val="restart"/></w:tcPr>${paragraph(run("tall"))}</w:tc><w:tc><w:tcPr><w:gridSpan w:val="2"/></w:tcPr>${paragraph(run("wide"))}</w:tc></w:tr><w:tr><w:trPr><w:trHeight w:val="300"/></w:trPr><w:tc><w:tcPr><w:vMerge/></w:tcPr>${paragraph(run("hidden"))}</w:tc><w:tc>${paragraph(run("below"))}</w:tc></w:tr><w:tr><w:trPr><w:del w:id="5"/></w:trPr><w:tc>${paragraph(run("gone"))}</w:tc></w:tr></w:tbl>`,
  "sections": `${paragraph("", '<w:pPr><w:sectPr w:rsidR="00A1B2C3"><w:headerReference w:type="default" r:id="rId8" xmlns:r="r"/><w:pgSz w:w="11906"/><w:pgBorders><w:top w:val="single"/></w:pgBorders></w:sectPr></w:pPr>')}${paragraph(run("next section"))}<w:sectPr><w:pgSz w:w="11906"/></w:sectPr>`,
  "a link and a field": paragraph(`<w:hyperlink w:anchor="x">${run("link")}</w:hyperlink><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>${run("7")}<w:r><w:fldChar w:fldCharType="end"/></w:r>`),
  "empty paragraphs": `<w:p w:rsidR="00A1B2C3"/>${paragraph("")}${paragraph(run("end"))}`,
  "text that looks like markup": paragraph(run('w:rsidR="00A1" &lt;w:rPr&gt;')),
}

describe("slimDocxXml", () => {
  it.each(Object.entries(CASES))("keeps the raw text: %s", async (_, body) => {
    const slim = slimDocxXml(body)
    expect(slim.length).toBeLessThanOrEqual(body.length)
    const [before, after] = await Promise.all([body, slim].map(async (part) => readDocx(await makeWordPart(part))))
    expect(before).toMatchObject({ ok: true, text: expect.stringMatching(/\w/) as string })
    expect(after).toEqual(before)
  })

  it("leaves one run of text where Word wrote three", () => {
    expect(slimDocxXml(CASES["formatted runs"])).toBe('<w:p><w:r><w:t xml:space="preserve">Our village has 42 &amp; more</w:t></w:r></w:p>')
  })

  it("leaves other XML alone", () => {
    expect(slimDocxXml("<x:p><x:rPr><x:b/></x:rPr></x:p>")).toBe("<x:p><x:rPr><x:b/></x:rPr></x:p>")
  })
})
