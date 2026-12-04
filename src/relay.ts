// Mail relay for UptimeFlare notifications. UptimeFlare only calls webhooks, so its notification config
// gets a second webhook pointing here, and this Worker sends the message by Cloudflare Email Sending.
export interface Env {
  EMAIL: SendEmail
  RELAY_TOKEN: string
  MAIL_FROM: string
  MAIL_TO: string
}

interface Payload {
  title?: unknown
  message?: unknown
}

export async function handle(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return new Response('method not allowed\n', { status: 405 })
  if (!env.RELAY_TOKEN || request.headers.get('authorization') !== `Bearer ${env.RELAY_TOKEN}`) {
    return new Response('unauthorized\n', { status: 401 })
  }

  let payload: Payload
  try {
    payload = await request.json()
  } catch {
    return new Response('body must be JSON\n', { status: 400 })
  }
  if (typeof payload.message !== 'string' || payload.message === '') {
    return new Response('message is required\n', { status: 400 })
  }
  const title = typeof payload.title === 'string' && payload.title !== '' ? payload.title : 'status'
  const firstLine = payload.message.split('\n')[0].trim()

  try {
    await env.EMAIL.send({
      to: env.MAIL_TO,
      from: { email: env.MAIL_FROM, name: title },
      subject: `[${title}] ${firstLine}`,
      text: payload.message,
    })
  } catch (e) {
    console.log('send failed: ' + String(e))
    return new Response('send failed\n', { status: 502 })
  }
  return new Response('sent\n', { status: 200 })
}

export default { fetch: handle } satisfies ExportedHandler<Env>
