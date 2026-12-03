import { afterEach, describe, expect, it, vi } from 'vitest'
import { logError, setErrorReporter } from './log'

afterEach(() => {
  setErrorReporter(null)
  vi.restoreAllMocks()
})

describe('logError', () => {
  it('wypisuje kontekst i błąd do konsoli', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const err = new Error('x')
    logError('pages/PlayPage', err)
    expect(spy).toHaveBeenCalledWith('[pages/PlayPage]', err)
  })

  it('przekazuje błąd i dodatkowe dane do podpiętego raportera', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const reporter = vi.fn()
    setErrorReporter(reporter)
    const err = new Error('x')
    logError('lib/gameApi', err, { code: 'ABC123' })
    expect(reporter).toHaveBeenCalledWith('lib/gameApi', err, { code: 'ABC123' })
  })

  it('błąd raportera nie przerywa działania aplikacji', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    setErrorReporter(() => {
      throw new Error('sentry nie działa')
    })
    expect(() => logError('x', new Error('y'))).not.toThrow()
  })
})