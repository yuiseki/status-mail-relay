# status-mail-relay

Sends UptimeFlare notifications by email. UptimeFlare can only call webhooks, so its
`notification.webhook` becomes a list: the existing ntfy webhook, plus one that POSTs here.

```ts
{
  url: 'https://status-mail-relay.<account>.workers.dev/',
  method: 'POST',
  headers: { Authorization: 'Bearer <RELAY_TOKEN>' },
  payloadType: 'json',
  payload: { title: 'yuiseki.net status', message: '$MSG' },
}
```

The Worker checks the bearer token, then sends `message` as plain text with
`[title] <first line>` as the subject, through the `send_email` binding
(Cloudflare Email Sending; the `MAIL_FROM` domain must be onboarded).
A failed send answers 502, so it shows up in UptimeFlare's logs.

```sh
npm install
npm test && npm run typecheck
npx wrangler secret put RELAY_TOKEN
npx wrangler secret put MAIL_TO
npm run deploy
```
