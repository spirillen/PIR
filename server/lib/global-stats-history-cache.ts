import { logger } from '../helpers/logger.js'
import { HistoryModel } from '../models/history.js'

const GLOBAL_STATS_HISTORY_CACHE_INTERVAL = 1000 * 60 * 60 // 1 hour

export class GlobalStatsHistoryCache {
  private interval: any
  private rows: Awaited<ReturnType<typeof HistoryModel.getGlobalStatsHistory>> | undefined
  private refreshPromise: Promise<Awaited<ReturnType<typeof HistoryModel.getGlobalStatsHistory>>> | undefined

  private static instance: GlobalStatsHistoryCache

  private constructor () {}

  enable () {
    logger.info('Enabling global stats history cache.')
    this.interval = setInterval(() => this.execute(), GLOBAL_STATS_HISTORY_CACHE_INTERVAL)

    this.execute()
      .catch(err => logger.error({ err }, 'Cannot initialize global stats history cache'))
  }

  disable () {
    clearInterval(this.interval)
  }

  async getOrGenerate () {
    if (this.rows !== undefined) return this.rows

    return this.execute()
  }

  private execute () {
    if (this.refreshPromise !== undefined) return this.refreshPromise

    this.refreshPromise = HistoryModel.getGlobalStatsHistory({})
      .then(rows => {
        this.rows = rows
        return rows
      })
      .catch(err => {
        logger.error({ err }, 'Cannot update global stats history cache')
        return this.rows ?? []
      })
      .finally(() => {
        this.refreshPromise = undefined
      })

    return this.refreshPromise
  }

  static get Instance () {
    return this.instance || (this.instance = new this())
  }
}
