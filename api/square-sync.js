const SUPABASE_URL = 'https://craxdxdldvoknszloeps.supabase.co';

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Missing authorization token' });

  const squareToken = process.env.SQUARE_ACCESS_TOKEN;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!squareToken || !serviceKey) return res.status(500).json({ error: 'Server not configured' });

  try {
    // Verify user via Supabase
    const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: serviceKey }
    });
    if (!userRes.ok) return res.status(401).json({ error: 'Invalid token' });
    const user = await userRes.json();

    const { full_name, phone } = req.body || {};
    const email = user.email;
    const userId = user.id;

    // Check if already synced
    const profileRes = await fetch(
      `${SUPABASE_URL}/rest/v1/ss_customers?id=eq.${userId}&select=square_customer_id`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    const profiles = await profileRes.json();

    if (profiles.length > 0 && profiles[0].square_customer_id) {
      return res.status(200).json({ square_customer_id: profiles[0].square_customer_id, existing: true });
    }

    // Search Square for existing customer by email
    let squareCustomerId = null;

    const searchRes = await fetch('https://connect.squareup.com/v2/customers/search', {
      method: 'POST',
      headers: {
        'Square-Version': '2024-01-18',
        Authorization: `Bearer ${squareToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query: { filter: { email_address: { exact: email } } } })
    });
    const searchData = await searchRes.json();

    if (searchData.customers && searchData.customers.length > 0) {
      squareCustomerId = searchData.customers[0].id;
    } else {
      // Create new Square customer
      const nameParts = (full_name || '').trim().split(' ');
      const createRes = await fetch('https://connect.squareup.com/v2/customers', {
        method: 'POST',
        headers: {
          'Square-Version': '2024-01-18',
          Authorization: `Bearer ${squareToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          idempotency_key: userId,
          email_address: email,
          given_name: nameParts[0] || '',
          family_name: nameParts.slice(1).join(' ') || '',
          phone_number: phone || undefined
        })
      });
      const createData = await createRes.json();
      if (createData.errors) return res.status(400).json({ error: createData.errors[0].detail });
      squareCustomerId = createData.customer.id;
    }

    // Upsert into ss_customers
    await fetch(`${SUPABASE_URL}/rest/v1/ss_customers`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates'
      },
      body: JSON.stringify({
        id: userId,
        email: email,
        phone: phone || null,
        full_name: full_name || null,
        square_customer_id: squareCustomerId,
        updated_at: new Date().toISOString()
      })
    });

    return res.status(200).json({ square_customer_id: squareCustomerId, existing: false });
  } catch (err) {
    console.error('Square sync error:', err);
    return res.status(500).json({ error: 'Failed to sync with Square' });
  }
};
