import assert from 'node:assert'
import net from 'node:net'
import { describe, it, before, after } from 'node:test'
import Fastify from 'fastify'

// GHSA-p68q-wchp-6fh7: on Fastify < 5.12.2 a malformed URL under one plugin
// prefix was dispatched to the not-found handler of a *different* sibling
// prefix, skipping that handler's preHandler. Verified against 4.28.1: an
// unauthenticated GET /public/%zz returned the private handler's response.

const SECRET = 'tenant-data'

// Raw socket request: fetch() and inject() both normalise or reject malformed targets.
function rawRequest (port, target) {
  return new Promise((resolve, reject) => {
    const socket = net.connect(port, '127.0.0.1', () => {
      socket.write(`GET ${target} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n`)
    })
    let data = ''
    socket.on('data', chunk => { data += chunk })
    socket.on('error', reject)
    socket.on('close', () => {
      const [head, body = ''] = data.split('\r\n\r\n')
      resolve({ status: Number(head.split(' ')[1]), body })
    })
  })
}

describe('core: Fastify advisory regressions', () => {
  let app
  let port

  before(async () => {
    app = Fastify()
    await app.register(async (scope) => {
      scope.setNotFoundHandler(async (request, reply) => reply.code(404).send({ scope: 'public' }))
    }, { prefix: '/public' })
    await app.register(async (scope) => {
      scope.setNotFoundHandler(
        { preHandler: async (request, reply) => reply.code(401).send({ error: 'unauthenticated' }) },
        async (request, reply) => reply.send({ secret: SECRET })
      )
    }, { prefix: '/private' })
    await app.listen({ port: 0, host: '127.0.0.1' })
    port = app.server.address().port
  })

  after(async () => {
    await app.close()
  })

  for (const target of ['/public/%zz', '/public/%', '/private/%zz']) {
    it(`malformed URL ${target} never reaches an authenticated not-found handler`, async () => {
      const { status, body } = await rawRequest(port, target)
      assert.ok(!body.includes(SECRET), `response leaked the protected handler body: ${body}`)
      assert.equal(status, 400)
    })
  }

  it('well-formed unknown URLs still use the not-found handler of their own prefix', async () => {
    const publicResponse = await rawRequest(port, '/public/nope')
    assert.equal(publicResponse.status, 404)
    assert.ok(publicResponse.body.includes('"scope":"public"'))

    const privateResponse = await rawRequest(port, '/private/nope')
    assert.equal(privateResponse.status, 401)
    assert.ok(!privateResponse.body.includes(SECRET))
  })
})
