/** The path of an internal address, without its query and hash. */
export function pathOf(href: string): string {
  return href.split(/[?#]/, 1)[0]
}
