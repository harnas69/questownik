import { describe, it, expect } from 'vitest'
import { unlockMessage } from './unlockMessage'

describe('unlockMessage', () => {
  it('opisuje najczęstsze przypadki', () => {
    expect(unlockMessage('wrong-code', 0)).toContain('Nieprawidłowy kod')
    expect(unlockMessage('other-point', 1)).toContain('punktu 2')
    expect(unlockMessage('closed', 0)).toContain('zakończył')
    expect(unlockMessage('finished', 0)).toContain('zakończył')
    expect(unlockMessage('network', 0)).toContain('Brak połączenia')
  })

  it('nieznany błąd nie udaje braku sieci', () => {
    const msg = unlockMessage('unknown', 0)
    expect(msg).not.toContain('Brak połączenia')
    expect(msg).toContain('Nie udało się')
  })
})