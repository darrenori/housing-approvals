// Minimal Telegram helpers (no dependencies). Token comes only from env.
const API = (m) => `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${m}`;

function allowedChats() {
  return (process.env.TELEGRAM_CHAT_IDS || process.env.TELEGRAM_CHAT_ID || '')
    .split(',').map((s) => s.trim()).filter(Boolean);
}

async function call(method, body) {
  const r = await fetch(API(method), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  return r.json().catch(() => ({ ok: false }));
}

// Plain text only (no parse_mode) so landlord text can never break formatting.
async function send(chatId, text) {
  const chunks = [];
  let t = String(text || '');
  while (t.length > 3800) {
    let cut = t.lastIndexOf('\n', 3800);
    if (cut < 1000) cut = 3800;
    chunks.push(t.slice(0, cut));
    t = t.slice(cut);
  }
  chunks.push(t);
  for (const c of chunks) {
    await call('sendMessage', { chat_id: chatId, text: c, disable_web_page_preview: true });
  }
}

module.exports = { call, send, allowedChats };
