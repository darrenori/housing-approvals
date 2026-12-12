const { requireAuth, readJson } = require('../lib/auth');
const gm = require('../lib/gmail');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!requireAuth(req, res)) return;
  if (!/application\/json/.test(req.headers['content-type'] || '')) return res.status(415).json({ error: 'JSON only' });
  const { action, id, to, subject, body } = await readJson(req);
  if (!id || !['approve', 'reject', 'save'].includes(action)) return res.status(400).json({ error: 'Bad request' });
  if (!gm.configured()) return res.status(200).json({ ok: true, demo: true, note: 'Demo mode: nothing was sent.' });
  try {
    if (action === 'save') await gm.update(id, to, subject, body || '');
    else if (action === 'approve') {
      if (body !== undefined) await gm.update(id, to, subject, body);
      await gm.approve(id);
    } else await gm.reject(id);
    res.status(200).json({ ok: true });
  } catch (e) { res.status(502).json({ error: e.message }); }
};
