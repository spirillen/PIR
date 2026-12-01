const PG_MIN_INTEGER = -2147483648
const PG_MAX_INTEGER = 2147483647

function isObject (value: unknown): value is Record<string, any> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isOptional (value: unknown, validator: (value: unknown) => boolean) {
  return value === undefined || value === null || validator(value)
}

function isBoolean (value: unknown) {
  return typeof value === 'boolean'
}

function isString (value: unknown) {
  return typeof value === 'string'
}

function isNumber (value: unknown) {
  return typeof value === 'number' && Number.isFinite(value)
}

// Some instances report negative values (-1 for totalLocalVideoFilesSize for example)
function isIntegerInRange (min: number, max: number) {
  return (value: unknown) => Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max
}

const isPGInteger = isIntegerInRange(PG_MIN_INTEGER, PG_MAX_INTEGER)
const isSafeInteger = isIntegerInRange(Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER)

// ---------------------------------------------------------------------------

function isRemoteServerConfigValid (config: unknown) {
  if (!isObject(config)) return false

  // Used by the minInstanceVersion filter that casts version parts to integers
  if (typeof config.serverVersion !== 'string' || !/^\d{1,6}\.\d{1,6}\.\d{1,6}/.test(config.serverVersion)) return false

  // Cast to boolean/number by SQL queries and filters
  if (!isOptional(config.signup?.allowed, isBoolean)) return false
  if (!isOptional(config.live?.enabled, isBoolean)) return false
  if (!isOptional(config.user?.videoQuota, isNumber)) return false

  // Used by jsonb_array_elements()
  if (!isOptional(config.plugin?.registered, Array.isArray)) return false
  if (!isOptional(config.theme?.registered, Array.isArray)) return false

  // Used in the feed
  if (!isOptional(config.instance?.name, isString)) return false
  if (!isOptional(config.instance?.shortDescription, isString)) return false

  return true
}

function isRemoteServerStatsValid (stats: unknown) {
  if (!isObject(stats)) return false

  if (!isSafeInteger(stats.totalVideos)) return false

  // Cast to integer by SQL queries
  const integerFields = [
    'totalUsers',
    'totalLocalVideos',
    'totalLocalVideoComments',
    'totalDailyActiveUsers',
    'totalWeeklyActiveUsers',
    'totalMonthlyActiveUsers'
  ]

  for (const field of integerFields) {
    if (!isOptional(stats[field], isPGInteger)) return false
  }

  // Cast to bigint by SQL queries
  for (const field of [ 'totalLocalVideoViews', 'totalLocalVideoFilesSize' ]) {
    if (!isOptional(stats[field], isSafeInteger)) return false
  }

  return true
}

// ---------------------------------------------------------------------------

export {
  isPGInteger,
  isRemoteServerConfigValid,
  isRemoteServerStatsValid
}
