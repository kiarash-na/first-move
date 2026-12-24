import type { HeadTag } from "@/lib/seo/head"

/** The `<meta>` and `<link>` tags of a resolved page head. */
export function HeadTags({ tags }: { tags: readonly HeadTag[] }) {
  return tags.map((entry) => {
    if (entry.tag === "link") {
      const { tag: Tag, ...link } = entry
      return <Tag key={`${link.rel}:${link.hrefLang ?? ""}`} {...link} />
    }
    const { tag: Tag, ...meta } = entry
    return <Tag key={meta.name ?? meta.property} {...meta} />
  })
}
