import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import { initialize } from './db.js';

const app = express();
const db = initialize(new DatabaseSync('linkpulse.db'));
const port = Number(process.env.PORT || 3000);

app.listen(port, () => console.log(`LinkPulse http://localhost:${port}`));
