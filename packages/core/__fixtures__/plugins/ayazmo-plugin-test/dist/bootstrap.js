// Fixture plugin used by __tests__/plugins/plugin-manager.test.mjs.
// Plain ESM on purpose: the plugin loader expects <plugin>/dist/*.js.

function unauthenticated () {
  const error = new Error('Unauthenticated')
  error.statusCode = 401
  return error
}

// Token-header auth strategy shared by the user and admin providers.
function hasValidToken (request) {
  return request.headers.token === '123456'
}

export default async function bootstrap (app) {
  app.decorate('utility', () => 'This is a utility function')

  // Provider named in `app.enabledAuthProviders`.
  app.decorate('SSO', (request, reply, done) => {
    done(hasValidToken(request) ? undefined : unauthenticated())
  })

  // Provider named in `admin.enabledAuthProviders`. Also sets request.admin so
  // the role checks registered from `admin.roles` can read the role header.
  app.decorate('adminSSO', (request, reply, done) => {
    if (!hasValidToken(request)) {
      return done(unauthenticated())
    }
    request.admin = { id: '1', role: request.headers.role }
    done()
  })
}
