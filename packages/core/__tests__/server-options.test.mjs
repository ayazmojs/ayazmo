import assert from 'node:assert'
import { Writable } from 'node:stream'
import { describe, it } from 'node:test'
import pino from 'pino'
import { Server } from '@ayazmo/core'

function capture () {
  const lines = []
  const stream = new Writable({
    write (chunk, encoding, callback) {
      lines.push(chunk.toString())
      callback()
    }
  })
  return { lines, stream }
}

// Fastify 5 only accepts a logger *instance* through `loggerInstance`.
// Ayazmo passes server options straight to fastify() on purpose (no shim),
// so the contract for consumers is whatever Fastify enforces. These tests pin it.
describe('core: Server logger options (Fastify 5)', () => {
  it('rejects a logger instance passed as `logger`', () => {
    const { stream } = capture()
    const instance = pino({ level: 'info' }, stream)

    assert.throws(
      () => new Server({ logger: instance }),
      (error) => error.code === 'FST_ERR_LOG_INVALID_LOGGER_CONFIG'
    )
  })

  it('accepts a logger instance passed as `loggerInstance` and logs through it', async () => {
    const { lines, stream } = capture()
    const server = new Server({ loggerInstance: pino({ level: 'info' }, stream) })
    const app = server.getServerInstance()

    app.log.info('from-the-instance')
    assert.ok(lines.some(line => line.includes('from-the-instance')))
    await app.close()
  })

  it('accepts a logger options object passed as `logger` (replay-server style)', async () => {
    const server = new Server({ logger: { level: 'warn' } })
    const app = server.getServerInstance()

    assert.equal(app.log.level, 'warn')
    await app.close()
  })
})
