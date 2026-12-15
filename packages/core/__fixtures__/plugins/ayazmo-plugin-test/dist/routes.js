import { alwaysFailAuth } from '@ayazmo/utils'

export default function routes (app) {
  return [
    {
      method: 'GET',
      url: '/v1/test',
      handler: async (request, reply) => {
        reply.code(200).send({ id: 1, name: 'test', content: 'test content' })
      }
    },
    {
      method: 'POST',
      url: '/v1/test',
      preHandler: app.userAuthChain,
      handler: async (request, reply) => {
        reply.code(200).send({ content: request.body.content })
      }
    },
    {
      // The fixture config adds `meta` to this schema through
      // settings.routes['/v1/schema-test'].hooks, the way polls overrides schemas.
      method: 'POST',
      url: '/v1/schema-test',
      schema: {
        body: {
          type: 'object',
          required: ['content'],
          properties: {
            content: { type: 'string' }
          }
        }
      },
      handler: async (request, reply) => {
        reply.code(200).send(request.body)
      }
    },
    {
      method: 'POST',
      url: '/v1/always-fail',
      preHandler: alwaysFailAuth,
      handler: async (request, reply) => {
        reply.code(200).send({ unreachable: true })
      }
    },
    {
      method: 'GET',
      url: '/v1/ws',
      websocket: true,
      handler: (socket) => {
        socket.on('message', (message) => {
          socket.send(JSON.stringify({ type: 'echo', message: message.toString() }))
        })
      }
    }
  ]
}
