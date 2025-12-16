import type { ServerConfig } from '../../../shared/models/index.js'
import { buildApiUrl } from './utils.js'

const basePath = '/api/v1/config'
let serverConfigPromise: Promise<ServerConfig>

function getConfig () {
  if (serverConfigPromise !== undefined) return serverConfigPromise

  serverConfigPromise = buildConfigPromise()

  return serverConfigPromise
}

// ---------------------------------------------------------------------------

export {
  getConfig
}

// ---------------------------------------------------------------------------

function buildConfigPromise (): Promise<ServerConfig> {
  return fetch(buildApiUrl(basePath))
    .then(res => res.json())
}
