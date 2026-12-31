// Kiest uit de zoekresultaten van iTunes het origineel. Gedeeld door de tv en scripts/muziek.mjs.
const plat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const ANDERS = /\b(live|remix|mix|acoustic|demo|remake|version)\b/;
const NAMAAK = /karaoke|tribute|cover|instrumental|made famous|in the style|sped up|slowed|lullaby|8 bit|workout|ringtone/;

export function kies(resultaten, { artiest, titel }) {
  const a = plat(artiest), t = plat(titel);
  return resultaten.filter(r => {
    if (!r.previewUrl) return false;
    const ra = plat(r.artistName ?? ''), rt = plat(r.trackName ?? '');
    return ra.includes(a) && rt.startsWith(t) && !NAMAAK.test(`${ra} ${rt} ${plat(r.collectionName ?? '')}`);
  }).sort((x, y) => ANDERS.test(plat(x.trackName)) - ANDERS.test(plat(y.trackName)) || plat(x.trackName).length - plat(y.trackName).length)[0] ?? null;
}

export async function zoekFragment(m) {
  const u = new URL('https://itunes.apple.com/search');
  u.search = new URLSearchParams({ term: `${m.artiest} ${m.titel}`, country: 'NL', media: 'music', entity: 'song', limit: '25' });
  const res = await fetch(u, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`iTunes ${res.status}`);
  return kies((await res.json()).results ?? [], m);
}
