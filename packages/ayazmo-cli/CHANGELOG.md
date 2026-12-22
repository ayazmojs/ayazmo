# ayazmo

## 0.7.0-rc.0

### Minor Changes

- b8aabba: Upgrade to Fastify 5 (security release). Fastify 4.x has no fix for the current advisories, including an authentication bypass through malformed URLs that reach encapsulated not-found handlers; they are fixed from Fastify 5.12.2.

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

### Patch Changes

- Updated dependencies [b8aabba]
  - @ayazmo/core@0.7.0-rc.0
  - @ayazmo/types@0.7.0-rc.0
  - @ayazmo/utils@0.7.0-rc.0

## 0.6.8

### Patch Changes

- fix public plugins path

- Updated dependencies []:
  - @ayazmo/utils@0.6.8
  - @ayazmo/core@0.6.8
  - @ayazmo/types@0.6.8

## 0.6.7

### Patch Changes

- fix config validation and private plugin loading

- Updated dependencies []:
  - @ayazmo/types@0.6.7
  - @ayazmo/utils@0.6.7
  - @ayazmo/core@0.6.7

## 0.6.6

### Patch Changes

- introduce core plugins, test utils, websocket connection

- Updated dependencies []:
  - @ayazmo/core@0.6.6
  - @ayazmo/types@0.6.6
  - @ayazmo/utils@0.6.6

## 0.6.5

### Patch Changes

- enhanced migration cli

- Updated dependencies []:
  - @ayazmo/core@0.6.5
  - @ayazmo/types@0.6.5
  - @ayazmo/utils@0.6.5

## 0.6.4

### Patch Changes

- deps upgrade & publish immutable

- Updated dependencies []:
  - @ayazmo/utils@0.6.4
  - @ayazmo/core@0.6.4
  - @ayazmo/types@0.6.4

## 0.6.3

### Patch Changes

- removed wrong param from bootstrap loading

- Updated dependencies []:
  - @ayazmo/core@0.6.3
  - @ayazmo/types@0.6.3
  - @ayazmo/utils@0.6.3

## 0.6.2

### Patch Changes

- improve loading plugins

- Updated dependencies []:
  - @ayazmo/core@0.6.2
  - @ayazmo/types@0.6.2
  - @ayazmo/utils@0.6.2

## 0.6.1

### Patch Changes

- rework paths

- Updated dependencies []:
  - @ayazmo/core@0.6.1
  - @ayazmo/types@0.6.1
  - @ayazmo/utils@0.6.1

## 0.6.0

### Minor Changes

- cleanup migration:create

### Patch Changes

- Updated dependencies []:
  - @ayazmo/core@0.6.0
  - @ayazmo/types@0.6.0
  - @ayazmo/utils@0.6.0

## 0.5.1

### Patch Changes

- cache entities

- Updated dependencies []:
  - @ayazmo/utils@0.5.1
  - @ayazmo/core@0.5.1
  - @ayazmo/types@0.5.1

## 0.5.0

### Minor Changes

- switch to entityschema

### Patch Changes

- Updated dependencies []:
  - @ayazmo/types@0.5.0
  - @ayazmo/core@0.5.0
  - @ayazmo/utils@0.5.0

## 0.4.1

### Patch Changes

- eslint + migration fixes

- Updated dependencies []:
  - @ayazmo/core@0.4.1
  - @ayazmo/types@0.4.1
  - @ayazmo/utils@0.4.1

## 0.4.0

### Minor Changes

- upgrade deps

### Patch Changes

- Updated dependencies []:
  - @ayazmo/types@0.4.0
  - @ayazmo/core@0.4.0
  - @ayazmo/utils@0.4.0

## 0.3.0

### Minor Changes

- add onBeforePublish

### Patch Changes

- Updated dependencies []:
  - @ayazmo/core@0.3.0
  - @ayazmo/types@0.3.0
  - @ayazmo/utils@0.3.0

## 0.2.7

### Patch Changes

- lint

- Updated dependencies []:
  - @ayazmo/core@0.2.7
  - @ayazmo/types@0.2.7
  - @ayazmo/utils@0.2.7

## 0.2.6

### Patch Changes

- events fixes and cli tests and deps upgrade

- Updated dependencies []:
  - @ayazmo/core@0.2.6
  - @ayazmo/types@0.2.6
  - @ayazmo/utils@0.2.6

## 0.2.5

### Patch Changes

- admin route registration

