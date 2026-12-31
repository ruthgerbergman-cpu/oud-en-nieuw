// Zoekt de fragmenten rustig op en legt ze vast in lib/fragmenten.mjs: node scripts/muziek.mjs
// Apple staat ongeveer 20 zoekopdrachten per minuut toe, vandaar de pauze. Al gevonden liedjes slaat hij over.
import { writeFileSync } from 'node:fs';
import { RONDES } from '../lib/vragen.mjs';
import { zoekFragment } from '../public/kies.js';
const bestand = new URL('../lib/fragmenten.mjs', import.meta.url);
const bekend = { ...(await import(bestand).catch(() => ({}))).default };
const wacht = ms => new Promise(r => setTimeout(r, ms));
for (let keer = 0; keer < 12; keer++) for (const { muziek: m } of RONDES.flatMap(r => r.vragen).filter(v => v.muziek)) {
  const sleutel = `${m.artiest}|${m.titel}`;
  if (bekend[sleutel]) continue;
  try {
    const t = await zoekFragment(m);
    if (t) { bekend[sleutel] = t.previewUrl; writeFileSync(bestand, `// Gemaakt door scripts/muziek.mjs
export default ${JSON.stringify(bekend, null, 2)};
`); }
    console.log(t ? `OK   ${sleutel} => ${t.artistName} | ${t.trackName} | ${t.collectionName} | ${t.releaseDate?.slice(0, 4)}` : `MIST ${sleutel}`);
  } catch (e) { if (!/403|429/.test(e.message)) console.log('FOUT', sleutel, e.cause?.code ?? e.message); }
  await wacht(5000);
}
