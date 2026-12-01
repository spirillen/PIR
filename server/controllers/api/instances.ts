import type { About, ServerConfig, ServerStats } from '@peertube/peertube-types'
import * as express from 'express'
import { UniqueConstraintError } from 'sequelize'
import {
  GlobalStats,
  GlobalStatsHistory,
  InstanceConnectivityStats,
  InstanceFilters,
  InstanceStatsHistory
} from '../../../shared/models/index.js'
import { retryTransactionWrapper } from '../../helpers/database-utils.js'
import { fetchInstance, InvalidRemoteInstanceError } from '../../helpers/instance-requests.js'
import { logger } from '../../helpers/logger.js'
import { getFormattedObjects } from '../../helpers/utils.js'
import { GlobalStatsHistoryCache } from '../../lib/global-stats-history-cache.js'
import { asyncMiddleware } from '../../middlewares/async.js'
import { setDefaultPagination } from '../../middlewares/pagination.js'
import { setDefaultSort } from '../../middlewares/sort.js'
import { historyListValidator } from '../../middlewares/validators/history.js'
import {
  instanceGetValidator,
  instanceHostsValidator,
  instancesAddValidator,
  instancesListValidator
} from '../../middlewares/validators/instances.js'
import { paginationValidator } from '../../middlewares/validators/pagination.js'
import { instanceHostsSortValidator, instancesSortValidator } from '../../middlewares/validators/sort.js'
import { globalStatsValidator } from '../../middlewares/validators/stats.js'
import { HistoryModel } from '../../models/history.js'
import { InstanceModel } from '../../models/instance.js'

const instancesRouter = express.Router()

instancesRouter.get(
  '/hosts',
  instancesListValidator,
  instanceHostsValidator,
  paginationValidator,
  instanceHostsSortValidator,
  setDefaultSort,
  setDefaultPagination,
  asyncMiddleware(listInstanceHosts)
)

instancesRouter.get(
  '/',
  instancesListValidator,
  paginationValidator,
  instancesSortValidator,
  setDefaultSort,
  setDefaultPagination,
  asyncMiddleware(listInstances)
)

instancesRouter.get('/:host/stats-history', instanceGetValidator, asyncMiddleware(getInstanceStatsHistory))

instancesRouter.get('/stats', globalStatsValidator, asyncMiddleware(getGlobalStats))

instancesRouter.get('/stats-history', historyListValidator, asyncMiddleware(getGlobalStatsHistory))

instancesRouter.post('/', asyncMiddleware(instancesAddValidator), asyncMiddleware(createInstanceRetryWrapper))

// ---------------------------------------------------------------------------

export {
  instancesRouter
}

// ---------------------------------------------------------------------------

async function createInstanceRetryWrapper (req: express.Request, res: express.Response, next: express.NextFunction) {
  const host = req.body.host

  let config: ServerConfig
  let stats: ServerStats
  let about: About
  let connectivityStats: InstanceConnectivityStats

  try {
    const res = await fetchInstance(host)
    config = res.config
    stats = res.stats
    about = res.about
    connectivityStats = res.connectivityStats
  } catch (err) {
    logger.warn({ err }, `Cannot fetch instance ${host}`)

    // Do not leak network errors (host resolution, connection refused...) that would help to scan internal networks
    return res.status(409)
      .json({
        error: err instanceof InvalidRemoteInstanceError
          ? err.message
          : 'Cannot fetch information from this host. Are you sure this is a reachable PeerTube instance?'
      })
  }

  const options = {
    arguments: [ { host, config, stats, connectivityStats, about } ],
    errorMessage: 'Cannot insert the instance with many retries.'
  }

  let instance: InstanceModel

  try {
    instance = await retryTransactionWrapper(createInstance, options)
  } catch (err) {
    // The instance may have been created by a concurrent request while we were fetching it
    if (err instanceof UniqueConstraintError) {
      return res.status(409)
        .json({
          error: `Instance ${host} was already added.`
        })
    }

    throw err
  }

  return res.json({
    instance: {
      id: instance.id,
      host: instance.host
    }
  })
}

