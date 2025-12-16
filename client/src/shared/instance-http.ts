import type { ResultList } from '@peertube/peertube-types'
import type { GlobalStatsHistory, Instance } from '../../../shared/models/index.js'
import { buildApiUrl } from './utils.js'

const baseInstancePath = '/api/v1/instances'

function listInstances (options: {
  page: number
  perPage: number
  sort: string
  search?: string
  categoriesOr?: string[]
  languagesOr?: string[]
  customizations?: number
}) {
  const { page, perPage, sort, search, categoriesOr, languagesOr, customizations } = options

  const params = {
    start: ((page - 1) * perPage) + '',
    count: perPage + '',
    sort
  }

  if (search) Object.assign(params, { search })
  if (categoriesOr) Object.assign(params, { categoriesOr })
  if (languagesOr) Object.assign(params, { languagesOr })
  if (customizations) Object.assign(params, { customizations })

  const url = new URL(buildApiUrl(baseInstancePath))
  url.search = new URLSearchParams(params).toString()

  return fetch(url.toString())
    .then(handleErrors)
    .then(res => res.json() as Promise<ResultList<Instance>>)
}

function addInstance (host: string) {
  return fetch(buildApiUrl(baseInstancePath), {
    method: 'POST' as const,
    headers: {
      'content-type': 'application/json'
    },
    body: JSON.stringify({ host })
  }).then(handleErrors)
}

function getInstanceStats (options: {
  beforeDate?: string
  includeAll?: boolean
} = {}) {
  const url = new URL(buildApiUrl(baseInstancePath) + '/stats')
  assignStatsSearch({ url, ...options })

  return fetch(url.toString())
    .then(handleErrors)
}

function getGlobalStatsHistory (options: {
  beforeDate?: string
  includeAll?: boolean
} = {}) {
  const url = new URL(buildApiUrl(baseInstancePath) + '/stats-history')
  assignStatsSearch({ url, ...options })

  return fetch(url.toString())
    .then(handleErrors)
    .then(res => res.json() as Promise<GlobalStatsHistory>)
}

// ---------------------------------------------------------------------------

export {
  listInstances,
  addInstance,
  getGlobalStatsHistory,
  getInstanceStats
}

// ---------------------------------------------------------------------------

function handleErrors (response: Response) {
  if (!response.ok) {
    const err = new Error(response.statusText) as Error & { response: Response }
    err.response = response

    throw err
  }

  return response
}

function assignStatsSearch (options: {
  url: URL

  beforeDate?: string
  includeAll?: boolean
}) {
  const { url, beforeDate, includeAll } = options

  const urlSearchOptions = {}
  if (beforeDate) Object.assign(urlSearchOptions, { beforeDate })
  if (includeAll !== undefined) Object.assign(urlSearchOptions, { includeAll: includeAll + '' })

  if (Object.keys(urlSearchOptions).length !== 0) {
    url.search = new URLSearchParams(urlSearchOptions).toString()
  }
}
