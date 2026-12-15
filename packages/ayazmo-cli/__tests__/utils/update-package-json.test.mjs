import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { updatePackageJson } from '../../dist/utils/update-package-json.js'

describe('updatePackageJson', () => {
  let dir
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ayazmo-pkg-test-')) })
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }))

  const file = () => path.join(dir, 'package.json')

  it('replaces the given fields and keeps the rest and their order', async () => {
    fs.writeFileSync(file(), JSON.stringify({ name: 'old', version: '0.0.1', keywords: ['old'], scripts: { build: 'tsc' } }, null, 2) + '\n')
    await updatePackageJson(dir, { name: 'new-plugin', description: 'new plugin', keywords: ['new-plugin'] })
    const result = JSON.parse(fs.readFileSync(file(), 'utf8'))
    assert.deepEqual(result, { name: 'new-plugin', version: '0.0.1', keywords: ['new-plugin'], scripts: { build: 'tsc' }, description: 'new plugin' })
    assert.deepEqual(Object.keys(result).slice(0, 3), ['name', 'version', 'keywords'])
  })

  it('keeps four-space indentation and the trailing newline', async () => {
    fs.writeFileSync(file(), JSON.stringify({ name: 'a', nested: { b: 1 } }, null, 4) + '\n')
    await updatePackageJson(dir, { name: 'b' })
    const raw = fs.readFileSync(file(), 'utf8')
    assert.ok(raw.includes('\n    "name": "b"'))
    assert.ok(raw.includes('\n        "b": 1'))
    assert.ok(raw.endsWith('}\n'))
  })

  it('keeps CRLF line endings', async () => {
    fs.writeFileSync(file(), '{\r\n  "name": "a"\r\n}\r\n')
    await updatePackageJson(dir, { name: 'b' })
    assert.equal(fs.readFileSync(file(), 'utf8'), '{\r\n  "name": "b"\r\n}\r\n')
  })

  it('fails when there is no package.json', async () => {
    await assert.rejects(updatePackageJson(dir, { name: 'x' }), /ENOENT/)
  })
})
