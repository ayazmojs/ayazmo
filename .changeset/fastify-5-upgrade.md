---
"@ayazmo/core": minor
"@ayazmo/types": minor
"@ayazmo/utils": minor
"ayazmo": minor
---

Upgrade to Fastify 5 (security release). Fastify 4.x has no fix for the current advisories, including an authentication bypass through malformed URLs that reach encapsulated not-found handlers; they are fixed from Fastify 5.12.2.

**Breaking changes. See docs/migrating-to-0.7.md for the full list.**

- Requires Node.js 20.9 or later.
- A logger instance must be passed as `loggerInstance`. `logger` only accepts an options object and throws `FST_ERR_LOG_INVALID_LOGGER_CONFIG` for an instance.
- Route schemas for `querystring`, `params`, `headers` and `body` must be full JSON Schema (`type: 'object'` plus `properties`); the shorthand form is rejected.
- Decorators with a reference-type value (`decorateRequest('x', {})`) must use `{ getter, setter }`.
- Removed Fastify 4 APIs: assigning `reply.sent` (use `reply.hijack()`), `request.routerPath`, `request.routerMethod`, `request.connection`, `reply.getResponseTime()`, `request.context` and `reply.context`.
- Plugins must declare `fastify` as a peer dependency. A regular dependency on Fastify 4 installs a second copy next to Ayazmo's and breaks decorators.

Upgraded: `@fastify/auth` 5, `@fastify/awilix` 8, `@fastify/cookie` 11, `@fastify/cors` 11, `@fastify/redis` 8, `@fastify/websocket` 11, `mercurius` 16, `mercurius-auth` 6.

The default CORS `methods` stay `GET,HEAD,PUT,PATCH,POST,DELETE`. `@fastify/cors` 11 narrowed its own default to `GET,HEAD,POST`; Ayazmo keeps the previous behaviour so PUT, PATCH and DELETE routes keep working cross-origin.
