import assert from 'node:assert'
import { describe, it } from 'node:test'
import { z } from '@ayazmo/utils'
import { schema as websocketSchema } from '../dist/core-plugins/websocket/src/bootstrap.js'

// Pins the zod 4 behaviour changes Ayazmo depends on. Each of these changed
// silently or at runtime between zod 3 and zod 4.
describe('zod 4 behaviour', () => {
  it('applies nested defaults when an optional object is omitted (prefault, not default)', () => {
    const result = websocketSchema.safeParse({ name: 'websocket' })
    assert.strictEqual(result.success, true)
    assert.strictEqual(result.data.settings.enabled, true)
    assert.strictEqual(result.data.settings.enableExampleRoutes, false)
    assert.deepStrictEqual(result.data.settings.options, {})
  })

  it('exposes validation failures as .issues with a path and message', () => {
    const result = z.object({ port: z.number() }).safeParse({ port: 'x' })
    assert.strictEqual(result.success, false)
    assert.ok(Array.isArray(result.error.issues))
    assert.deepStrictEqual(result.error.issues[0].path, ['port'])
    assert.strictEqual(typeof result.error.issues[0].message, 'string')
  })

  it('still reads .issues from a schema built with zod 3 (plugins may bring their own)', async () => {
    const { z: z3 } = await import('zod/v3')
    const result = z3.object({ port: z3.number() }).safeParse({ port: 'x' })
    assert.strictEqual(result.success, false)
    assert.deepStrictEqual(result.error.issues.map((i) => i.path.join('.')), ['port'])
  })

  it('keeps record(string, any) usable for free-form settings objects', () => {
    const result = z.object({ settings: z.record(z.string(), z.any()).optional() }).safeParse({ settings: { a: 1, b: { c: 2 } } })
    assert.strictEqual(result.success, true)
  })
})
