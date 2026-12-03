module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'Missing authorization token' });
  }

  try {
    const { square_customer_id } = req.body;

    if (!square_customer_id) {
      return res.status(400).json({ error: 'square_customer_id is required' });
    }

    const squareToken = process.env.SQUARE_ACCESS_TOKEN;
    if (!squareToken) {
      return res.status(500).json({ error: 'Square not configured' });
    }

    const locationId = 'LYWEP6QX2PFZN';

    const searchRes = await fetch('https://connect.squareup.com/v2/orders/search', {
      method: 'POST',
      headers: {
        'Square-Version': '2024-01-18',
        'Authorization': `Bearer ${squareToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        location_ids: [locationId],
        query: {
          filter: {
            customer_filter: {
              customer_ids: [square_customer_id],
            },
            state_filter: {
              states: ['COMPLETED'],
            },
          },
          sort: {
            sort_field: 'CLOSED_AT',
            sort_order: 'DESC',
          },
        },
        limit: 20,
      }),
    });

    const searchData = await searchRes.json();

    if (searchData.errors) {
      return res.status(400).json({ error: searchData.errors[0].detail });
    }

    const orders = (searchData.orders || []).map((order) => {
      const items = (order.line_items || []).map((item) => ({
        name: item.name || 'Item',
        quantity: item.quantity || '1',
        amount: item.total_money
          ? (parseInt(item.total_money.amount, 10) / 100).toFixed(2)
          : '0.00',
      }));

      const total = order.total_money
        ? (parseInt(order.total_money.amount, 10) / 100).toFixed(2)
        : '0.00';

      return {
        id: order.id,
        date: order.closed_at || order.created_at,
        state: order.state,
        total,
        currency: order.total_money?.currency || 'AUD',
        items,
      };
    });

    return res.status(200).json({ orders });
  } catch (err) {
    console.error('Orders fetch error:', err);
    return res.status(500).json({ error: 'Failed to fetch orders' });
  }
}
