---
"@ayazmo/core": minor
"@ayazmo/types": minor
"@ayazmo/utils": minor
"ayazmo": minor
---

Upgrade to Fastify 5 (security release). Fastify 4.x has no fix for the current advisories, including an authentication bypass through malformed URLs that reach encapsulated not-found handlers; they are fixed from Fastify 5.12.2.

**Breaking changes. See docs/migrating-to-0.7.md for the full list.**

- Requires Node.js 22.13 or later (all four packages). Node 20 is end of life, and the Fastify 5 dependency tree no longer installs on it: `cookie` 2, `content-disposition` 3 and `awilix-manager` 7.2 require Node 22.
- A logger instance must be passed as `loggerInstance`. `logger` only accepts an options object and throws `FST_ERR_LOG_INVALID_LOGGER_CONFIG` for an instance.
- Route schemas for `querystring`, `params`, `headers` and `body` must be full JSON Schema (`type: 'object'` plus `properties`); the shorthand form is rejected.
- Decorators with a reference-type value (`decorateRequest('x', {})`) must use `{ getter, setter }`.
- Removed Fastify 4 APIs: assigning `reply.sent` (use `reply.hijack()`), `request.routerPath`, `request.routerMethod`, `request.connection`, `reply.getResponseTime()`, `request.context` and `reply.context`.
- Plugins must declare `fastify` as a peer dependency. A regular dependency on Fastify 4 installs a second copy next to Ayazmo's and breaks decorators.
- `@ayazmo/types` no longer re-exports `SqliteDriver` and no longer depends on `@mikro-orm/sqlite`. The framework only ever used `PostgreSqlDriver`; the re-export pulled `sqlite3` and its native build toolchain (`node-gyp`, `tar`, `prebuild-install`) into every service. Applications that need SQLite install `@mikro-orm/sqlite` themselves.
- zod 3 to 4 (`@ayazmo/utils` re-exports `z`). zod 3 has no fix for its memory-exhaustion advisory. If you build schemas with `z` from `@ayazmo/utils`: `z.record()` needs a key schema (`z.record(z.string(), z.any())`), `.default({})` on an object no longer applies nested defaults (use `.prefault({})`), and `error.errors` is now `error.issues`. See docs/migrating-to-0.7.md.
- The `ayazmo` CLI downloads project and plugin templates with `git clone` instead of `tiged` (which pinned node-tar 6 with critical advisories). `git` must be on the PATH. It also moves to `inquirer` 13.

Other dependency security updates:

- MikroORM 6.4.1 to 6.6.20 (`@mikro-orm/core`, `migrations`, `postgresql`). Fixes a critical SQL injection and a prototype pollution in `@mikro-orm/core`, and a SQL injection in `@mikro-orm/knex`. If your application pins `@mikro-orm/*`, use the same version so only one copy is installed.
- `glob` 11 to 14 in `@ayazmo/utils`, `figlet` 1.8 to 1.11 in `ayazmo`.
- Removed `@graphql-tools/schema` and `@graphql-tools/utils` from `@ayazmo/core`. Nothing imported them.
- Removed `@npmcli/package-json` from `ayazmo` (the CLI now edits the template's `package.json` itself) and `rimraf` from the build scripts.
- One advisory cannot be fixed from this repository: `@mikro-orm/migrations` depends on `umzug`, which pins `@rushstack/*`, which pins `ajv ~8.13` (ReDoS when the `$data` option is enabled, which rushstack does not use). Services can clear it from their audit with an override; see docs/migrating-to-0.7.md.

Upgraded: `@fastify/auth` 5, `@fastify/awilix` 8, `@fastify/cookie` 11, `@fastify/cors` 11, `@fastify/redis` 8, `@fastify/websocket` 11, `mercurius` 16, `mercurius-auth` 6.

The default CORS `methods` stay `GET,HEAD,PUT,PATCH,POST,DELETE`. `@fastify/cors` 11 narrowed its own default to `GET,HEAD,POST`; Ayazmo keeps the previous behaviour so PUT, PATCH and DELETE routes keep working cross-origin.
