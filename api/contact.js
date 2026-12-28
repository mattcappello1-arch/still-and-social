export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { name, email, phone, about, message, form_type } = req.body
  if (!name || !email || !message) return res.status(400).json({ error: 'Name, email and message are required' })

  // Forward the message via email using Web3Forms (free tier, 250 emails/month)
  const accessKey = process.env.WEB3FORMS_KEY

  if (accessKey) {
    try {
      await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_key: accessKey,
          subject: `${form_type || 'Contact'}: ${about || 'General enquiry'} from ${name}`,
          from_name: 'Still & Social Website',
          name,
          email,
          phone: phone || 'Not provided',
          about: about || 'General',
          message,
        }),
      })
    } catch (err) {
      console.error('Email send error:', err)
    }
  } else {
    console.log('Contact form (no email key):', { name, email, phone, about, message, form_type })
  }

  return res.status(200).json({ success: true })
}
