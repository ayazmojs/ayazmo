export * from './server.js'
export * from './app.js'
export * from './cli.js'
export { FastifyRequest, FastifyReply, FastifyInstance, RouteOptions, RouteGenericInterface } from 'fastify'
export * from './auth.js'
export { AwilixContainer } from 'awilix'
export * from '@mikro-orm/core'
export { Migrator, TSMigrationGenerator, Migration } from '@mikro-orm/migrations'
export { PostgreSqlDriver } from '@mikro-orm/postgresql'
export * from './services/cache.js'
export * from './decorators/cache.js'

// Import plugin types to ensure they're available when @ayazmo/types is imported
import './plugins.js'
