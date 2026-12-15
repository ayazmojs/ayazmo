import { alwaysFailAuth } from '@ayazmo/utils'

// URLs are relative: the loader prefixes them with `admin.opts.prefix` (/admin).
export default function adminRoutes (app) {
  return [
    {
      method: 'POST',
      url: '/v1/test-success',
      preHandler: app.adminAuthChain,
      handler: async (request, reply) => {
        reply.code(200).send({ content: request.body.content })
      }
    },
    {
      method: 'GET',
      url: '/v1/always-fail',
      preHandler: alwaysFailAuth,
      handler: async (request, reply) => {
        reply.code(200).send({ unreachable: true })
      }
    },
    {
      // Handler is replaced by the override in the fixture config.
      method: 'GET',
      url: '/v1/override-success',
      preHandler: app.adminAuthChain,
      handler: async (request, reply) => {
        reply.code(200).send({ content: 'original' })
      }
    },
    {
      // No preHandler: the loader must refuse to register it.
      method: 'GET',
      url: '/v1/test-no-auth',
      handler: async (request, reply) => {
        reply.code(200).send({ unreachable: true })
      }
    },
    {
      // preHandler is replaced by [['adminSSO', 'admin']] in the fixture config.
      method: 'GET',
      url: '/v1/role-access-success',
      preHandler: app.adminAuthChain,
      handler: async (request, reply) => {
        reply.code(200).send({ content: 'original' })
      }
    }
  ]
}
