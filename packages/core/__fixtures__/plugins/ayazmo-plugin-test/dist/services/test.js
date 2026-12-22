import { BasePluginService } from '@ayazmo/core'

export default class TestService extends BasePluginService {
  constructor (app, pluginSettings) {
    super(app, pluginSettings)
    this.defaultQueryFilters = {
      fetchAllActive: () => ({ status: 'active' }),
      fetchById: ({ id }) => ({ id, status: 'active' })
    }
  }

  getPayload () {
    return { test: 'test' }
  }

  // Resolves through pluginSettings.queryFilters when the plugin config overrides it.
  getQueryFilterOverride () {
    return this.getQueryFilter('fetchById', { id: '1' })
  }
}
