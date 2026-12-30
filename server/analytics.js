import UAParser from 'ua-parser-js';

export function analytics(db) {
  const lookup = db.prepare('SELECT code, url FROM links WHERE code = ?');
  const record = db.prepare('INSERT INTO clicks VALUES (?, ?, ?, ?, ?)');
  const devices = db.prepare('SELECT device, count(*) AS clicks FROM clicks WHERE code = ? GROUP BY device');
  const daily = db.prepare(`
    SELECT substr(timestamp, 1, 10) AS date, count(*) AS clicks
    FROM clicks WHERE code = ? AND timestamp >= ? AND timestamp < ?
    GROUP BY date
  `);

  function redirect(req, res) {
    const link = lookup.get(req.params.code);
    if (!link) return res.status(404).send('Enlace inexistente');
    if (new URL(link.url).host === req.get('host').toLowerCase()) {
      return res.status(400).send('Destino circular');
    }
    const timestamp = new Date().toISOString();
    const agent = req.get('user-agent') || '';
    const referrer = req.get('referer') || null;
    res.set('Cache-Control', 'no-store').redirect(302, link.url);
    if (req.method !== 'GET') return;
    setImmediate(() => {
      try {
        const { device, browser, os } = new UAParser(agent).getResult();
        const type = device.type || (os.name ? 'desktop' : 'unknown');
        record.run(link.code, timestamp, type, browser.name || 'unknown', referrer);
      } catch (error) {
        console.error('Error al registrar clic', error.message);
      }
    });
  }

  function stats(req, res) {
    const link = lookup.get(req.params.code);
    if (!link) return res.status(404).json({ error: 'Enlace inexistente' });
    const byDevice = devices.all(link.code);
    const total = byDevice.reduce((sum, item) => sum + item.clicks, 0);
    const today = Date.now();
    const dates = Array.from({ length: 7 }, (_, i) =>
      new Date(today - (6 - i) * 86400000).toISOString().slice(0, 10));
    const rows = daily.all(link.code, dates[0], dates[6] + 'T24');
    const counts = new Map(rows.map(row => [row.date, row.clicks]));
    const byDay = dates.map(date => ({ date, clicks: counts.get(date) ?? 0 }));
    res.set('Cache-Control', 'no-store').json({ ...link, total, byDay, byDevice });
  }
  return { redirect, stats };
}
