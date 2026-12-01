import express from 'express'
import { Feed } from 'feed'
import { CONFIG } from '../initializers/constants.js'
import { asyncMiddleware } from '../middlewares/async.js'
import { InstanceModel } from '../models/instance.js'

const feedsRouter = express.Router()

feedsRouter.get('/atom/instances', asyncMiddleware(generateInstancesFeed))

// ---------------------------------------------------------------------------

export { feedsRouter }

// ---------------------------------------------------------------------------

async function generateInstancesFeed (req: express.Request, res: express.Response) {
  const resultList = await InstanceModel.listForApi({
    start: 0,
    count: 20,
    sort: '-createdAt'
  })

  const feed = new Feed({
    title: 'PeerTube instances',
    description: 'Instances feed',
    id: CONFIG.WEBSERVER.URL,
    link: CONFIG.WEBSERVER.URL,
    favicon: `${CONFIG.WEBSERVER.URL}/img/favicon.png`,
    copyright: '',
    generator: `Toraifōsu`, // ^.~
    feedLinks: {
      atom: `${CONFIG.WEBSERVER.URL}/feeds/atom/instances`
    }
  })

  resultList.data.forEach(instanceModel => {
    const instance = instanceModel.toFormattedJSON()

    feed.addItem({
      title: escapeHTML(instance.name) || instance.host,
      // Must be a valid URL since feed v6
      id: `https://${instance.host}`,
      link: `https://${instance.host}`,
      content: escapeHTML(instance.shortDescription),
      date: instanceModel.createdAt
    })
  })

  res.set('Content-Type', 'application/atom+xml')
  return res.send(feed.atom1()).end()
}

// Remote instance texts are plain text, but the feed declares them as HTML in CDATA sections
// Escaping also removes "]]>" sequences that xml-js does not correctly escape (it only replaces the first occurrence)
function escapeHTML (value: unknown) {
  if (typeof value !== 'string') return ''

  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
