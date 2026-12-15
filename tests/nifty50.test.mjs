import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

test('Nifty 50 directory contains exactly 50 instrument rows', async () => {
  const source = await readFile(new URL('../src/data/nifty50.ts', import.meta.url), 'utf8')
  const rows = source.match(/^\s{2}\['[A-Z0-9&-]+',/gm) ?? []
  assert.equal(rows.length, 50)
})

test('Nifty 50 directory includes source verification metadata', async () => {
  const source = await readFile(new URL('../src/data/nifty50.ts', import.meta.url), 'utf8')
  assert.match(source, /NIFTY50_LAST_VERIFIED/)
  assert.match(source, /lastVerified/)
})
