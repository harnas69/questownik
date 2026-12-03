import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const srcDir = fileURLToPath(new URL('../src/', import.meta.url))
const files = (readdirSync(srcDir, { recursive: true }) as string[]).filter(
  (f) => /\.(ts|tsx)$/.test(f) && !/\.test\.tsx?$/.test(f) && f.replace(/\\/g, '/') !== 'lib/log.ts'
)

describe('zgłaszanie błędów', () => {
  it('kod aplikacji używa logError zamiast console.error', () => {
    const offenders = files.filter((f) => readFileSync(join(srcDir, f), 'utf8').includes('console.error('))
    expect(offenders, `Użyj logError z src/lib/log.ts:\n${offenders.join('\n')}`).toEqual([])
  })
})