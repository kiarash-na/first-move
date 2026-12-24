"use client"

import { HeadContent } from "@tanstack/react-router"
import type { ReactNode } from "react"

import { HeadTags } from "./head-tags"
import { ReloadGuard } from "./reload-guard"
import { SiteIcons } from "./site-icons"
import { usePageHead } from "./use-page-head"

const VIEWPORT = "width=device-width, initial-scale=1, viewport-fit=cover"

/**
 * The document head of a layout: the page's title, cards and links from its metadata, the icons,
 * and the styles and scripts of its route. `children` are the layout's scripts that run before
 * paint.
 */
export function PageHead({ themeColor, children }: { themeColor?: string; children?: ReactNode }) {
  const { title, tags, missing } = usePageHead()

  return (
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content={VIEWPORT} />
      <ReloadGuard />
      {themeColor ? <meta name="theme-color" content={themeColor} /> : null}
      <title>{title}</title>
      <HeadTags tags={tags} />
      {missing ? <meta name="robots" content="noindex" /> : null}
      <SiteIcons />
      <HeadContent />
      {children}
    </head>
  )
}
