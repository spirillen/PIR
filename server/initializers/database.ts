import { Sequelize as SequelizeTypescript } from 'sequelize-typescript'
import { isTestInstance } from '../helpers/core-utils.js'
import { logger } from '../helpers/logger.js'
import { InstanceModel } from '../models/instance.js'
import { CONFIG } from './constants.js'
import { HistoryModel } from '../models/history.js'
import pg from 'pg'

pg.defaults.parseInt8 = true // Avoid BIGINT to be converted to string

const dbname = CONFIG.DATABASE.DBNAME
const username = CONFIG.DATABASE.USERNAME
const password = CONFIG.DATABASE.PASSWORD
const host = CONFIG.DATABASE.HOSTNAME
const port = CONFIG.DATABASE.PORT

const sequelizeTypescript = new SequelizeTypescript({
  database: dbname,
  dialect: 'postgres',
  host,
  port,
  username,
  password,
  benchmark: isTestInstance(),
  logging: (message: string, benchmark: number) => {
    if (process.env.NODE_DB_LOG === 'false') return

    let newMessage = message
    if (isTestInstance() === true && benchmark !== undefined) {
      newMessage += ` | ${benchmark}ms`
    }

    logger.debug(newMessage)
  }
})

function initDatabaseModels (silent: boolean) {
  sequelizeTypescript.addModels([
    InstanceModel,
    HistoryModel
  ])

  if (!silent) logger.info('Database %s is ready.', dbname)
}

async function applyDatabaseTweaks () {
  // Instances are updated every scheduler run: leave free space in heap pages so updates are HOT
  // The table is small so the space overhead is negligible
  await sequelizeTypescript.query('ALTER TABLE "instance" SET (fillfactor = 50)')

  // Without these statistics, PostgreSQL estimates way too many groups for DATE("createdAt")
  const [ statsResult ] = await sequelizeTypescript.query(
    'SELECT 1 FROM "pg_statistic_ext" WHERE "stxname" = \'history_created_at_date\''
  )

  if (statsResult.length === 0) {
    await sequelizeTypescript.query('CREATE STATISTICS IF NOT EXISTS "history_created_at_date" ON (date("createdAt")) FROM "history"')
    await sequelizeTypescript.query('ANALYZE "history"')
  }
}

// ---------------------------------------------------------------------------

export {
  applyDatabaseTweaks,
  initDatabaseModels,
  sequelizeTypescript
}
