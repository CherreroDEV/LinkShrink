import express from 'express';
import Database from 'better-sqlite3';
import { shorten } from './shorten.js';
import { initialize } from './db.js';

import { analytics } from './analytics.js';

const app = express();
const db = initialize(new Database('linkpulse.db'));
const port = Number(process.env.PORT || 3000);

app.use(express.static('public'));
app.get('/assets/chart.js', (req, res) => {
  res.sendFile('node_modules/chart.js/dist/chart.umd.js', { root: process.cwd() });
});
app.use(express.json({ limit: '8kb' }));
app.post('/api/shorten', shorten(db));

const { redirect, stats } = analytics(db);
app.get('/api/stats/:code', stats);
app.get('/:code', redirect);

app.listen(port, () => console.log(`LinkPulse http://localhost:${port}`));
