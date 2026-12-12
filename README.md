# Housing approvals
Deploy: `npx vercel --prod` in this folder (or import via Vercel dashboard).
Env vars: SITE_PASSWORD, SESSION_SECRET (long random string), GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN (Gmail gmail.modify scope).
Without the Google vars the site runs in demo mode and sends nothing.

## Telegram bot (read-only)
Env vars (set in Vercel, never in code): TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, TELEGRAM_CHAT_ID (comma list ok), SETUP_KEY, CRON_SECRET, BRIEF_CSV_URL, TRACKER_CSV_URL. Optional AI answers: LLM_BASE_URL, LLM_API_KEY, LLM_MODEL.
Daily cron: /api/brief at 00:10 UTC (08:10 SGT). One-time: visit /api/whoami?key=SETUP_KEY after messaging the bot, then /api/setup?key=SETUP_KEY.
