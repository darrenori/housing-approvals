// Reads the housing Google Sheet through "Publish to web" CSV links (read-only, no Google login needed).
function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

async function fetchCsv(url) {
  if (!url) throw new Error('CSV link not set');
  const r = await fetch(url, { redirect: 'follow' });
  if (!r.ok) throw new Error('Sheet fetch failed: ' + r.status);
  return parseCsv(await r.text());
}

async function getBrief() {
  const rows = await fetchCsv(process.env.BRIEF_CSV_URL);
  const title = (rows[0] && rows[0][0]) || 'Daily brief';
  const hi = rows.findIndex((r) => (r[0] || '').trim() === 'Priority');
  const items = [];
  let groupMsg = '';
  for (const r of rows.slice(hi + 1)) {
    if (!r.some((x) => (x || '').trim())) continue;
    if ((r[0] || '').toLowerCase().startsWith('group chat')) { groupMsg = r[1] || ''; continue; }
    items.push({ pri: r[0], home: r[1], todo: r[2], type: r[3], deadline: r[4], draft: r[5], notes: r[6] });
  }
  return { title, items, groupMsg };
}

async function getTracker() {
  const rows = await fetchCsv(process.env.TRACKER_CSV_URL);
  const hi = rows.findIndex((r) => r.includes('Decision') && r.includes('Home'));
  if (hi < 0) throw new Error('Tracker header not found');
  const h = rows[hi];
  const col = (n) => h.findIndex((x) => x.replace(/’/g, "'").startsWith(n));
  const idx = {
    decision: col('Decision'), who: col("Who's"), status: col('Contact status'), home: col('Home'),
    comments: col('Comments'), rent: col('Rent'), reason: col('Reason'),
  };
  return rows.slice(hi + 1).filter((r) => (r[idx.home] || '').trim()).map((r) => ({
    decision: r[idx.decision], who: r[idx.who], status: r[idx.status], home: r[idx.home],
    comments: r[idx.comments], rent: r[idx.rent], reason: r[idx.reason],
  }));
}

function formatBrief(b) {
  const out = [b.title, ''];
  if (!b.items.length) out.push('Nothing needs you right now.');
  b.items.forEach((x, i) => {
    out.push(`${i + 1}. ${x.home} - ${x.todo}`);
    const bits = [x.type && `Type: ${x.type}`, x.deadline && `When: ${x.deadline}`, x.draft && `Draft: ${x.draft}`].filter(Boolean);
    if (bits.length) out.push('   ' + bits.join(' | '));
    if (x.notes) out.push('   ' + x.notes);
  });
  return out.join('\n');
}

function formatHomes(list) {
  const order = ['Application Pending', 'Application Submitted', 'View First', 'Shortlist', 'Review'];
  const live = list.filter((x) => x.decision !== 'Rejected');
  const out = [];
  for (const d of order) {
    const g = live.filter((x) => x.decision === d);
    if (!g.length) continue;
    out.push(`${d.toUpperCase()} (${g.length})`);
    g.forEach((x) => out.push(`- ${x.home}${x.rent ? ' ' + x.rent : ''} [${x.who || 'unassigned'}, ${x.status || '-'}]`));
    out.push('');
  }
  return out.join('\n') || 'No live homes.';
}

module.exports = { getBrief, getTracker, formatBrief, formatHomes };
