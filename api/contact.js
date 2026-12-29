import { Resend } from 'resend'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { name, email, phone, about, message, form_type } = req.body
  if (!name || !email || !message) return res.status(400).json({ error: 'Name, email and message are required' })

  const resend = new Resend(process.env.RESEND_API_KEY)

  const type = form_type || 'Contact'
  const topic = about || 'General enquiry'

  try {
    await resend.emails.send({
      from: 'Still & Social Website <onboarding@resend.dev>',
      to: 'mattcappello1@gmail.com',
      replyTo: email,
      subject: `${type}: ${topic} — ${name}`,
      html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#F8F5EF;font-family:Georgia,'Times New Roman',serif">
<div style="max-width:580px;margin:0 auto;padding:48px 32px">

  <!-- Header -->
  <div style="text-align:center;padding-bottom:40px;border-bottom:1px solid #E3DBCF">
    <div style="font-size:18px;letter-spacing:0.3em;text-transform:uppercase;color:#2E2A28">Still &amp; Social</div>
    <div style="margin-top:12px;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#9F5136">${type}</div>
  </div>

  <!-- Subject -->
  <div style="padding:40px 0 32px;text-align:center">
    <div style="font-size:24px;font-weight:300;color:#2E2A28;line-height:1.4">${topic}</div>
    <div style="margin-top:8px;font-size:12px;color:#6B5F52">from ${name}</div>
  </div>

  <!-- Details -->
  <div style="background:#F1EBE2;padding:28px 28px 24px;margin-bottom:32px">
    <table style="width:100%;border-collapse:collapse;font-size:13px;color:#4A4340">
      <tr>
        <td style="padding:8px 0;width:90px;vertical-align:top;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#6B5F52">Name</td>
        <td style="padding:8px 0">${name}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;border-top:1px solid #E3DBCF;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#6B5F52">Email</td>
        <td style="padding:8px 0;border-top:1px solid #E3DBCF"><a href="mailto:${email}" style="color:#2E2A28">${email}</a></td>
      </tr>
      <tr>
        <td style="padding:8px 0;border-top:1px solid #E3DBCF;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#6B5F52">Phone</td>
        <td style="padding:8px 0;border-top:1px solid #E3DBCF">${phone ? `<a href="tel:${phone}" style="color:#2E2A28">${phone}</a>` : '<span style="color:#B8AC9B">Not provided</span>'}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;border-top:1px solid #E3DBCF;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#6B5F52">About</td>
        <td style="padding:8px 0;border-top:1px solid #E3DBCF">${topic}</td>
      </tr>
    </table>
  </div>

  <!-- Message -->
  <div style="padding:0 4px 40px">
    <div style="font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#6B5F52;margin-bottom:16px">Message</div>
    <div style="font-size:14px;line-height:1.9;color:#2E2A28;white-space:pre-line">${message}</div>
  </div>

  <!-- Reply button -->
  <div style="text-align:center;padding:32px 0;border-top:1px solid #E3DBCF">
    <a href="mailto:${email}?subject=Re: ${topic}" style="display:inline-block;padding:14px 32px;background:#2E2A28;color:#F8F5EF;text-decoration:none;font-size:11px;letter-spacing:0.2em;text-transform:uppercase">Reply to ${name.split(' ')[0]}</a>
  </div>

  <!-- Footer -->
  <div style="text-align:center;padding-top:32px;border-top:1px solid #E3DBCF">
    <div style="font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#B8AC9B">stillandsocial.com.au</div>
    <div style="margin-top:6px;font-size:10px;color:#B8AC9B">138 Main Road, Monbulk · Dandenong Ranges</div>
  </div>

</div>
</body>
</html>
      `,
    })
  } catch (err) {
    console.error('Resend error:', err)
    return res.status(500).json({ error: 'Failed to send message' })
  }

  return res.status(200).json({ success: true })
}
