import dns from 'node:dns'
import { BlockList, isIP, LookupFunction } from 'node:net'
import got from 'got'
import { MAX_REQUEST_RESPONSE_SIZE, REQUEST_TIMEOUT } from '../initializers/constants.js'
import { isTestInstance } from './core-utils.js'

// Remote hosts are user provided: forbid requests to loopback, private, link-local... networks (SSRF)
const forbiddenAddresses = new BlockList()

for (const [ network, prefix ] of [
  [ '0.0.0.0', 8 ],
  [ '10.0.0.0', 8 ],
  [ '100.64.0.0', 10 ],
  [ '127.0.0.0', 8 ],
  [ '169.254.0.0', 16 ],
  [ '172.16.0.0', 12 ],
  [ '192.0.0.0', 24 ],
  [ '192.0.2.0', 24 ],
  [ '192.168.0.0', 16 ],
  [ '198.18.0.0', 15 ],
  [ '198.51.100.0', 24 ],
  [ '203.0.113.0', 24 ],
  [ '224.0.0.0', 4 ],
  [ '240.0.0.0', 4 ]
] as const) {
  forbiddenAddresses.addSubnet(network, prefix, 'ipv4')
}

// IPv4-mapped IPv6 addresses (::ffff:127.0.0.1) are checked against the IPv4 rules by BlockList
for (const [ network, prefix ] of [
  [ '::', 128 ],
  [ '::1', 128 ],
  [ '100::', 64 ],
  [ '2001:db8::', 32 ],
  [ 'fc00::', 7 ],
  [ 'fe80::', 10 ],
  [ 'ff00::', 8 ]
] as const) {
  forbiddenAddresses.addSubnet(network, prefix, 'ipv6')
}

function isForbiddenAddress (address: string) {
  const family = isIP(address)
  if (family === 0) return true

  return forbiddenAddresses.check(address, family === 4 ? 'ipv4' : 'ipv6')
}

// Check addresses at connection time so DNS rebinding cannot be used to bypass the check
const publicAddressesLookup: LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, options, (err, address, family) => {
    if (err) return callback(err, address, family)

    const addresses = Array.isArray(address)
      ? address
      : [ { address, family } ]

    if (addresses.some(a => isForbiddenAddress(a.address))) {
      return callback(new Error(`${hostname} resolves to a forbidden address`), undefined, undefined)
    }

    return callback(null, address, family)
  })
}

async function doJSONRequest<T> (url: string) {
  const allowPrivateAddresses = isTestInstance()

  // IP literals (including normalized forms like "2130706433") do not trigger a DNS lookup
  const hostname = new URL(url).hostname.replace(/^\[|\]$/g, '')
  if (!allowPrivateAddresses && isIP(hostname) !== 0 && isForbiddenAddress(hostname)) {
    throw new Error(`${hostname} is a forbidden address`)
  }

  const abortController = new AbortController()

  const request = got<T>(url, {
    responseType: 'json',
    timeout: {
      request: REQUEST_TIMEOUT
    },
    followRedirect: false,
    dnsLookup: allowPrivateAddresses
      ? undefined
      : publicAddressesLookup,
    signal: abortController.signal
  })

  // Transferred bytes are counted after decompression
  // .on() returns the request promise, which is returned below
  void request.on('downloadProgress', ({ transferred, total }) => {
    if (transferred > MAX_REQUEST_RESPONSE_SIZE || (total ?? 0) > MAX_REQUEST_RESPONSE_SIZE) {
      abortController.abort(new Error(`Response of ${url} exceeds ${MAX_REQUEST_RESPONSE_SIZE} bytes`))
    }
  })

  return request
}

export {
  doJSONRequest
}
