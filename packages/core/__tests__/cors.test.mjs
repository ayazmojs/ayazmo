import assert from 'node:assert'
import { describe, it, before, after } from 'node:test'
import { buildTestServer, cleanupAllTestConfigs } from '@ayazmo/utils'

const ORIGIN = 'https://app.example.test'

// @fastify/cors 11 narrowed its default methods to GET,HEAD,POST. Ayazmo keeps
// the Fastify 4 default so PUT/PATCH/DELETE routes keep working cross-origin.
//
// One Server per test file: ConfigService is a process-wide singleton, so a
// second Server in the same process would silently reuse the first one's config.
// See cors-user-methods.test.mjs for the user-provided methods case.
describe('core: CORS defaults', () => {
  let server, app

  before(async () => {
    server = await buildTestServer('cors-defaults', {
      app: { cors: { origin: ORIGIN } }
    })
    app = await server.startAndGetInstance()
  })

  after(async () => {
    await server.cleanup()
    await cleanupAllTestConfigs()
  })

  for (const method of ['PUT', 'PATCH', 'DELETE']) {
    it(`allows a ${method} preflight by default`, async () => {
      const response = await app.inject({
        method: 'OPTIONS',
        url: '/health',
        headers: { origin: ORIGIN, 'access-control-request-method': method }
      })
      assert.equal(response.statusCode, 204)
      const allowed = response.headers['access-control-allow-methods']
      assert.ok(allowed.split(',').map(m => m.trim()).includes(method), `got: ${allowed}`)
    })
  }
})
