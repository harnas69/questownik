import { describe, it, expect } from 'vitest'
import { routeFileName } from './routeFile'

describe('routeFileName', () => {
  it('zamienia tytuł na nazwę pliku', () => {
    expect(routeFileName('Trasa 1!')).toBe('trasa-1.json')
    expect(routeFileName('  Spacer po Kaliszu  ')).toBe('spacer-po-kaliszu.json')
  })

  it('przy pustym albo samych znakach spoza ASCII używa nazwy domyślnej', () => {
    expect(routeFileName('')).toBe('trasa.json')
    expect(routeFileName('Żółć')).toBe('trasa.json')
  })
})