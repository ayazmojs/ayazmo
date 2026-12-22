# Migrating to Ayazmo 0.7 (Fastify 5)

0.7 upgrades Fastify from 4.28 to 5.12. Fastify 4 receives no fixes for the current security advisories, so staying on 0.6 means staying exposed. This page lists what to change in an application or plugin.

Upstream reference: [Fastify v5 migration guide](https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/).

## Applications

### Node.js 22.13 or later

All Ayazmo packages now declare `engines.node >= 22.13.0`. Node 20 is no longer supported: it reached end of life in April 2026, and the current Fastify dependency tree needs Node 22. `cookie` 2 (pulled in by `@fastify/cookie` and by Fastify's own `light-my-request`) requires Node 22, `content-disposition` 3 (`@fastify/static`) requires Node 22, and `awilix-manager` 7.2 (`@fastify/awilix`) requires Node 22.13. On Node 20, `yarn install` fails with `The engine "node" is incompatible with this module`, and `npm install` prints `EBADENGINE` warnings.

### Pass logger instances as `loggerInstance`

Fastify 5 only accepts a logger *instance* through `loggerInstance`. `logger` accepts an options object (or a boolean).

```js
// before
const server = new Server({ logger: pino(ecsFormat()) })

// after
const server = new Server({ loggerInstance: pino(ecsFormat()) })

// unchanged: an options object
const server = new Server({ logger: { level: 'info' } })
```

An instance in `logger` throws `FST_ERR_LOG_INVALID_LOGGER_CONFIG` when the server is constructed. TypeScript does not catch this.

Pino 10 is also resolved now. Extra arguments to `log.error('message', value)` are only printed when the message has a `%s` placeholder; pass an object instead: `log.error({ err }, 'message')`.

### MikroORM 6.6

`@ayazmo/types` now installs `@mikro-orm/core`, `@mikro-orm/migrations` and `@mikro-orm/postgresql` at 6.6.20 (it was 6.4.1). 6.4.1 has a critical SQL injection fixed in 6.6.10 and a second SQL injection in `@mikro-orm/knex` fixed in 6.6.14. If your application declares `@mikro-orm/*` itself, keep every package on the same version as Ayazmo's; two copies of `@mikro-orm/core` break entity metadata.

### `SqliteDriver` is no longer exported

`@ayazmo/types` used to re-export `SqliteDriver`. It is removed, together with the `@mikro-orm/sqlite` dependency, because the framework itself only uses `PostgreSqlDriver` and the dependency brought in `sqlite3` and its native build chain. If you use SQLite, add `@mikro-orm/sqlite` to your own dependencies and import the driver from it.

### The `ayazmo` CLI needs `git`

`ayazmo app:create` and `ayazmo plugin:create` now fetch their templates with a shallow `git clone` (the previous `tiged` pinned a vulnerable node-tar). Install `git` where you run the CLI.

### Clearing the `ajv` finding in `npm audit`

`@mikro-orm/migrations` depends on `umzug`, which pins `@rushstack/ts-command-line` and, through it, `ajv ~8.13`. That version has a ReDoS advisory that only applies when `ajv` runs with the `$data` option, which rushstack does not use, so it is not reachable from Ayazmo. Nothing in this repository can change a nested version pin for consumers. To silence the audit finding in your service:

```jsonc
// npm (package.json)
"overrides": { "@rushstack/node-core-library": { "ajv": "~8.18.0" } }

// yarn 1 (package.json)
"resolutions": { "**/@rushstack/node-core-library/ajv": "~8.18.0" }
```

Verified with the polls service: migrations run, the server boots, and `npm audit --omit=dev` reports no findings.

### CORS

`@fastify/cors` 11 narrowed its default allowed methods to `GET,HEAD,POST`. Ayazmo keeps the Fastify 4 default (`GET,HEAD,PUT,PATCH,POST,DELETE`) in its default config, so nothing changes unless you set `app.cors.methods` yourself. If you do, your list replaces the default.

## Plugins

### Declare `fastify` as a peer dependency

A regular `dependencies` entry on Fastify 4 (for example `"fastify": "^4.26.2"`) installs a second Fastify next to Ayazmo's. Decorators and encapsulation then break without an error. Use a peer dependency on `^5.12.2` and let Ayazmo provide it. After installing, `npm ls fastify` should show exactly one version.

### Route schemas must be full JSON Schema

```js
// before: shorthand, rejected by Fastify 5
schema: { querystring: { id: { type: 'string' } } }

// after
schema: {
  querystring: {
    type: 'object',
    properties: { id: { type: 'string' } }
  }
}
```

Partial schemas supplied through `settings.routes[url].hooks` are merged into the plugin's own schema, so the plugin's schema must carry the `type: 'object'`.

### Decorators with reference types

```js
// before
app.decorateRequest('user', {})

// after
app.decorateRequest('user', null)
// or, for a per-request default
app.decorateRequest('cookies', { getter () { /* ... */ }, setter (value) { /* ... */ } })
```

### Removed APIs

| Fastify 4 | Fastify 5 |
|---|---|
| `reply.sent = true` (reading `reply.sent` still works; assigning throws) | `reply.hijack()` |
| `request.routerPath` | `request.routeOptions.url` |
| `request.routerMethod` | `request.routeOptions.method` |
| `request.connection` | `request.socket` |
| `reply.getResponseTime()` | `reply.elapsedTime` |
| `reply.context.config` / `request.context.config` | `reply.routeOptions.config` / `request.routeOptions.config` |

### zod 4

`@ayazmo/utils` re-exports `z`, and it is now zod 4. Core only needs `.safeParse()` and `error.issues` from a plugin's exported `schema`, so a plugin that brings its own zod 3 keeps working. If your plugin builds schemas with `z` from `@ayazmo/utils`:

| zod 3 | zod 4 |
|---|---|
| `z.record(z.any())` | `z.record(z.string(), z.any())` |
| `z.object({...}).optional().default({})` with nested defaults | `.optional().prefault({})` (`.default()` no longer parses the default, so nested defaults are skipped) |
| `error.errors` | `error.issues` |
| `z.any()` key omitted from input | now required; write `z.any().optional()` |

Upstream reference: [zod 4 migration guide](https://zod.dev/v4/changelog).

### Plugin packages

Plugins that depend on Fastify plugins should move to their Fastify 5 majors, for example `@fastify/multipart` 9.
