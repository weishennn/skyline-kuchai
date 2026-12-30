// Only publish links to known storefronts. Short product URLs stay as URLs,
// so saving a layout never has to visit a shop or follow a redirect.
const retailers = new Set([
  'ikea.com',
  'wowshop.com.my',
  'electrolux.com.my',
  'ruma-home.com',
  'homepro.com.my',
  'sony.com.my',
  'secretlab.my',
  'ttracing.my',
  'shopee.com.my',
  'lazada.com.my',
  'secretlab.co',
  'secretlab.co.my',
  'joyd.my',
  'ychhome.com.my',
  'amazinghome.my',
  'fortytwo.my',
  'furnituredirect.com.my',
  'harveynorman.com.my',
  'ezbeli.com.my',
  'themrenovation.my',
  'kitchenz.com.my',
  'td-furniture.com',
  'comohome.com.my',
])
const shopHosts = new Set([
  'store1059.store.link',
  'my.shp.ee',
  'shope.ee',
  's.shopee.com.my',
  's.lazada.com.my',
  'c.lazada.com.my',
  'h5.lazada.com.my',
  'assets.secretlab.co',
])
const privatePath =
  /\/(?:account|my-account|profile|user|me|private|checkout|cart|orders?|login|auth|password|payment|reset|redirect|oauth|session|token)(?:\/|$)/i
const productId = /^(?:variant|(?:variant|variation|rmodel|model|sku|shop|item|product)_?id|sku)$/i

// Used both when a form is submitted and when a family snapshot is written.
// Keep numeric product selectors as strings to avoid rounding large model IDs.
export function sharedProductUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return ''
  try {
    const u = new URL(value)
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return ''
    const retailer = u.hostname.replace(/^(?:www|m|my|shop)\./, '')
    if (!retailers.has(retailer) && !shopHosts.has(u.hostname)) return ''
    const path = decodeURIComponent(u.pathname)
    if (path === '/' || privatePath.test(path) || /[\\\x00-\x1f]/.test(path)) return ''

    const link = new URL(u.origin + u.pathname)
    for (const [key, val] of u.searchParams) {
      if (productId.test(key) && /^\d+$/.test(val) && !link.searchParams.has(key))
        link.searchParams.set(key, val)
    }
    if (retailer === 'sony.com.my') {
      const sku = u.searchParams.get('sku')
      if (/^k-[a-z0-9-]{3,28}$/i.test(sku)) link.searchParams.set('sku', sku)
    }
    return link.href.length <= 1200 ? link.href : ''
  } catch {
    return ''
  }
}
