/**
 * Status and message of the error a failed content query turns into. The
 * message is what tells a content failure apart from any other 503.
 */
export const CONTENT_UNAVAILABLE = {
  statusCode: 503,
  statusMessage: 'Content unavailable'
} as const

/**
 * Wraps every method of a repository so that a failure, whether a synchronous
 * throw or a rejected promise, surfaces as `toError(cause)`.
 */
export function mapRepositoryFailures<T extends object>(
  repository: T,
  toError: (cause: unknown) => unknown
): T {
  const wrapped: Record<string, unknown> = {}
  for (const [name, value] of Object.entries(repository)) {
    if (typeof value !== 'function') {
      wrapped[name] = value
      continue
    }
    wrapped[name] = (...args: unknown[]) => {
      let result: unknown
      try {
        result = value.apply(repository, args)
      } catch (cause) {
        throw toError(cause)
      }
      if (result instanceof Promise) {
        return result.catch((cause: unknown) => {
          throw toError(cause)
        })
      }
      return result
    }
  }
  return wrapped as T
}

/** Whether a payload error is a failed content query. */
export function isContentUnavailable(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const { statusCode, statusMessage } = error as { statusCode?: unknown, statusMessage?: unknown }
  return statusCode === CONTENT_UNAVAILABLE.statusCode
    && statusMessage === CONTENT_UNAVAILABLE.statusMessage
}
