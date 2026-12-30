import { randomInt } from 'node:crypto';

const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
const reserved = new Set(['api', 'assets', 'favicon', 'index', 'robots']);

function destination(value, origin) {
  if (typeof value !== 'string' || value.length > 2048 ||
      !/^https?:\/\/[^/]/i.test(value) || /[\s\\\x00-\x1f\x7f]/.test(value)) return;
  const url = URL.parse(value);
  if (!url || url.username || url.password || url.host === new URL(origin).host) return;
  return url.href;
}

export function shorten(db) {
  const insert = db.prepare('INSERT INTO links VALUES (?, ?) ON CONFLICT(code) DO NOTHING');
  return (req, res) => {
    const origin = new URL(process.env.PUBLIC_ORIGIN || req.protocol + '://' + req.get('host')).origin;
    const { url, alias } = req.body ?? {};
    const target = destination(url, origin);
    if (target && new URL(target).host === req.get('host').toLowerCase()) {
      return res.status(400).json({ error: 'El destino apunta a LinkPulse.' });
    }
    if (!target) return res.status(400).json({ error: 'Introduce una URL HTTP o HTTPS externa vÃ¡lida.' });
    if (alias !== undefined && (typeof alias !== 'string' ||
        !/^[a-z0-9_-]{1,48}$/i.test(alias) || reserved.has(alias.toLowerCase()))) {
      return res.status(400).json({ error: 'Usa entre 1 y 48 letras, nÃºmeros, guiones o guiones bajos y evita nombres reservados.' });
    }
    for (let attempt = 0; attempt < 10; attempt++) {
      const code = alias ?? Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('');
      if (reserved.has(code)) continue;
      if (insert.run(code, target).changes) {
        return res.status(201).json({ code, shortUrl: origin + '/' + code });
      }
      if (alias) return res.status(409).json({ error: 'Este alias ya está en uso.' });
    }
    res.status(503).json({ error: 'No se pudo crear el enlace.' });
  };
}
