const crypto = require('crypto');
const COOKIE = 'hs_session';
const TTL = 60 * 60 * 24 * 7;
const secret = () => process.env.SESSION_SECRET || '';
const b64 = (b) => Buffer.from(b).toString('base64url');
function sign(exp) {
  const body = String(exp);
  const sig = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}
function safeEq(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}
function checkPassword(p) {
  const real = process.env.SITE_PASSWORD;
  if (!real || !secret()) return false;
  return safeEq(p || '', real);
}
function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((c) => {
    const i = c.indexOf('=');
    if (i > 0) out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim());
  });
  return out;
}
function isAuthed(req) {
  if (!secret()) return false;
  const v = parseCookies(req)[COOKIE];
  if (!v) return false;
  const [exp, sig] = v.split('.');
  if (!exp || !sig) return false;
  const good = sign(exp).split('.')[1];
  if (!safeEq(sig, good)) return false;
  return Number(exp) > Math.floor(Date.now() / 1000);
}
function setSession(res) {
  const exp = Math.floor(Date.now() / 1000) + TTL;
  res.setHeader('Set-Cookie', `${COOKIE}=${sign(exp)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${TTL}`);
}
function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`);
}
async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let s = '';
  for await (const c of req) s += c;
  try { return JSON.parse(s || '{}'); } catch { return {}; }
}
function requireAuth(req, res) {
  if (!isAuthed(req)) { res.status(401).json({ error: 'Not signed in' }); return false; }
  return true;
}
module.exports = { checkPassword, isAuthed, setSession, clearSession, readJson, requireAuth };
