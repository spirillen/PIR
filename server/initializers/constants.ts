import config from 'config'
import { isTestInstance } from '../helpers/core-utils.js'

const API_VERSION = 'v1'

const CONFIG = {
  LISTEN: {
    PORT: config.get<number>('listen.port')
  },
  WEBSERVER: {
    SCHEME: config.get<boolean>('webserver.https') === true ? 'https' : 'http',
    HOSTNAME: config.get<string>('webserver.hostname'),
    PORT: config.get<number>('webserver.port'),
    URL: ''
  },
  DATABASE: {
    DBNAME: config.get<string>('database.name'),
    HOSTNAME: config.get<string>('database.hostname'),
    PORT: config.get<number>('database.port'),
    USERNAME: config.get<string>('database.username'),
    PASSWORD: config.get<string>('database.password')
  },
  LOG: {
    LEVEL: config.get<string>('log.level')
  },
  INSTANCE: {
    REPORT_URL: config.get<string>('instance.report-url'),
    CLIENT_WARNING: config.get<string>('instance.client-warning')
  },
  ADMIN_API_KEY: config.get<string>('admin_api_key')
}
CONFIG.WEBSERVER.URL = `${CONFIG.WEBSERVER.SCHEME}://${CONFIG.WEBSERVER.HOSTNAME}:${CONFIG.WEBSERVER.PORT}`

const SORTABLE_COLUMNS = {
  INSTANCES: [
    'id',
    'host',
    'createdAt',
    'name',
    'health',
    'totalUsers',
    'totalVideos',
    'totalLocalVideos',
    'totalInstanceFollowers',
    'totalInstanceFollowing',
    'signupAllowed',
    'liveEnabled',
    'version',
    'country',
    'customizations'
  ],

  INSTANCE_HOSTS: [ 'createdAt', 'host' ]
}

const PAGINATION_COUNT_DEFAULT = 20

let SCHEDULER_INTERVAL = 60000 * 60 * 3 // 3 hours
const CONCURRENCY_REQUESTS = 5
const REQUEST_TIMEOUT = 15000
const MAX_REQUEST_RESPONSE_SIZE = 5 * 1024 * 1024 // 5MB

const INSTANCE_SCORE = {
  MAX: 10000,
  HEALTHY_AT: 9000,
  BONUS: 100,
  PENALTY: -200
}

const MAX_HISTORY_SIZE = 100

if (isTestInstance()) {
  SCHEDULER_INTERVAL = 10000
}

export {
  CONFIG,
  CONCURRENCY_REQUESTS,
  REQUEST_TIMEOUT,
  MAX_REQUEST_RESPONSE_SIZE,
  API_VERSION,
  INSTANCE_SCORE,
  PAGINATION_COUNT_DEFAULT,
  SORTABLE_COLUMNS,
  SCHEDULER_INTERVAL,
  MAX_HISTORY_SIZE
}
