import { createServer } from 'node:http';
import { onShutdown } from '@netlify/server';
import { maakLive } from '../../lib/live.mjs';

const server = createServer((req, res) => {
  const ok = req.url?.startsWith('/api/gezond');
  res.writeHead(ok ? 200 : 404, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
  res.end(ok ? 'ok' : 'Niet gevonden');
});
const live = maakLive(server);
onShutdown(() => live.sluit());

export default server;

// Eén exemplaar, want een spel leeft in het geheugen. Frankfurt, want de spelers zitten in Nederland
// en een buzzer moet snel zijn.
export const config = { path: '/api/*', region: 'fra', size: 'small', scale: { min: 0, max: 1 } };
