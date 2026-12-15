import assert from 'node:assert'
import path from 'node:path'
import { describe, it, after, before } from 'node:test'
import { RedisMemoryServer } from 'redis-memory-server'
import buildServer, { __dirname } from '../__fixtures__/build-server.js'

// async-cache-dedupe is handed the @fastify/redis client (app.redis) directly.
// This pins that wiring: a value cached through CacheService must land in Redis.
describe('core: cache service over app.redis', () => {
  let app, server, redisServer, cache
  let calls = 0

  before(async () => {
    redisServer = new RedisMemoryServer({
      instance: { port: 6381, ip: '127.0.0.1' },
      autoStart: true
    })
    server = buildServer(path.join(__dirname, 'cache', 'redis-cache-ayazmo.config.js'))
    await server.loadDiContainer()
    await server.initializeConfiguration()
    await server.maybeEnableRedis({
      host: await redisServer.getHost(),
      port: await redisServer.getPort(),
      closeClient: true,
      maxRetriesPerRequest: null
    })
    await server.loadCoreServices()
    app = server.getServerInstance()
    cache = app.diContainer.resolve('cacheService')
  })

  after(async () => {
    await app.close()
    await redisServer.stop()
  })

  it('uses the redis client from @fastify/redis', () => {
    assert.ok(app.redis)
    assert.equal(app.redis.status, 'ready')
  })

  it('computes once, serves the second read from the cache, and stores it in redis', async () => {
    cache.define('answer', { ttl: 60 }, async (id) => {
      calls++
      return { id, computed: calls }
    })

    const first = await cache.get('answer', 42)
    const second = await cache.get('answer', 42)

    assert.deepEqual(first, { id: 42, computed: 1 })
    assert.deepEqual(second, { id: 42, computed: 1 })
    assert.equal(calls, 1)

    const keys = await app.redis.keys('*')
    assert.ok(keys.length > 0, 'expected the cached value to be stored in redis')
  })
})