async function createInstance (options: {
  host: string
  config: ServerConfig
  stats: ServerStats
  about: About
  connectivityStats: InstanceConnectivityStats
}) {
  const { host, config, stats, about, connectivityStats } = options

  // Compute them like the scheduler does, so an instance that cannot be updated cannot be added
  const { categories, languages, customizations } = InstanceModel.buildDerivedAttributes({ config, about })

  const instanceCreated = await InstanceModel.create({
    host,
    config,
    stats,
    about,
    connectivityStats,
    categories,
    languages,
    customizations
  })

  logger.info('Instance %s created.', host)

  return instanceCreated
}

async function listInstances (req: express.Request, res: express.Response) {
  const options: InstanceFilters = {
    start: req.query.start,
    count: req.query.count,
    sort: req.query.sort,
    signup: req.query.signup,
    healthy: req.query.healthy,
    nsfwPolicy: req.query.nsfwPolicy,
    search: req.query.search,

    // Deprecate *Or
    categoryOneOf: req.query.categoriesOr ?? req.query.categoryOneOf,
    languageOneOf: req.query.languagesOr ?? req.query.languageOneOf,

    liveEnabled: req.query.liveEnabled,
    minUserQuota: req.query.minUserQuota,
    customizations: req.query.customizations,
    randomSortSeed: req.query.randomSortSeed,

    filterTag: req.query.filterTag,
    includeAllForFilterTag: req.query.includeAllForFilterTag,
    minInstanceVersion: req.query.minInstanceVersion
  }

  const resultList = await InstanceModel.listForApi(options)

  return res.json(getFormattedObjects(resultList.data, resultList.total))
}

async function listInstanceHosts (req: express.Request, res: express.Response) {
  const options: InstanceFilters & { since?: string } = {
    start: req.query.start,
    count: req.query.count,
    sort: req.query.sort,
    signup: req.query.signup,
    healthy: req.query.healthy,
    nsfwPolicy: req.query.nsfwPolicy,
    search: req.query.search,

    // Deprecate *Or
    categoryOneOf: req.query.categoriesOr ?? req.query.categoryOneOf,
    languageOneOf: req.query.languagesOr ?? req.query.languageOneOf,

    minUserQuota: req.query.minUserQuota,
    liveEnabled: req.query.liveEnabled,
    customizations: req.query.customizations,
    since: req.query.since,
    filterTag: req.query.filterTag,
    randomSortSeed: req.query.randomSortSeed,

    includeAllForFilterTag: req.query.includeAllForFilterTag,
    minInstanceVersion: req.query.minInstanceVersion
  }

  const resultList = await InstanceModel.listForHostsApi(options)

  return res.json({
    total: resultList.total,
    data: resultList.data.map(d => d.toHostFormattedJSON())
  })
}

async function getGlobalStats (req: express.Request, res: express.Response) {
  const data: GlobalStats = await InstanceModel.getStats({ includeAll: req.query.includeAll })

  return res.json(data)
}

async function getInstanceStatsHistory (req: express.Request, res: express.Response) {
  const instance = res.locals.instance

  const rows = await HistoryModel.getInstanceHistory(instance.id)

  const result: InstanceStatsHistory = {
    data: rows.map(d => d.toFormattedJSON())
  }

  return res.json(result)
}

async function getGlobalStatsHistory (req: express.Request, res: express.Response) {
  const hasQueryParameters = Object.keys(req.query).length > 0

  const beforeDate = req.query.beforeDate
  const includeAll = req.query.includeAll

  if (hasQueryParameters === false || (!includeAll && !beforeDate)) {
    const rows = await GlobalStatsHistoryCache.Instance.getOrGenerate()

    return res.json({ data: rows } satisfies GlobalStatsHistory)
  }

  const rows = await HistoryModel.getGlobalStatsHistory({ beforeDate, includeAll })

  return res.json({ data: rows } satisfies GlobalStatsHistory)
}
