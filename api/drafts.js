const { requireAuth } = require('../lib/auth');
const gm = require('../lib/gmail');
const DEMO = [
  { id: 'demo1', threadId: 'd1', to: 'leasing@example-property.com', subject: 'Rental inquiry: 123 Sample St, January to December 2027', body: "Hi there,\n\nI hope you're well. Thank you for listing 123 Sample St; it looks lovely and we are very interested.\n\nThree friends and I are hoping to rent from 11 January 2027 to 18 December 2027. I'm currently overseas, so I can't visit in person, but I can be reached at darrennorii@gmail.com.\n\nThank you very much for your time.\n\nKind regards,\nDarren Ong" },
  { id: 'demo2', threadId: 'd2', to: 'manager@example-rentals.com', subject: 'Rental inquiry: 456 Demo Ave, January to December 2027', body: "Hi there,\n\nI hope you're well. Thank you for listing 456 Demo Ave. If you don't mind, could you please let me know whether it is still available for 11 January 2027?\n\nKind regards,\nDarren Ong" },
];
module.exports = async (req, res) => {
  if (!requireAuth(req, res)) return;
  if (!gm.configured()) return res.status(200).json({ demo: true, drafts: DEMO });
  try { res.status(200).json({ demo: false, drafts: await gm.listPending() }); }
  catch (e) { res.status(502).json({ error: e.message }); }
};
