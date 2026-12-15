import assert from 'node:assert'
import { describe, it, before, after } from 'node:test'
import { buildTestServer, cleanupAllTestConfigs } from '@ayazmo/utils'

const ORIGIN = 'https://app.example.test'

// The default `cors.methods` is a comma-delimited string on purpose: user config
// is deep-merged with lodash merge, which merges arrays by index. An array
// default would widen a service that restricts its methods.
describe('core: CORS user-provided methods', () => {
  let server, app

  before(async () => {
    server = await buildTestServer('cors-user-methods', {
      app: { cors: { origin: ORIGIN, methods: ['GET'] } }
    })
    app = await server.startAndGetInstance()
  })

  after(async () => {
    await server.cleanup()
    await cleanupAllTestConfigs()
  })

  it('does not widen a methods list set by the service', async () => {
    const response = await app.inject({
      method: 'OPTIONS',
      url: '/health',
      headers: { origin: ORIGIN, 'access-control-request-method': 'DELETE' }
    })
    assert.equal(response.headers['access-control-allow-methods'], 'GET')
  })
})
