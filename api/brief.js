// Runs daily from Vercel Cron: sends the morning brief to Telegram.
const { send, allowedChats } = require('../lib/telegram');
const { getBrief, formatBrief } = require('../lib/sheet');

module.exports = async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).send('no');
  try {
    const msg = formatBrief(await getBrief()) + '\n\nSend /homes for the full list or /help for commands.';
    for (const c of allowedChats()) await send(c, msg);
    return res.status(200).send('sent');
  } catch (e) {
    for (const c of allowedChats()) await send(c, 'Morning brief failed: ' + String(e.message || e).slice(0, 150));
    return res.status(200).send('error');
  }
};
