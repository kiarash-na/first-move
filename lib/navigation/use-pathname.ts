import { useMatches } from "@tanstack/react-router"

/** The path of the page on screen, without a slash at the end: `/en/dashboard/overview`. */
export function usePathname(): string {
  return useMatches({ select: (matches) => (matches.at(-1)?.pathname ?? "/").replace(/(?<=.)\/+$/, "") })
}
