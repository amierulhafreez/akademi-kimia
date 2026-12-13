import express from 'express';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sheetsHandler from './api/sheets.js';
import uploadReceiptHandler from './api/upload-receipt.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(express.json({ limit: '10mb' }));

app.all('/api/sheets', (req, res) => sheetsHandler(req, res));
app.all('/api/upload-receipt', (req, res) => uploadReceiptHandler(req, res));

const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir));

app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Akademi Kimia server listening on http://localhost:${PORT}`);
});
