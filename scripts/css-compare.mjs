// Porównuje końcowe (po kaskadzie) deklaracje starego index.css z nowymi plikami CSS.
// Użycie: node scripts/css-compare.mjs index.css.bak src/styles/tokens.css src/styles/base.css ...
// Bez zależności: własny, niewielki parser. Nie zastępuje przeglądu wyglądu w przeglądarce.
import { readFileSync } from 'node:fs'

// Różnice, które są zamierzone w tym refaktorze
const IGNORE_PROPS = { ':root': ['color-scheme'], '.library-search': ['max-width'] }
const EXPECTED_ONLY_OLD = new Set([
  '@media (prefers-color-scheme: dark) | :root:not([data-theme="light"])',
  ':root[data-theme="light"]',
  '.ranking table',
  '.ranking th',
  '.ranking td',
  '.ranking tr.top td',
  '.ranking tbody tr:last-child td',
  '.ranking.projector table',
  '.point-form fieldset > div',
  '.point-form fieldset > div input:not([type="radio"])',
])
const EXPECTED_ONLY_NEW = new Set(['.point-form fieldset > .row'])

const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const squash = (s) => s.replace(/\s+/g, ' ').trim()

// Znajduje pierwszy znak `targets` poza nawiasami i cudzysłowami
function scan(text, from, targets) {
  let depth = 0
  let quote = null
  for (let i = from; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = null
      continue
    }
    if (c === '"' || c === "'") quote = c
    else if (c === '(' || c === '[') depth++
    else if (c === ')' || c === ']') depth--
    else if (depth <= 0 && targets.includes(c)) return i
  }
  return -1
}

function matchingBrace(text, open) {
  let depth = 0
  let quote = null
  for (let i = open; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = null
      continue
    }
    if (c === '"' || c === "'") quote = c
    else if (c === '{') depth++
    else if (c === '}' && --depth === 0) return i
  }
  throw new Error('Niezamknięty nawias klamrowy w CSS')
}

function splitTop(text, sep) {
  const out = []
  let from = 0
  for (;;) {
    const i = scan(text, from, sep)
    if (i === -1) break
    out.push(text.slice(from, i))
    from = i + 1
  }
  out.push(text.slice(from))
  return out
}

function normValue(v) {
  return squash(v).replace(/\s*,\s*/g, ',').replace(/\s*\/\s*/g, '/')
}

function parseDecls(body) {
  const map = new Map()
  for (const part of splitTop(body, ';')) {
    const i = part.indexOf(':')
    if (i === -1) continue
    const prop = part.slice(0, i).trim().toLowerCase()
    const value = normValue(part.slice(i + 1))
    if (prop) map.set(prop, value) // późniejsza deklaracja wygrywa
  }
  return map
}

function parse(css, ctx, out, counts) {
  const text = strip(css)
  let i = 0
  while (i < text.length) {
    while (i < text.length && /\s/.test(text[i])) i++
    if (i >= text.length) break
    const end = scan(text, i, ['{', ';'])
    if (end === -1) break
    const prelude = squash(text.slice(i, end))
    if (text[end] === ';') {
      i = end + 1
      continue
    }
    const close = matchingBrace(text, end)
    const body = text.slice(end + 1, close)
    i = close + 1
    if (prelude.startsWith('@') && !prelude.startsWith('@font-face')) {
      parse(body, [...ctx, squash(prelude)], out, counts)
      continue
    }
    for (const raw of splitTop(prelude, ',')) {
      const sel = squash(raw)
      if (!sel) continue
      const key = [...ctx, sel].join(' | ')
      const merged = out.get(key) ?? new Map()
      for (const [p, v] of parseDecls(body)) {
        const id = `${key}\u0000${p}`
        counts?.set(id, (counts.get(id) ?? 0) + 1)
        merged.set(p, v)
      }
      out.set(key, merged)
    }
  }
}

// border: 1px solid X + border-color: Y  =>  border: 1px solid Y
function normalizeBorder(decls) {
  const b = decls.get('border')
  const bc = decls.get('border-color')
  if (b && bc) {
    const m = /^(\S+)\s+(\S+)\s+(.+)$/.exec(b)
    if (m) {
      decls.set('border', `${m[1]} ${m[2]} ${bc}`)
      decls.delete('border-color')
    }
  }
}

function load(paths, counts) {
  const out = new Map()
  for (const p of paths) parse(readFileSync(p, 'utf8'), [], out, counts)
  for (const decls of out.values()) normalizeBorder(decls)
  return out
}

const [, , oldPath, ...newPaths] = process.argv
if (!oldPath || newPaths.length === 0) {
  console.error('Użycie: node scripts/css-compare.mjs <stary.css> <nowy1.css> [nowy2.css ...]')
  process.exit(2)
}

const oldMap = load([oldPath])
const counts = new Map()
const newMap = load(newPaths, counts)
const unexpected = []
const expected = []

for (const [id, n] of counts) {
  if (n > 1) {
    const [key, prop] = id.split('\u0000')
    unexpected.push(`właściwość ${prop} ustawiona w ${n} regułach dla: ${key}`)
  }
}
for (const key of oldMap.keys()) {
  if (!newMap.has(key)) {
    ;(EXPECTED_ONLY_OLD.has(key) ? expected : unexpected).push(`tylko w starym: ${key}`)
  }
}
for (const key of newMap.keys()) {
  if (!oldMap.has(key)) {
    ;(EXPECTED_ONLY_NEW.has(key) ? expected : unexpected).push(`tylko w nowych: ${key}`)
  }
}
for (const [key, a] of oldMap) {
  const b = newMap.get(key)
  if (!b) continue
  const ignore = IGNORE_PROPS[key] ?? []
  const props = new Set([...a.keys(), ...b.keys()])
  for (const p of props) {
    if (ignore.includes(p)) continue
    if (a.get(p) !== b.get(p)) {
      unexpected.push(`${key}\n    ${p}: stary "${a.get(p) ?? '(brak)'}"  nowy "${b.get(p) ?? '(brak)'}"`)
    }
  }
}

console.log(`Reguł w starym: ${oldMap.size}, w nowych: ${newMap.size}`)
if (expected.length) console.log(`\nZamierzone różnice (${expected.length}):\n  ${expected.join('\n  ')}`)
if (unexpected.length) {
  console.log(`\nNIEOCZEKIWANE różnice (${unexpected.length}):\n  ${unexpected.join('\n  ')}`)
  process.exit(1)
}
console.log('\nOK: poza zamierzonymi różnicami reguły są takie same.')