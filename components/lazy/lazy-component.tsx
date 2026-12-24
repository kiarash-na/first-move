"use client"

import { lazy, Suspense, type ComponentType, type ReactNode } from "react"

/**
 * A component in a file of its own, loaded when it first shows, so it stays out of the page's
 * first load. `loading` stands in its place until then.
 */
export function lazyComponent<Props extends object>(load: () => Promise<{ default: ComponentType<Props> }>, loading: () => ReactNode) {
  const Content = lazy(load) as unknown as ComponentType<Props>

  return function LazyComponent(props: Props) {
    return (
      <Suspense fallback={loading()}>
        <Content {...props} />
      </Suspense>
    )
  }
}
