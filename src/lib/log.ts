export type ErrorReporter = (
  context: string,
  error: unknown,
  extra?: Record<string, unknown>
) => void

let reporter: ErrorReporter | null = null

// Jedyny punkt zgłaszania błędów aplikacji. Na razie konsola. Tu można podpiąć Sentry:
//   import * as Sentry from '@sentry/react'
//   Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN })
//   setErrorReporter((context, error, extra) =>
//     Sentry.captureException(error, { tags: { context }, extra }))
// Przed podpięciem uzupełnij politykę prywatności (dane trafiają do zewnętrznej usługi).
export function setErrorReporter(next: ErrorReporter | null) {
  reporter = next
}

export function logError(context: string, error: unknown, extra?: Record<string, unknown>): void {
  console.error(`[${context}]`, error, ...(extra ? [extra] : []))
  try {
    reporter?.(context, error, extra)
  } catch {
    // zgłaszanie błędów nie może samo psuć aplikacji
  }
}