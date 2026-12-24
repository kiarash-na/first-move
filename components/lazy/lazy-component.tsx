"use client"

import { lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from "react"

/**
 * A component in a file of its own, loaded when it first shows, so it stays out of the page's
 * first load. `loading` stands in its place until then, and also while the file cannot be had: one
 * missing part must not take the page down.
 *
 * A file that failed is asked for a second time at once, because the first request can be one that
 * began before anybody needed the part (`lib/navigation/load-ahead.ts`); only this second one may
 * reload the page after an update of the site (`reload-guard.ts`). Without a connection the part
 * comes when the browser is online again, or the next time it shows.
 */
export function lazyComponent<Props extends object>(load: () => Promise<{ default: ComponentType<Props> }>, loading: () => ReactNode) {
  let failed = false
  const start = () =>
    lazy(() =>
      load()
        .catch(load)
        .catch(() => {
          failed = true
          return { default: loading as ComponentType<Props> }
        }),
    ) as unknown as ComponentType<Props>
  let latest = start()

  return function LazyComponent(props: Props) {
    const [Content, setContent] = useState(() => latest)

    useEffect(() => {
      const retry = () => {
        if (failed) {
          failed = false
          latest = start()
        }
        setContent(() => latest)
      }
      retry()
      window.addEventListener("online", retry)
      return () => window.removeEventListener("online", retry)
    }, [])

    return (
      <Suspense fallback={loading()}>
        <Content {...props} />
      </Suspense>
    )
  }
}
