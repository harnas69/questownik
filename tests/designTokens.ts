import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { contrastRatio } from '../src/lib/contrast'

const stylesDir = fileURLToPath(new URL('../src/styles/', import.meta.url))
const read = (f: string) => readFileSync(join(stylesDir, f), 'utf8')
const allCss = readdirSync(stylesDir)
  .filter((f) => f.endsWith('.css'))
  .map(read)
  .join('\n')
const tokensCss = read('tokens.css')

function declarations(block: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of block.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) {
    if (m[1] && m[2]) out[m[1]] = m[2].trim()
  }
  return out
}

function tokens(selector: string): Record<string, string> {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`${esc}\\s*\\{([^}]*)\\}`, 'g')
  let merged: Record<string, string> = {}
  for (const m of tokensCss.matchAll(re)) merged = { ...merged, ...declarations(m[1] ?? '') }
  return merged
}

const light = tokens(':root')
const dark = { ...light, ...tokens(':root[data-theme="dark"]') }

describe.each([
  ['jasny', light],
  ['ciemny', dark],
] as const)('motyw %s', (_name, t) => {
  it('definiuje tokeny kontrastu jako kolory #rrggbb', () => {
    for (const k of ['--control-border', '--placeholder', '--bg', '--surface', '--surface-2']) {
      expect(t[k], k).toMatch(/^#[0-9a-f]{6}$/i)
    }
  })

  it('ramka kontrolek ma co najmniej 3:1 względem tła i powierzchni (WCAG 1.4.11)', () => {
    for (const bg of ['--bg', '--surface', '--surface-2']) {
      expect(
        contrastRatio(t['--control-border'] ?? '', t[bg] ?? ''),
        `--control-border na ${bg}`
      ).toBeGreaterThanOrEqual(3)
    }
  })

  it('tekst zastępczy ma co najmniej 4,5:1 (WCAG 1.4.3)', () => {
    for (const bg of ['--bg', '--surface', '--surface-2']) {
      expect(
        contrastRatio(t['--placeholder'] ?? '', t[bg] ?? ''),
        `--placeholder na ${bg}`
      ).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('motyw ciemny', () => {
  it('jest zdefiniowany jednym blokiem, bez kopii w @media', () => {
    expect(allCss).not.toMatch(/prefers-color-scheme\s*:\s*dark/)
    expect(allCss.match(/:root\[data-theme="dark"\]\s*\{/g)).toHaveLength(1)
  })
})

describe('tekst zastępczy', () => {
  it('żadna reguła ::placeholder nie obniża przezroczystości', () => {
    for (const m of allCss.matchAll(/::placeholder[^{]*\{([^}]*)\}/g)) {
      const op = /opacity\s*:\s*([\d.]+)/.exec(m[1] ?? '')
      if (op) expect(Number(op[1]), m[0]).toBe(1)
    }
  })
})