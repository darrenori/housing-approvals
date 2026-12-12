const { checkPassword, setSession, readJson } = require('../lib/auth');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.SITE_PASSWORD) return res.status(503).json({ error: 'SITE_PASSWORD is not set in Vercel yet' });
  const { password } = await readJson(req);
  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 800));
    return res.status(401).json({ error: 'Wrong password' });
  }
  setSession(res);
  res.status(200).json({ ok: true });
};
