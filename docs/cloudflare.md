# Cloudflare Workers'a taşıma

Vercel'in ücretsiz planı ticari kullanıma (reklam) izin vermediği için site Cloudflare Workers'ın
ücretsiz planında çalışacak şekilde hazırlandı. Kod iki platformda da çalışır; `api/*.js` dosyaları
değişmedi, `worker/index.js` onları Cloudflare'de çalıştıran küçük bir adaptör.

| Vercel | Cloudflare |
|---|---|
| `vercel.json` crons | `wrangler.jsonc` → `triggers.crons` + `worker/index.js` → `CRONS` |
| rewrites / redirects | `worker/index.js` |
| Ortam değişkenleri | Worker → Settings → Variables and secrets |

## Gizli değerler (Worker → Settings → Variables and secrets → Add, tür: Secret)

- `ANTHROPIC_API_KEY`
- `SUPABASE_SERVICE_KEY`
- `CRON_SECRET`
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- `ADMIN_EMAILS`
- İsteğe bağlı: `ANTHROPIC_MODEL`, `INGEST_PER_REGION`, `INGEST_AUTO_PUBLISH`, `NEWS_RSS_US` …, `RESEND_API_KEY`, `REPORT_EMAIL`, `REPORT_FROM`

## Yerel deneme

```
npm run build
printf 'CRON_SECRET=test\n' > .dev.vars
npx wrangler dev --test-scheduled
curl "http://localhost:8787/cdn-cgi/handler/scheduled?cron=0+15+*+*+*"
```

## Not

Ücretsiz planda istek başına 10 ms CPU sınırı var (ağ beklemesi sayılmaz). Haber ajanı bunun
altında kalmalı; aşarsa Worker → Observability'de "Exceeded CPU" hatası görünür.
