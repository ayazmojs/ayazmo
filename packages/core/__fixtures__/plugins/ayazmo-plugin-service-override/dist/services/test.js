import BaseTestService from '../../../ayazmo-plugin-test/dist/services/test.js'

// Registered after ayazmo-plugin-test; allowed to replace `testService`
// because its settings set allowServiceOverride: true.
export default class TestService extends BaseTestService {
  getPayload () {
    return { test: 'test override' }
  }
}
