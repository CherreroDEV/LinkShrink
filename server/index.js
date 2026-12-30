import express from 'express';
import Database from 'better-sqlite3';
import { shorten } from './shorten.js';
import { initialize } from './db.js';

const app = express();
const db = initialize(new Database('linkpulse.db'));
const port = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '8kb' }));
app.post('/api/shorten', shorten(db));

app.listen(port, () => console.log(`LinkPulse http://localhost:${port}`));
