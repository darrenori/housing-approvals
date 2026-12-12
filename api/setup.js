// Visit once after deploy: https://YOUR-SITE/api/setup?key=SETUP_KEY  -> registers the Telegram webhook.
// Also shows chat IDs of anyone who has messaged the bot (to fill TELEGRAM_CHAT_ID).
const { call } = require('../lib/telegram');
module.exports = async (req, res) => {
  const key = process.env.SETUP_KEY;
  if (!key || req.query.key !== key) return res.status(401).send('no');
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const hook = await call('setWebhook', {
    url: `https://${host}/api/telegram`,
    secret_token: process.env.TELEGRAM_WEBHOOK_SECRET,
    allowed_updates: ['message'],
    drop_pending_updates: true,
  });
  res.status(200).json({ webhook: hook.ok ? 'registered' : hook, note: 'Message the bot once, then check /api/whoami?key=...' });
};
