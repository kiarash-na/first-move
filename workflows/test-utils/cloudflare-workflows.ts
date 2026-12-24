/** `cloudflare:workflows` for tests: the error that ends a run at once. */
export class NonRetryableError extends Error {
  constructor(message: string, name = "NonRetryableError") {
    super(message)
    this.name = name
  }
}
