// Lokaal draaien: node dev.mjs, daarna http://localhost:8080 of http://<ip-van-laptop>:8080 op je telefoon.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { networkInterfaces } from 'node:os';
import { maakLive } from './lib/live.mjs';

const SOORT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
const map = join(import.meta.dirname, 'public');
export const server = createServer(async (req, res) => {
  const pad = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const bestand = join(map, pad === '/' ? 'index.html' : pad);
  try {
    if (!bestand.startsWith(map)) throw 0;
    const data = await readFile(bestand);
    res.writeHead(200, { 'content-type': SOORT[extname(bestand)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(data);
  } catch { res.writeHead(404).end('Niet gevonden'); }
});
maakLive(server);
const poort = Number(process.env.PORT) || 8080;
server.listen(poort, () => {
  console.log(`Quiz draait op http://localhost:${poort}`);
  for (const n of Object.values(networkInterfaces()).flat()) if (n.family === 'IPv4' && !n.internal) console.log(`Op je wifi: http://${n.address}:${poort}`);
});
