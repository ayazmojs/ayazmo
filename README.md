<p align="center">
  <a href="[https://www.medusajs.com](https://github.com/ayazmojs/ayazmo)">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://github.com/ayazmojs/ayazmo/assets/2565891/34da26cf-bae6-4d14-b073-dc6cdbe83905">
    <source media="(prefers-color-scheme: light)" srcset="https://github.com/ayazmojs/ayazmo/assets/2565891/34da26cf-bae6-4d14-b073-dc6cdbe83905">
    <img alt="Ayazmo logo" src="https://github.com/ayazmojs/ayazmo/assets/2565891/34da26cf-bae6-4d14-b073-dc6cdbe83905" width="100">
    </picture>
  </a>
</p>

<h1 align="center">
  Ayazmo
</h1>

<h3 align="center">
  API platform for busy engineers
</h3>

<section align="center">
  <a href="https://github.com/medusajs/medusa/blob/develop/LICENSE">
    <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="Ayazmo is released under the MIT license." />
  </a>
  <a href="https://github.com/medusajs/medusa/blob/develop/CONTRIBUTING.md">
    <img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat" alt="PRs welcome!" />
  </a>
</section>

## Getting Started

```
npx ayazmo app:create
```

## Creating a plugin

```
npx ayazmo plugin:create
```

## Installing a plugin

```
npx ayazmo add <plugin-name>
```

## Configuration

Ayazmo provides a flexible configuration system that supports multiple sources:

- Environment variables prefixed with `AYAZMO_`
- `.env` file variables
- User configuration file (`ayazmo.config.js`)
- Default configuration

```bash
# Validate your environment variables
npx ayazmo config:validate

# Generate a template .env file
npx ayazmo config:template
```

Learn more about [configuration options](./docs/configuration.md).

## Upgrading

See [Migrating to Ayazmo 0.7 (Fastify 5)](./docs/migrating-to-0.7.md).

## Developing the framework

```bash
yarn install
```

### Building from a clean checkout

`@ayazmo/utils` imports `@ayazmo/core` in `src/test-utils/server-builder.ts`, and `@ayazmo/core` depends on `@ayazmo/utils`. Each needs the other's `dist` to type-check, so **`yarn build` fails on a checkout that has no `dist` folders yet**. Bootstrap once, in this order:

```bash
yarn workspace @ayazmo/types build
(cd packages/utils && npx tsc -p .)     # emits dist; reports one expected TS2307 for @ayazmo/core
yarn workspace @ayazmo/core build
yarn workspace @ayazmo/utils build      # now clean, because core/dist exists
yarn workspace ayazmo build
```

After that `yarn build` works as long as `packages/core/dist` is left in place. If you delete it, repeat the steps above.

### Tests

```bash
NODE_ENV=test yarn test
```

The two Redis emitter suites (`redis-publisher-flow`, `redis-publisher-queue`) start a Redis server through `redis-memory-server`, which needs a `redis-server` binary. If installing it fails to compile (for example on macOS with the stock `make`), install with `REDISMS_DISABLE_POSTINSTALL=1` and point `REDISMS_SYSTEM_BINARY` at a `redis-server` on your path, for example a small wrapper that runs Redis in Docker.

The root `yarn test` runs one package at a time (`--concurrency=1`) because `@ayazmo/utils` tests import `@ayazmo/core` at runtime while `@ayazmo/core` rebuilds its `dist`. Turbo does not forward `REDISMS_*` variables to tasks, so to run the Redis suites with a custom binary use `yarn workspace @ayazmo/core test` directly.

### Releasing

Releases are published by a GitHub Actions workflow, never by hand: `main` publishes stable versions under the `latest` dist-tag, and a branch in changesets pre mode publishes release candidates under `rc`. See [docs/releasing.md](docs/releasing.md).
