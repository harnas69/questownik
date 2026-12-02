import { isNetworkError } from './network'

export type RpcErrorKind =
  | 'network'
  | 'auth'
  | 'forbidden'
  | 'closed'
  | 'finished'
  | 'locked'
  | 'wrong-code'
  | 'other-point'
  | 'wrong-point'
  | 'not-found'
  | 'limit'
  | 'blocked'
  | 'conflict'
  | 'invalid'
  | 'unknown'

interface ErrorLike {
  message?: unknown
  hint?: unknown
}

const asError = (e: unknown): ErrorLike => (typeof e === 'object' && e !== null ? e : {})

const VALIDATION = /^(Punkt \d+:|Nieprawidłowy tytuł|Trasa musi)/

// Stabilny kod błędu. Funkcje w bazie zwracają go w polu hint (raise exception ... using hint).
// Dla starszych funkcji, bez hint, kod powstaje z tekstu komunikatu ("game closed" -> "game_closed").
export function rpcErrorCode(e: unknown): string | null {
  const { hint, message } = asError(e)
  if (typeof hint === 'string' && /^[a-z][a-z0-9_]*$/.test(hint)) return hint
  if (typeof message === 'string') {
    const m = message.trim().toLowerCase()
    if (/^[a-z][a-z ]*$/.test(m)) return m.replace(/ /g, '_')
  }
  return null
}

// Treść komunikatu (dla błędów walidacji z danymi, które nie mają kodu)
export function rpcMessage(e: unknown): string | null {
  const { message } = asError(e)
  return typeof message === 'string' ? message : null
}

const KIND_BY_CODE: Record<string, RpcErrorKind> = {
  account_required: 'auth',
  not_authenticated: 'auth',
  forbidden: 'forbidden',
  game_closed: 'closed',
  session_finished: 'finished',
  session_not_found: 'not-found',
  route_not_found: 'not-found',
  not_found: 'not-found',
  point_locked: 'locked',
  wrong_code: 'wrong-code',
  other_point: 'other-point',
  wrong_point: 'wrong-point',
  route_limit: 'limit',
  game_limit: 'limit',
  publish_limit: 'limit',
  report_limit: 'limit',
  publish_blocked: 'blocked',
  hidden_content: 'blocked',
  hidden: 'blocked',
  already_owned: 'conflict',
  skip_not_allowed: 'invalid',
}

// Jedyne miejsce, w którym błąd z bazy zamieniamy na rodzaj. Reszta aplikacji używa tego wyniku.
export function classifyRpcError(e: unknown): RpcErrorKind {
  if (isNetworkError(e, true)) return 'network'
  const code = rpcErrorCode(e)
  if (code !== null) {
    const kind = KIND_BY_CODE[code]
    if (kind !== undefined) return kind
    if (code.startsWith('invalid_')) return 'invalid'
  }
  const text = rpcMessage(e)
  if (text !== null && VALIDATION.test(text)) return 'invalid'
  return 'unknown'
}

export const isForbidden = (e: unknown): boolean => classifyRpcError(e) === 'forbidden'
export const isGameClosed = (e: unknown): boolean => classifyRpcError(e) === 'closed'
export const isPointLocked = (e: unknown): boolean => classifyRpcError(e) === 'locked'