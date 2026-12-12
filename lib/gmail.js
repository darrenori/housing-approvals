const API = 'https://gmail.googleapis.com/gmail/v1/users/me';
const PENDING = 'Housing/Pending-Approval';
const CONTACTED = 'Housing/Contacted';
const REJECTED = 'Housing/Rejected';
const configured = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REFRESH_TOKEN);
let tok = { v: null, exp: 0 };
async function token() {
  if (tok.v && Date.now() < tok.exp) return tok.v;
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error('Google sign-in failed: ' + (j.error_description || j.error || r.status));
  tok = { v: j.access_token, exp: Date.now() + (j.expires_in - 60) * 1000 };
  return tok.v;
}
async function g(path, opts = {}) {
  const r = await fetch(API + path, {
    ...opts,
    headers: { Authorization: 'Bearer ' + (await token()), 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const t = await r.text();
  let j = {}; try { j = t ? JSON.parse(t) : {}; } catch {}
  if (!r.ok) throw new Error('Gmail ' + r.status + ': ' + (j.error && j.error.message || t.slice(0, 200)));
  return j;
}
async function labelId(name, create) {
  const { labels = [] } = await g('/labels');
  const f = labels.find((l) => l.name === name);
  if (f) return f.id;
  if (!create) return null;
  const c = await g('/labels', { method: 'POST', body: JSON.stringify({ name, labelListVisibility: 'labelShow', messageListVisibility: 'show' }) });
  return c.id;
}
const hdr = (m, n) => ((m.payload.headers || []).find((h) => h.name.toLowerCase() === n) || {}).value || '';
function bodyText(p) {
  if (!p) return '';
  if (p.mimeType === 'text/plain' && p.body && p.body.data) return Buffer.from(p.body.data, 'base64url').toString('utf8');
  for (const x of p.parts || []) { const t = bodyText(x); if (t) return t; }
  if (p.body && p.body.data) return Buffer.from(p.body.data, 'base64url').toString('utf8');
  return '';
}
async function listPending() {
  const pid = await labelId(PENDING, false);
  if (!pid) return [];
  const tl = await g('/threads?maxResults=50&labelIds=' + encodeURIComponent(pid));
  const threads = new Set((tl.threads || []).map((t) => t.id));
  if (!threads.size) return [];
  const dl = await g('/drafts?maxResults=100');
  const mine = (dl.drafts || []).filter((d) => threads.has(d.message.threadId));
  const out = [];
  for (const d of mine) {
    const full = await g('/drafts/' + d.id + '?format=full');
    const m = full.message;
    out.push({ id: d.id, threadId: m.threadId, to: hdr(m, 'to'), subject: hdr(m, 'subject'), body: bodyText(m.payload), snippet: m.snippet || '' });
  }
  return out;
}
function raw(to, subject, body) {
  const safe = (s) => String(s).replace(/[\r\n]+/g, ' ');
  const msg = [`To: ${safe(to)}`, `Subject: ${safe(subject)}`, 'Content-Type: text/plain; charset="UTF-8"', 'MIME-Version: 1.0', '', body].join('\r\n');
  return Buffer.from(msg, 'utf8').toString('base64url');
}
async function move(threadId, from, to) {
  const add = []; const rem = [];
  const t = await labelId(to, true); add.push(t);
  const f = await labelId(from, false); if (f) rem.push(f);
  await g('/threads/' + threadId + '/modify', { method: 'POST', body: JSON.stringify({ addLabelIds: add, removeLabelIds: rem }) });
}
async function getDraft(id) {
  const d = await g('/drafts/' + id + '?format=full');
  return { threadId: d.message.threadId, to: hdr(d.message, 'to'), subject: hdr(d.message, 'subject') };
}
async function update(id, to, subject, body) {
  const cur = await getDraft(id);
  await g('/drafts/' + id, { method: 'PUT', body: JSON.stringify({ message: { threadId: cur.threadId, raw: raw(to || cur.to, subject || cur.subject, body) } }) });
}
async function approve(id) {
  const cur = await getDraft(id);
  await g('/drafts/send', { method: 'POST', body: JSON.stringify({ id }) });
  await move(cur.threadId, PENDING, CONTACTED);
}
async function reject(id) {
  const cur = await getDraft(id);
  await move(cur.threadId, PENDING, REJECTED);
}
module.exports = { configured, listPending, update, approve, reject };
