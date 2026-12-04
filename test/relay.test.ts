import { describe, expect, it } from 'vitest'
import { handle, type Env } from '../src/relay'

function env(sent: unknown[], fail = false): Env {
  return {
    RELAY_TOKEN: 'secret',
    MAIL_FROM: 'status@yuiseki.net',
    MAIL_TO: 'owner@example.com',
    EMAIL: {
      send: async (m: unknown) => {
        if (fail) throw new Error('E_DELIVERY_FAILED')
        sent.push(m)
        return { messageId: 'x' }
      },
    } as unknown as Env['EMAIL'],
  }
}

function req(body: unknown, token = 'secret', method = 'POST') {
  return new Request('https://relay.example/', {
    method,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  })
}

describe('relay', () => {
  it('rejects anything but POST', async () => {
    expect((await handle(req(null, 'secret', 'GET'), env([]))).status).toBe(405)
  })

  it('rejects a wrong token without sending', async () => {
    const sent: unknown[] = []
    expect((await handle(req({ message: 'm' }, 'nope'), env(sent))).status).toBe(401)
    expect(sent).toHaveLength(0)
  })

  it('rejects a body without a message', async () => {
    expect((await handle(req({ title: 't' }), env([]))).status).toBe(400)
  })

  it('sends the message as plain text with the title and first line as subject', async () => {
    const sent: any[] = []
    const r = await handle(
      req({ title: 'yuiseki.net status', message: '🔴 Taginfo is down.\nIssue: 502' }),
      env(sent)
    )
    expect(r.status).toBe(200)
    expect(sent).toHaveLength(1)
    expect(sent[0].to).toBe('owner@example.com')
    expect(sent[0].from).toEqual({ email: 'status@yuiseki.net', name: 'yuiseki.net status' })
    expect(sent[0].subject).toBe('[yuiseki.net status] 🔴 Taginfo is down.')
    expect(sent[0].text).toBe('🔴 Taginfo is down.\nIssue: 502')
  })

  it('reports a failed send as 502 so UptimeFlare logs it', async () => {
    expect((await handle(req({ message: 'm' }), env([], true))).status).toBe(502)
  })
})
