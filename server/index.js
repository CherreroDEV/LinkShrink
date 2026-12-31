import express from 'express';
import Database from 'better-sqlite3';
import { shorten } from './shorten.js';
import { initialize } from './db.js';
import { rateLimit } from 'express-rate-limit';
import { analytics } from './analytics.js';

const app = express();
const db = initialize(new Database('linkshrink.db'));
const port = Number(process.env.PORT || 3000);

app.use(express.static('public'));
app.get('/assets/chart.js', (req, res) => {
  res.sendFile('node_modules/chart.js/dist/chart.umd.js', { root: process.cwd() });
});
app.post('/api/shorten', rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes. Vuelve a intentarlo en un minuto.' }
}), express.json({ limit: '8kb' }), shorten(db));

const { redirect, stats } = analytics(db);
app.get('/api/stats/:code', stats);
app.get('/:code', redirect);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.status === 413) return res.status(413).json({ error: 'Solicitud demasiado grande.' });
  if (error.status === 400) return res.status(400).json({ error: 'Solicitud inválida.' });
  console.error(error.message);
  res.status(500).json({ error: 'Error interno.' });
});

app.listen(port, () => console.log(`LinkShrink http://localhost:${port}`));
