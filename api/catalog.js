// Returns rituals/shop products from Square catalog
// Products are identified by their variation IDs (stable)
const RITUALS_VARIATIONS = {
  'VLREUBVDQK5Z5FWGIZVGN44L': { slug: 'signature-candle', sort: 1 },
  'H7WO5CTS6VS74U4HUM5P7WSV': { slug: 'gift-of-pause', sort: 2 },
  'JHVISAL7J37Z6KZCJUJWTEUF': { slug: 'lemongrass-tea', sort: 3 },
  'BGJU6O4GI6TFLYOZFYZINNPT': { slug: 'jasmine-tea', sort: 4 },
  'L45DJGTWNJJ3UASGMOLBXY3W': { slug: 'peppermint-tea', sort: 5 },
  'MW6CGMI3LJPD2WQ655GFXRDI': { slug: 'tea-gift-pack', sort: 6 },
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600')

  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' })

  const SQUARE_ACCESS_TOKEN = process.env.SQUARE_ACCESS_TOKEN
  if (!SQUARE_ACCESS_TOKEN) return res.status(500).json({ error: 'Not configured' })

  try {
    const varIds = Object.keys(RITUALS_VARIATIONS)

    // Batch retrieve all variation objects
    const response = await fetch('https://connect.squareup.com/v2/catalog/batch-retrieve', {
      method: 'POST',
      headers: {
        'Square-Version': '2024-01-18',
        'Authorization': `Bearer ${SQUARE_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ object_ids: varIds, include_related_objects: true }),
    })

    const data = await response.json()
    if (!response.ok) {
      console.error('Square catalog error:', JSON.stringify(data))
      return res.status(500).json({ error: 'Failed to fetch catalog' })
    }

    const objects = data.objects || []
    const relatedObjects = data.related_objects || []

    // Build item map from related objects (parent items)
    const itemMap = {}
    for (const obj of relatedObjects) {
      if (obj.type === 'ITEM') {
        itemMap[obj.id] = obj.item_data
      }
    }

    const products = []

    for (const obj of objects) {
      if (obj.type !== 'ITEM_VARIATION') continue
      const vd = obj.item_variation_data || {}
      const meta = RITUALS_VARIATIONS[obj.id]
      if (!meta) continue

      const parentItem = itemMap[vd.item_id] || {}
      const price = vd.price_money || {}

      products.push({
        catalog_object_id: obj.id,
        item_id: vd.item_id,
        slug: meta.slug,
        sort: meta.sort,
        name: parentItem.name || vd.name || 'Unknown',
        description: parentItem.description || '',
        price: price.amount || 0,        // in cents
        price_display: `$${(price.amount || 0) / 100}`,
        currency: price.currency || 'AUD',
      })
    }

    products.sort((a, b) => a.sort - b.sort)

    return res.status(200).json({ products })
  } catch (err) {
    console.error('Catalog error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
