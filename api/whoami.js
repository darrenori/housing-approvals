// Shows recent chat IDs that messaged the bot (only works BEFORE the webhook is set, via getUpdates; otherwise use /api/setup logs).
const { call } = require('../lib/telegram');
module.exports = async (req, res) => {
  const key = process.env.SETUP_KEY;
  if (!key || req.query.key !== key) return res.status(401).send('no');
  await call('deleteWebhook', {});
  const u = await call('getUpdates', {});
  const seen = {};
  ((u && u.result) || []).forEach((x) => { const c = x.message && x.message.chat; if (c) seen[c.id] = c.first_name || c.title || ''; });
  res.status(200).json({ chats: seen, next: 'Put the right ID in TELEGRAM_CHAT_ID, then visit /api/setup?key=... again.' });
};