- Updated dependencies []:
  - @ayazmo/core@0.2.5
  - @ayazmo/types@0.2.5
  - @ayazmo/utils@0.2.5

## 0.2.4

### Patch Changes

- fixed creating migrations and loading core auth decorators

- Updated dependencies []:
  - @ayazmo/core@0.2.4
  - @ayazmo/types@0.2.4
  - @ayazmo/utils@0.2.4

## 0.2.3

### Patch Changes

- fixed base service

- Updated dependencies []:
  - @ayazmo/core@0.2.3
  - @ayazmo/types@0.2.3
  - @ayazmo/utils@0.2.3

## 0.2.2

### Patch Changes

- deps

- Updated dependencies []:
  - @ayazmo/types@0.2.2
  - @ayazmo/core@0.2.2
  - @ayazmo/utils@0.2.2

## 0.2.1

### Patch Changes

- changed plugin service paramenters

- Updated dependencies []:
  - @ayazmo/core@0.2.1
  - @ayazmo/types@0.2.1
  - @ayazmo/utils@0.2.1

## 0.2.0

### Minor Changes

- reworked services & events. Added tests

### Patch Changes

- Updated dependencies []:
  - @ayazmo/core@0.2.0
  - @ayazmo/types@0.2.0
  - @ayazmo/utils@0.2.0

## 0.1.32

### Patch Changes

- fix for cli

- Updated dependencies []:
  - @ayazmo/core@0.1.32
  - @ayazmo/types@0.1.32
  - @ayazmo/utils@0.1.32

## 0.1.31

### Patch Changes

- fix for missing config template. Rework of redis events

- Updated dependencies []:
  - @ayazmo/core@0.1.31
  - @ayazmo/types@0.1.31
  - @ayazmo/utils@0.1.31

## 0.1.30

### Patch Changes

- [`94868f6`](https://github.com/ayazmojs/ayazmo/commit/94868f633a362df0b8ce8757c4627b69393fbafa) - add missing import and deps

- Updated dependencies [[`94868f6`](https://github.com/ayazmojs/ayazmo/commit/94868f633a362df0b8ce8757c4627b69393fbafa)]:
  - @ayazmo/core@0.1.30
  - @ayazmo/types@0.1.30
  - @ayazmo/utils@0.1.30

## 0.1.29

### Patch Changes

- [`1382ea4`](https://github.com/ayazmojs/ayazmo/commit/1382ea45373d8ad96706736940d711c7c776ef4a) - database connection is optional. Allow server options

- Updated dependencies [[`1382ea4`](https://github.com/ayazmojs/ayazmo/commit/1382ea45373d8ad96706736940d711c7c776ef4a)]:
  - @ayazmo/core@0.1.29
  - @ayazmo/types@0.1.29
  - @ayazmo/utils@0.1.29

## 0.1.28

### Patch Changes

- [`d6dda8d`](https://github.com/ayazmojs/ayazmo/commit/d6dda8d673047abc5646448f7414686f247d3078) - fix race condition when loading authentication

- Updated dependencies [[`d6dda8d`](https://github.com/ayazmojs/ayazmo/commit/d6dda8d673047abc5646448f7414686f247d3078)]:
  - @ayazmo/core@0.1.28
  - @ayazmo/types@0.1.28
  - @ayazmo/utils@0.1.28

## 0.1.27

### Patch Changes

- refactoring authentication strategy

- Updated dependencies []:
  - @ayazmo/core@0.1.27
  - @ayazmo/types@0.1.27
  - @ayazmo/utils@0.1.27

## 0.1.26

### Patch Changes

- [`2192da1`](https://github.com/ayazmojs/ayazmo/commit/2192da14c409bcc5f66f9d029cb269570163e130) - Fixed config template import

- Updated dependencies [[`2192da1`](https://github.com/ayazmojs/ayazmo/commit/2192da14c409bcc5f66f9d029cb269570163e130)]:
  - @ayazmo/core@0.1.26
  - @ayazmo/types@0.1.26
  - @ayazmo/utils@0.1.26

## 0.1.25

### Patch Changes

- [`3d32bbc`](https://github.com/ayazmojs/ayazmo/commit/3d32bbc1160c9f98446bf387555776bc4deb2089) - Fixed plugin install

- Updated dependencies [[`3d32bbc`](https://github.com/ayazmojs/ayazmo/commit/3d32bbc1160c9f98446bf387555776bc4deb2089)]:
  - @ayazmo/core@0.1.25
  - @ayazmo/types@0.1.25
  - @ayazmo/utils@0.1.25
