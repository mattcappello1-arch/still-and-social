import { Resend } from 'resend'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { name, email, phone, about, message, form_type } = req.body
  if (!name || !email || !message) return res.status(400).json({ error: 'Name, email and message are required' })

  const resend = new Resend(process.env.RESEND_API_KEY)

  try {
    await resend.emails.send({
      from: 'Still & Social Website <onboarding@resend.dev>',
      to: 'info@stillandsocial.com',
      replyTo: email,
      subject: `${form_type || 'Contact'}: ${about || 'General enquiry'} from ${name}`,
      html: `
        <h2>${form_type || 'Contact Form'}</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Phone:</strong> ${phone || 'Not provided'}</p>
        <p><strong>About:</strong> ${about || 'General'}</p>
        <hr>
        <p>${message.replace(/\n/g, '<br>')}</p>
        <hr>
        <p style="color:#999;font-size:12px">Sent from stillandsocial.com.au</p>
      `,
    })
  } catch (err) {
    console.error('Resend error:', err)
    return res.status(500).json({ error: 'Failed to send message' })
  }

  return res.status(200).json({ success: true })
}
