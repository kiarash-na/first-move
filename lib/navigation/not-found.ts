import { notFound as routerNotFound } from "@tanstack/react-router"

/** Stops loading a page and answers with the 404 page of its group. */
export function notFound(): never {
  throw routerNotFound()
}
