export default {
  app: {
    emitter: {
      type: 'memory'
    },
    cache: {
      enabled: true,
      storage: {
        type: 'redis',
        options: {}
      },
      ttl: 60,
      stale: 10
    }
  },
  plugins: []
}
