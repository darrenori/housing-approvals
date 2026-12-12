const { send, allowedChats } = require('../lib/telegram');
const { getBrief, getTracker, formatBrief, formatHomes } = require('../lib/sheet');
const { ask } = require('../lib/ask');

const HELP = `Housing bot (read-only). I never email landlords, apply, pay or call anyone.
/today - what you need to do now
/homes - live homes by priority
/home <name> - details and comments for one home
/group - group chat message to paste
/help - this list
You can also ask a normal question if the AI link is set up.`;

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(200).send('ok');
    const want = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (!want || req.headers['x-telegram-bot-api-secret-token'] !== want) return res.status(401).send('no');
    const m = (req.body && (req.body.message || req.body.edited_message)) || null;
    if (!m || !m.text) return res.status(200).send('ok');
    const chat = String(m.chat.id);
    if (!allowedChats().includes(chat)) return res.status(200).send('ok'); // silently ignore strangers
    const text = m.text.trim();
    const [cmdRaw, ...rest] = text.split(/\s+/);
    const cmd = cmdRaw.toLowerCase().replace(/@\w+$/, '');
    const arg = rest.join(' ').trim();
    try {
      if (cmd === '/start' || cmd === '/help') await send(chat, HELP);
      else if (cmd === '/today' || cmd === '/todo') await send(chat, formatBrief(await getBrief()));
      else if (cmd === '/homes') await send(chat, formatHomes(await getTracker()));
      else if (cmd === '/group') { const b = await getBrief(); await send(chat, b.groupMsg || 'No group message yet.'); }
      else if (cmd === '/home') {
        if (!arg) await send(chat, 'Usage: /home 931 Larkspur');
        else {
          const hits = (await getTracker()).filter((x) => x.home.toLowerCase().includes(arg.toLowerCase())).slice(0, 3);
          if (!hits.length) await send(chat, 'No home matches that.');
          for (const x of hits) {
            await send(chat, `${x.home}\n${x.decision} | ${x.who || 'unassigned'} | ${x.status || '-'} | ${x.rent || 'rent ?'}\n${x.comments ? 'Comments: ' + x.comments + '\n' : ''}${x.reason || ''}`);
          }
        }
      } else {
        const [b, t] = await Promise.all([getBrief(), getTracker()]);
        const ctx = formatBrief(b) + '\n\n' + t.map((x) => `${x.home} | ${x.decision} | ${x.who} | ${x.status} | ${x.rent} | comments: ${x.comments} | ${x.reason}`).join('\n');
        const a = await ask(text, ctx.slice(0, 24000));
        await send(chat, a || 'Try /today, /homes, /home <name> or /group.');
      }
    } catch (e) {
      await send(chat, 'Sorry, I could not read the sheet just now: ' + String(e.message || e).slice(0, 150));
    }
    return res.status(200).send('ok');
  } catch (e) {
    return res.status(200).send('ok');
  }
};
