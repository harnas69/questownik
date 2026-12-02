import { describe, it, expect } from 'vitest'
import {
  classifyRpcError,
  isForbidden,
  isGameClosed,
  isPointLocked,
  rpcErrorCode,
} from './rpcError'

const pg = (message: string, hint?: string) => ({ message, hint, code: 'P0001' })

describe('rpcErrorCode', () => {
  it('woli stabilny kod z hint niż tekst komunikatu', () => {
    expect(rpcErrorCode(pg('Gra zakończona', 'game_closed'))).toBe('game_closed')
  })

  it('bez hint zamienia znany tekst na kod (starsze funkcje w bazie)', () => {
    expect(rpcErrorCode(pg('game closed'))).toBe('game_closed')
    expect(rpcErrorCode(pg('  Account required '))).toBe('account_required')
  })

  it('komunikaty z danymi i obcymi znakami nie mają kodu', () => {
    expect(rpcErrorCode(pg('Punkt 3: nieprawidłowy promień'))).toBeNull()
    expect(rpcErrorCode(null)).toBeNull()
    expect(rpcErrorCode('tekst')).toBeNull()
  })
})

describe('classifyRpcError', () => {
  it('rozpoznaje błędy po hint i po tekście tak samo', () => {
    expect(classifyRpcError(pg('x', 'game_closed'))).toBe('closed')
    expect(classifyRpcError(pg('game closed'))).toBe('closed')
    expect(classifyRpcError(pg('session finished'))).toBe('finished')
    expect(classifyRpcError(pg('forbidden'))).toBe('forbidden')
    expect(classifyRpcError(pg('point locked'))).toBe('locked')
    expect(classifyRpcError(pg('wrong code'))).toBe('wrong-code')
    expect(classifyRpcError(pg('other point'))).toBe('other-point')
    expect(classifyRpcError(pg('account required'))).toBe('auth')
    expect(classifyRpcError(pg('route limit'))).toBe('limit')
    expect(classifyRpcError(pg('publish blocked'))).toBe('blocked')
    expect(classifyRpcError(pg('already owned'))).toBe('conflict')
  })

  it('każdy kod invalid_* to błąd danych wejściowych', () => {
    expect(classifyRpcError(pg('x', 'invalid_author'))).toBe('invalid')
    expect(classifyRpcError(pg('Punkt 2: nieprawidłowy promień'))).toBe('invalid')
    expect(classifyRpcError(pg('Nieprawidłowy tytuł trasy'))).toBe('invalid')
  })

  it('brak sieci to osobny rodzaj', () => {
    expect(classifyRpcError(new TypeError('Failed to fetch'))).toBe('network')
  })

  it('nieznane błędy to unknown', () => {
    expect(classifyRpcError(pg('boom'))).toBe('unknown')
    expect(classifyRpcError(undefined)).toBe('unknown')
  })
})

describe('skróty', () => {
  it('są zbudowane na jednej funkcji klasyfikującej', () => {
    expect(isForbidden(pg('forbidden'))).toBe(true)
    expect(isForbidden(pg('game closed'))).toBe(false)
    expect(isGameClosed(pg('x', 'game_closed'))).toBe(true)
    expect(isPointLocked(pg('point locked'))).toBe(true)
  })
})