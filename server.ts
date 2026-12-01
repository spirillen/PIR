import bodyParser from 'body-parser'
import cors from 'cors'
import express from 'express'
import morgan from 'morgan'
import { join } from 'path'
import { URL } from 'url'
import { apiRouter } from './server/controllers/api/index.js'
import { feedsRouter } from './server/controllers/feeds.js'
import { logger } from './server/helpers/logger.js'
import { API_VERSION, CONFIG } from './server/initializers/constants.js'
// Initialize database and models
import { applyDatabaseTweaks, initDatabaseModels, sequelizeTypescript } from './server/initializers/database.js'
import { GlobalStatsHistoryCache } from './server/lib/global-stats-history-cache.js'
import { RequestsScheduler } from './server/lib/requests-scheduler.js'

// eslint-disable-next-line @typescript-eslint/naming-convention
const __dirname = new URL('.', import.meta.url).pathname

const app = express()
app.set('trust proxy', 'loopback, uniquelocal')
// Express 5 defaults to the "simple" parser, keep supporting qs syntax (nsfwPolicy[]=...)
app.set('query parser', 'extended')

initDatabaseModels(false)

// Express 5 makes req.query a getter that re-parses the URL on each access
// Make it writable so our middlewares and express-validator sanitizers (toInt, toBoolean...) can update it
app.use((req, _res, next) => {
  Object.defineProperty(req, 'query', {
    value: req.query,
    writable: true,
    enumerable: true,
    configurable: true
  })

  return next()
})

app.use(morgan('combined', {
  stream: { write: logger.info.bind(logger) }
}))

app.use(bodyParser.json({
  type: [ 'application/json', 'application/*+json' ],
  limit: '500kb'
}))
app.use(bodyParser.urlencoded({ extended: false }))

// ----------- Views, routes and static files -----------

app.use(cors())

const apiRoute = '/api/' + API_VERSION
app.use(apiRoute, apiRouter)

app.use('/feeds/', feedsRouter)

// Static client files
app.use('/js/', express.static(join(__dirname, '../client/dist/js')))
app.use('/assets/', express.static(join(__dirname, '../client/dist/assets')))
app.use('/css/', express.static(join(__dirname, '../client/dist/css')))
app.use('/img/', express.static(join(__dirname, '../client/dist/img')))

app.use('/{*splat}', function (req, res) {
  return res.sendFile(join(__dirname, '../client/dist/index.html'))
})

// ----------- Errors -----------

// Catch 404 and forward to error handler
app.use(function (req, res, next) {
  const err = new Error('Not Found')
  err['status'] = 404
  next(err)
})

app.use(function (err, req, res, next) {
  let error = 'Unknown error.'
  if (err) {
    error = err.stack || err.message || err
  }

  logger.error({ error }, 'Error in controller.')
  return res.status(err.status || 500).end()
})

// ----------- Run -----------
const port = CONFIG.LISTEN.PORT

sequelizeTypescript.sync()
  .then(() => applyDatabaseTweaks())
  .then(() => {
    // ----------- Make the server listening -----------
    app.listen(port, () => {
      logger.info('Server listening on port %d', port)

      RequestsScheduler.Instance.enable()
      GlobalStatsHistoryCache.Instance.enable()
    })
  })
  .catch(err => logger.error({ err }, 'Cannot start application'))
