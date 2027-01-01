import { app, esc, KLEUR, lees, bewaar, vergeet, verbind, blijfWakker, meld, tel, loopt, keusTekst, eerder, onthoudRondes } from './hulp.js';
import { mijnSleutel } from './app.js';
import { VAK } from './rad.js';

export function startMeester(code, claim) {
  const sleutel = mijnSleutel(), plek = `quiz-kopie-${code}`;
  let s = null, doel = 's', gekozen = null, door = true, tijd, open = false, weg = null, vorigeStand = 2, aangeraakt = false, eigen = ''; // eigen: wat de quizmaster zelf aan het typen is bij Teken het! of de bom
  blijfWakker();
  const lijn = verbind({
    hallo: () => ({ t: 'hallo', rol: 'meester', code, sleutel, claim, kopie: lees(plek) ?? undefined, eerder: eerder() }),
    staat: n => {
      if (!s) history.replaceState(null, '', `?r=${code}&m`);
      if ((!s || s.fase !== 'lobby') && n.fase === 'lobby') { gekozen = n.pauze?.straks.length ? new Set(n.pauze.straks) : null; if (s) door = true; } // wat nog zou komen staat al aangevinkt, anders een vers voorstel
      const oud = l => l.teams.some(t => t.leeftijd); if (s && !aangeraakt && !n.pauze && oud(s) !== oud(n)) gekozen = null; // met een leeftijd hoort de ronde met eigen vragen bij het voorstel
      onthoudRondes(n, s); s = n; bewaar(plek, s.kopie); bewaar('quiz-meester', { code, tijd: Date.now() }); teken();
    },
    nee: b => {
      if (b.reden === 'onbekend' && s) return void setTimeout(() => lijn.opnieuw(), 1500);
      lijn.stop(); if (b.reden !== 'onbekend') return geenPlek(!!s);
      app.innerHTML = '<div class="start"><h1>Dat lukt niet</h1><p class="uitleg">Deze kamer bestaat niet meer. Scan de quizmastercode opnieuw vanaf de tv.</p><button class="knop hoofd" onclick="location.reload()">Opnieuw proberen</button></div>';
    },
    dicht: reden => { if (reden === 4002) return geenPlek(true); app.innerHTML = '<div class="start"><h1>Elders geopend</h1><p class="uitleg">De quiz wordt nu op een ander scherm geleid.</p><button class="knop hoofd" onclick="location.reload()">Hier verdergaan</button></div>'; },
  });

  // Er is maar één quizmaster. Wie het niet of niet meer is, kan als team meedoen.
  function geenPlek(was) {
    clearInterval(tijd); weg = null; vergeet(plek); if (lees('quiz-meester')?.code === code) vergeet('quiz-meester');
    app.innerHTML = `<div class="start"><h1>${was ? 'Een ander is nu de quizmaster' : 'Er is al een quizmaster'}</h1><p class="uitleg">Moet jij het zijn? Beweeg de muis op de laptop, klik op <b>Andere quizmaster</b> en scan de nieuwe code.</p><a class="knop hoofd" href="/?r=${esc(code)}">Meedoen met een team</a></div>`;
  }

  const lijst = () => {
    const [k, v, a] = ['k', 'v', 'a'].map(d => s.rondes.filter(r => r.doel === d));
    if (doel === 'k') return [...k, ...a];
    if (doel === 'v') return [...v, ...a];
    return [...Array.from({ length: Math.max(k.length, v.length) }, (_, i) => [k[i], v[i]]).flat().filter(Boolean), ...a]; // samen: om en om
  };
  const tussen = r => !!(r.doe || r.rad); // doe-rondes en het rad komen tussen de andere rondes in
  const muziek = r => r.id.includes('-muziek'), vers = () => lijst().filter(r => !s.gespeeld.includes(r.id)), aan = () => vers().filter(r => gekozen.has(r.id));
  const vaker = r => r.id in s.eerder; // op een eerdere avond al gespeeld
  // Voorstel: ongeveer een uur en van alles wat. Rondes die op een eerdere avond al zijn gespeeld, komen als laatste in aanmerking.
  const zet = d => {
    doel = d;
    const samen = d === 's', soorten = [[r => r.soort === 'allen', 1], [r => r.soort === 'wie', samen ? 0 : 1], [r => !r.soort && !tussen(r) && !muziek(r), samen ? 1 : 2], [muziek, 1], [r => r.soort === 'eigen', s.teams.some(t => t.leeftijd) ? 1 : 0]];
    gekozen = new Set((samen ? ['k', 'v'] : [d]).flatMap(x => {
      const l = vers().filter(r => r.doel === x).sort((a, b) => vaker(a) - vaker(b));
      return soorten.flatMap(([past, n]) => l.filter(past).slice(0, n));
    }).map(r => r.id));
  };
  const dag = d => (d ? `gespeeld op ${new Date(`${d}T12:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })}` : 'eerder gespeeld');

  // Doe-rondes zijn een tussenronde: ze komen verdeeld tussen de gewone rondes in.
  const volgorde = () => {
    const gewoon = aan().filter(r => !tussen(r)), doen = aan().filter(tussen), n = gewoon.length;
    doen.forEach((r, i) => gewoon.splice(Math.ceil(n * (i + 1) / (doen.length + 1)) + i, 0, r));
    return gewoon.map(r => r.id);
  };

  const ploegen = () => `<section><h2>Stand</h2>${s.teams.length ? s.teams.map(t => `<div class="ploeg" style="--k:${KLEUR[t.kleur]}"><i></i><span class="n">${esc(t.naam)}${t.er ? '' : '<small>telefoon weg</small>'}</span>
    <button data-p="-1" data-t="${t.id}" aria-label="Punt eraf bij ${esc(t.naam)}">−</button><span class="p">${t.punten}</span><button data-p="1" data-t="${t.id}" aria-label="Punt erbij voor ${esc(t.naam)}">+</button>
    ${s.fase === 'lobby' || !t.er ? `<button data-weg="${t.id}" aria-label="${esc(t.naam)} verwijderen">${weg === t.id ? '?' : '×'}</button>` : ''}</div>`).join('') : '<p>Nog geen teams. Laat ze de code op de tv scannen.</p>'}</section>`;

  const WAT = { hints: 'beurt', teken: 'beurt', rad: 'beurt', bom: 'bom', groep: 'opdracht' };
  const DELEN = ['hints', 'teken', 'wie', 'bom'];
  const standen = () => `<div class="keuze vier">${['Uit', 'Zacht', 'Normaal', 'Hard'].map((t, i) => `<button data-deuntje="${i}" aria-pressed="${s.deuntje === i}">${t}</button>`).join('')}</div>`;

  const beeld = () => `<div class="keuze twee"><button data-rustig="0" aria-pressed="${!s.rustig}">Feestelijk</button><button data-rustig="1" aria-pressed="${s.rustig}">Rustig</button></div>`;

  // Kinderen van verschillende leeftijd: per team een leeftijd, wie er voorleest en hoeveel voorsprong het jongste kind krijgt.
  const keuze = (naam, l, nu) => `<div class="keuze">${l.map(([w, t]) => `<button data-${naam}="${w}" aria-pressed="${nu === w}">${t}</button>`).join('')}</div>`;
  const jaren = n => `${n}${n === 10 ? ' of ouder' : ''}`; // een leeftijd die aanstaat, gaat met een tweede tik weer uit
  function kinderen() {
    const met = s.teams.filter(t => t.leeftijd).sort((a, b) => a.leeftijd - b.leeftijd), [jong, oud] = [met[0], met.at(-1)], sec = met.length > 1 ? Math.min(5, oud.leeftijd - jong.leeftijd) * s.voorsprong : 0;
    return `<h2>Kinderen van verschillende leeftijd</h2><p>Vul per team de leeftijd in. In de kinderrondes krijgt ieder kind dan een eerlijke kans.${s.teams.some(t => t.leeftijd) ? ' Nog een keer tikken haalt de leeftijd weg.' : ''}</p>
      ${s.teams.map(t => `<div class="leeftijd" style="--k:${KLEUR[t.kleur]}"><b>${esc(t.naam)}</b><div>${[4, 5, 6, 7, 8, 9, 10].map(n => `<button data-jaar="${t.leeftijd === n ? '' : n}" data-t="${t.id}" aria-pressed="${t.leeftijd === n}" aria-label="${esc(t.naam)}: ${jaren(n)} jaar">${n === 10 ? '10+' : n}</button>`).join('')}</div></div>`).join('')}
      ${met.length ? `<p>Wie leest de kindervragen voor?</p>${keuze('lezer', [['tv', 'De tv'], ['zelf', 'Ik zelf'], ['uit', 'Niemand']], s.voorlezen)}
        <p>${s.voorlezen === 'uit' ? 'De knoppen gaan meteen open.' : s.voorlezen === 'zelf' ? 'Jij opent de knoppen als je klaar bent met lezen.' : s.stem === false ? '<b>De laptop heeft geen Nederlandse stem.</b> Lees de vragen zelf voor, of open de quiz op de laptop in Microsoft Edge of Google Chrome.' : 'De knoppen gaan pas open als de vraag is voorgelezen.'}</p>
        ${s.voorlezen === 'tv' && s.stem ? '<button class="knop" data-stemproef>Laat de stem horen</button>' : ''}
        <p>Voorsprong bij het drukken</p>${keuze('voor', [[0, 'Geen'], [1, 'Klein'], [2, 'Groot']], s.voorsprong)}
        <p>${!s.voorsprong ? 'Alle knoppen gaan tegelijk open.' : sec ? `De knop van ${esc(oud.naam)} (${jaren(oud.leeftijd)}) gaat ${sec === 1 ? '1 seconde' : `${sec} seconden`} later open dan die van ${esc(jong.naam)} (${jong.leeftijd}).` : met.length < s.teams.length ? 'Vul ook bij de andere teams een leeftijd in. Zonder leeftijd hoeft een team niet te wachten.' : 'Hoe jonger het kind, hoe eerder de knop opengaat.'}</p>` : ''}`;
  }

  function lobby() {
    if (!gekozen) zet(doel);
    const n = aan().length, l = vers(), klaar = lijst().filter(r => !l.includes(r)), min = aan().reduce((a, r) => a + r.aantal * (r.doe === 'groep' ? 3 : r.soort === 'allen' ? 1 : r.soort === 'eigen' ? .7 : 1.4), 0);
    const rij = r => `<label><input type="checkbox" data-ronde="${r.id}"${gekozen.has(r.id) ? ' checked' : ''}><span>${esc(r.naam)}${vaker(r) ? `<em>${dag(s.eerder[r.id])}</em>` : ''}</span><small>${r.vanaf && tussen(r) ? `vanaf ${r.vanaf} jaar` : r.doe === 'groep' ? `${r.aantal} opdrachten` : tussen(r) ? `${r.aantal || 3} beurten` : r.vanaf ? `vanaf ${r.vanaf} jaar` : doel === 's' ? 'volwassenen' : `${r.aantal} vragen`}</small></label>${r.rad && gekozen.has(r.id) ? `<div class="raddelen"><p>Wat staat er op het rad?</p>${DELEN.map(d => `<button data-deel="${d}" aria-pressed="${s.radDelen.includes(d)}">${VAK[d].naam}</button>`).join('')}</div>` : ''}`;
    return `${tvMelding()}${pauze()}<section><h2>Voor wie is de quiz?</h2><div class="keuze">${[['k', 'Kinderen'], ['v', 'Volwassenen'], ['s', 'Samen']].map(([d, t]) => `<button data-doel="${d}" aria-pressed="${doel === d}">${t}</button>`).join('')}</div>
      ${doel === 's' ? '<p>Een kinderronde en een volwassenenronde wisselen elkaar af.</p>' : ''}</section>
      ${doel !== 'v' && s.teams.length ? `<section>${kinderen()}</section>` : ''}
      <section class="rondekeus"><h2>Rondes${n ? ' <button data-wis>Alles uit</button>' : ''}</h2>${l.length ? '' : '<p>Alles is gespeeld. Geef hieronder een ronde vrij om hem nog eens te doen.</p>'}
      ${[['Antwoorden op de telefoon', r => r.soort === 'allen'], ['Ieder op het eigen niveau', r => r.soort === 'eigen'], ['Vragenrondes', r => !['allen', 'eigen'].includes(r.soort) && !muziek(r) && !tussen(r)]].map(([kop, past]) => (l.some(past) ? `<h3>${kop}</h3>${l.filter(past).map(rij).join('')}${past({ soort: 'eigen' }) && !past({}) ? `<p>${s.teams.some(t => t.leeftijd) ? 'Elk team krijgt om de beurt een vraag die bij de leeftijd past.' : 'Vul hierboven per team de leeftijd in, anders krijgt iedereen vragen voor 8 jaar en ouder.'} Je kunt deze ronde vaker kiezen, want er komen steeds nieuwe vragen.</p>` : ''}` : '')).join('')}${l.some(muziek) ? `<h3>Muziekrondes</h3>${l.filter(muziek).map(rij).join('')}` : ''}
      ${l.some(tussen) ? `<h3>Doe-rondes</h3>${l.filter(tussen).map(rij).join('')}<p>Deze komen tussen de andere rondes in. Je kunt ze vaker kiezen, want er komen steeds nieuwe opdrachten.</p>` : ''}
      ${klaar.length ? `<h3>Al gespeeld, op slot</h3>${klaar.map(r => `<div class="klaar"><s>${esc(r.naam)}</s><button data-vrij="${r.id}">${weg === r.id ? 'Zeker?' : 'Vrijgeven'}</button></div>`).join('')}` : ''}</section>
      ${s.teams.some(t => t.punten) ? `<section><h2>Punten</h2><div class="keuze twee"><button data-door="1" aria-pressed="${door}">Tellen door</button><button data-door="0" aria-pressed="${!door}">Vanaf nul</button></div></section>` : ''}
      <section><h2>Spelregels</h2><p>Tijd na het drukken</p><div class="keuze twee">${[15, 20].map(t => `<button data-tijd="${t}" aria-pressed="${s.tijd === t}">${t} seconden</button>`).join('')}</div>
        <p>Fout antwoord</p><div class="keuze twee"><button data-aftrek="1" aria-pressed="${s.aftrek}">1 punt eraf</button><button data-aftrek="0" aria-pressed="${!s.aftrek}">Kost niets</button></div>
        <p>Dit geldt voor volwassenen. Kinderen hebben altijd 20 seconden en verliezen geen punten.</p></section>
      <section><h2>Beeld op de tv</h2>${beeld()}<p>Wordt het beeld blokkerig of hapert het? Kies Rustig: dan beweegt er bijna niets meer. De tv onthoudt dat voor de volgende keer.</p></section>
      <section><h2>Quizmuziekje</h2>${standen()}<p>Tik op een stand en je hoort hem meteen op de tv. Het muziekje klinkt bij vragen zonder liedje en tijdens de zandloper.</p></section>${ploegen()}
      <div class="balk"><div><button class="knop hoofd" data-doe="start"${s.teams.length && n ? '' : ' disabled'}>${!s.teams.length ? 'Wacht op teams' : n ? `Start: ${n} ${n === 1 ? 'ronde' : 'rondes'}, ± ${Math.max(5, Math.round(min / 5) * 5)} min` : 'Kies een ronde'}</button></div></div>`;
  }

  // De quizmaster is midden in een ronde teruggegaan. Eén tik en het spel gaat verder waar het was.
  const pauze = () => (!s.pauze ? '' : `<section><h2>${esc(s.pauze.naam)} staat op pauze</h2><p>${s.pauze.vraag ? `Jullie waren bij ${WAT[s.pauze.doe] ?? 'vraag'} ${s.pauze.vraag} van ${s.pauze.aantal}.` : 'Deze ronde moest nog beginnen.'} Kies hieronder andere rondes, of ga verder.</p>
    <button class="knop" data-doe="verder">Ga verder waar je was</button></section>`);

  const tvMelding = () => (s.tvOud ? `<section class="let"><h2>De tv heeft de nieuwste versie nog niet</h2><p>Ververs de pagina op de tv (F5) en klik op “Verder met de quiz”. De punten blijven staan.</p></section>`
    : !s.tvEr ? '<section class="let"><h2>De tv is niet verbonden</h2><p>Open de quiz op de tv en klik op “Verder met de quiz”.</p></section>' : '');

  // Het rad: het team draait zelf, maar de quizmaster kan het ook doen als hun telefoon niet meewerkt.
  function radKaart(t) {
    const { staat, delen, dubbel } = s.rad, d = VAK[staat], kop = `<section class="beurtnu" style="--k:${KLEUR[t?.kleur ?? 0]}"><span>${esc(t?.naam ?? '')}</span></section>`;
    if (staat === 'wacht') return [`${kop}<section><h2>Aan het rad!</h2><p>Dit team tikt op de eigen telefoon op DRAAI! Werkt dat niet, draai dan hier.</p></section>`, '<button class="knop" data-doe="volgende">Draai voor ze</button>'];
    if (staat === 'draait') return [`${kop}<section><h2>Het rad draait</h2><p>Kijk op de tv.</p></section>`, '<button class="knop" disabled>Even wachten…</button>'];
    const kaart = `${kop}<section><div class="aw woord" style="--k:${d.kleur}"><b>${d.naam}</b></div><p>${dubbel && staat !== 'dubbel' ? 'Dit telt dubbel! ' : ''}${d.uitleg}</p></section>`;
    if (staat === 'dubbel') return [kaart, '<button class="knop" data-doe="volgende">Draai voor ze</button>'];
    if (staat === 'kies') return [`${kop}<section><div class="aw woord"><b>${d.naam}</b></div><p>Het team kiest op de eigen telefoon. Je kunt het ook hier aantikken.</p></section>`, delen.map(x => `<button class="knop" data-radkies="${x}">${VAK[x].naam}</button>`).join('')];
    return [kaart, `<button class="knop hoofd" data-doe="volgende">Start ${d.naam}</button>`];
  }

  // Teken het!: eerst kiest de quizmaster een woord, uit de lijst of zelf bedacht. Daarna start de tijd.
  function kiesTekening(v, t) {
    const kop = `<section class="beurtnu" style="--k:${KLEUR[t?.kleur ?? 0]}"><span>${esc(t?.naam ?? '')}</span></section>`;
    if (v.gekozen && v.doe === 'bom') return [`${kop}<section><p>${v.soortBom ? 'De bom wordt een puzzel:' : 'Lees dit straks hardop voor:'}</p><div class="aw woord"><b>${esc(v.antwoord)}</b></div><p>${esc(t?.naam ?? 'Dit team')} begint. Hij knalt na 20 tot 60 seconden. Niemand weet wanneer, ook jij niet.</p></section>`,
      '<button class="knop" data-doe="wissel">Iets anders</button><button class="knop hoofd" data-doe="volgende">Steek de lont aan</button>'];
    if (v.gekozen) return [`${kop}<section><p>Dit gaat de tekenaar tekenen:</p><div class="aw woord"><b>${esc(v.antwoord)}</b></div><p>De tekenaar ziet het op de telefoon van het team. Kan die nog niet lezen? Fluister het even in.</p>${v.tijden ? `<h2>Hoeveel tijd?</h2><div class="tijdkeus">${v.tijden.map(x => `<button class="knop" data-sec="${x}" aria-pressed="${x === v.sec}">${x} seconden</button>`).join('')}</div>` : ''}</section>`,
      `<button class="knop" data-doe="wissel">Iets anders</button><button class="knop hoofd" data-doe="volgende">Start ${v.sec} seconden</button>`];
    const soorten = [...new Set(s.woorden.map(w => w.soort))], bom = v.doe === 'bom';
    return [`${kop}${bom ? `<section><h2>Puzzelbom</h2><p>Pas met het goede antwoord springt hij door. De telefoon kijkt het zelf na.</p><div class="tijdkeus">${s.puzzels.map(p => `<button class="knop" data-puzzel="${p.id}">${p.naam}</button>`).join('')}</div></section>` : ''}<section><h2>${bom ? 'Of: noem iets' : 'Wat gaat dit team tekenen?'}</h2><form id="zelf"><label for="eigen">Bedenk zelf iets</label><div class="rij"><input id="eigen" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="Bijvoorbeeld: ${bom ? 'dingen op zolder' : 'tante in de sloot'}"><button class="knop">Kies</button></div></form></section>
      <section class="woorden"><h2>Of kies uit de lijst</h2>${soorten.map(x => `<h3>${esc(x)}</h3><div class="woordrij">${s.woorden.filter(w => w.soort === x).map(w => `<button data-woord="${w.id}"${w.al ? ' class="al"' : ''}>${esc(w.woord)}</button>`).join('')}</div>`).join('')}<p>Doorgestreept is al een keer ${bom ? 'geweest' : 'getekend'}. Kiezen kan dan nog steeds.</p></section>`,
    '<button class="knop hoofd" data-verras>Verras me</button>'];
  }

  // Kaart en knoppen van een doe-opdracht.
  const punten = n => (n === 1 ? '1 punt' : `${n} punten`);
  // De bom tikt. Bij "noem iets" let de quizmaster op of het antwoord telt, een puzzel kijkt de telefoon zelf na.
  function bomKaart(v, t) {
    const { n, van, puzzel } = s.bom, wie = van && s.teams.find(x => x.id === van), kop = `<section class="beurtnu" style="--k:${KLEUR[t?.kleur ?? 0]}"><span>${esc(t?.naam ?? '')} heeft de bom</span></section>`;
    const door = `<button class="knop" data-bomdoor="${n}">Door voor ze</button>`;
    if (puzzel) return [`${kop}<section><p>${puzzel.kop ? `${esc(puzzel.kop)} ` : ''}${esc(puzzel.vraag)}</p><div class="aw woord"><b>${esc(puzzel.antwoord)}</b></div><p>De telefoon van het team kijkt het na. Jij hoeft niets te doen.</p></section>`, door];
    return [`${kop}<section><div class="aw woord"><b>${esc(v.antwoord)}</b></div><p>Klopt een antwoord niet, of is het al genoemd? Tik op Telt niet, dan gaat de bom terug.</p></section>`,
      `${door}<button class="knop nee" data-bomterug="${n}" data-wie="${van ?? ''}"${wie ? '' : ' disabled'}>Telt niet${wie && s.teams.length > 1 ? `<small>terug naar ${esc(wie.naam)}</small>` : ''}</button>`];
  }
  function doeOpdracht(v, t) {
    const keer = s.dubbel ? 2 : 1;
    if (s.fase === 'bom') return bomKaart(v, t);
    if (['teken', 'bom'].includes(v.doe) && s.fase === 'opdracht') return kiesTekening(v, t);
    if (!v.gekozen) return [`<section class="beurtnu" style="--k:${KLEUR[t?.kleur ?? 0]}"><span>${esc(t?.naam ?? '')}</span></section><section><h2>Gewoon of moeilijk?</h2><p>Het team kiest op de eigen telefoon. Je kunt het ook hier aantikken.</p></section>`,
      `<button class="knop" data-zwaar="0">Gewoon<small>${punten(keer)}</small></button><button class="knop" data-zwaar="1">Moeilijk<small>${punten(3 * keer)}</small></button>`];
    const teken = v.doe === 'teken', hints = v.doe === 'hints' || teken, tel = s.fase === 'doen' ? '<span class="tel" data-tel>0</span>' : '';
    const kop = hints ? `<section class="beurtnu" style="--k:${KLEUR[t?.kleur ?? 0]}"><span>${esc(t?.naam ?? '')}</span>${tel}</section>` : tel ? `<section class="beurtnu" style="--k:var(--vonk)"><span>Alle teams</span>${tel}</section>` : '';
    const uitleg = { opdracht: hints ? 'Laat dit alleen zien aan degene die het gaat uitbeelden:' : 'Lees de opdracht voor. De teams beginnen als jij de tijd start.', oordeel: 'Wie krijgt de 5 punten? Tik op een of meer teams.' }[s.fase] ?? '';
    const kaart = hints ? `<section>${uitleg ? `<p>${uitleg}</p>` : ''}<div class="aw woord">${teken ? '' : `<small>${esc(v.tekst)}</small>`}<b>${esc(v.antwoord)}</b></div><p>${teken ? 'Geen letters, geen cijfers en niet praten. De tekening zie je op de tv.' : 'Alleen gebaren. Niet praten en geen geluid maken.'}</p>${s.fase === 'opdracht' && v.niveau != null ? `<p>Gekozen: <b>${v.niveau ? 'moeilijk' : 'gewoon'}, ${punten((v.niveau ? 3 : 1) * keer)}</b></p><button class="knop" data-zwaar="${v.niveau ? 0 : 1}">Verkeerd getikt? Maak er ${v.niveau ? 'gewoon' : 'moeilijk'} van</button>` : ''}</section>`
      : `<section>${uitleg ? `<p>${uitleg}</p>` : ''}<h2>${esc(v.titel)}</h2><p class="vr">${esc(s.fase === 'oordeel' ? v.na : v.tekst)}</p><div class="aw"><small>${esc(v.noot)}</small></div>
        ${s.fase === 'oordeel' ? s.teams.map(x => `<button class="knop kroon" style="--k:${KLEUR[x.kleur]}" data-kroon="${x.id}" aria-pressed="${s.winnaars.includes(x.id)}">${esc(x.naam)}</button>`).join('') : ''}</section>`;
    const balk = s.fase === 'opdracht' ? `<button class="knop" data-doe="wissel">${hints ? 'Ander woord' : 'Andere opdracht'}</button><button class="knop hoofd" data-doe="volgende">Start ${v.sec} seconden</button>`
      : s.fase === 'oordeel' ? `<button class="knop hoofd" data-doe="volgende">${s.winnaars.length ? `Geef ${s.winnaars.length === 1 ? '' : `${s.winnaars.length} teams `}5 punten` : 'Niemand krijgt punten'}</button>`
        : hints ? `<button class="knop nee" data-doe="fout">Niet geraden${s.kostPunt ? '<small>1 punt eraf</small>' : ''}</button><button class="knop ja" data-doe="goed">Geraden${v.niveau != null || s.dubbel ? `<small>${punten((v.niveau ? 3 : 1) * keer)}</small>` : ''}</button>` : '<button class="knop hoofd" data-doe="klaar">Stop de tijd</button>';
    return [kop + kaart, balk];
  }

  const nogeens = () => (s.voorlees === 'tv' ? '<button class="knop" data-nogeens>Lees nog een keer voor</button>' : '');
  const opties = v => (v.opties ? `<p>${v.opties.map((o, i) => `${v.plaatjes ? `${v.plaatjes[i]} ` : v.opties.length > 2 ? `${'ABCD'[i]}: ` : ''}${esc(o)}`).join('<br>')}</p>` : '');

  function spel() {
    const v = s.vraag, t = s.beurt && s.teams.find(x => x.id === s.beurt), inBeurt = s.fase === 'beurt' || s.fase === 'tijdom';
    let kaart = '', balk = '';
    if (s.rad) [kaart, balk] = radKaart(t);
    else if (v?.doe && s.fase !== 'antwoord') [kaart, balk] = doeOpdracht(v, t);
    else if (s.fase === 'ronde') { kaart = `<section><h2>${esc(s.ronde.naam)}</h2><p>${esc(s.ronde.intro)}</p></section>`; balk = `<button class="knop hoofd" data-doe="volgende">${s.ronde.rad ? 'Naar het rad' : { hints: 'Eerste beurt', teken: 'Eerste beurt', bom: 'Eerste bom', groep: 'Eerste opdracht' }[s.ronde.doe] ?? 'Eerste vraag'}</button>`; }
    else if (s.fase === 'einde') { kaart = '<section><h2>De quiz is klaar</h2><p>De winnaar staat op de tv. Zin in meer? De teams blijven staan en je kiest zelf of de punten doortellen.</p></section>'; balk = '<button class="knop hoofd" data-doe="lobby">Nog een rondje</button>'; }
    else if (s.fase === 'lees') {
      const zelf = s.voorlees === 'zelf';
      kaart = `${t ? `<section class="beurtnu" style="--k:${KLEUR[t.kleur]}"><span>Een vraag voor ${esc(t.naam)}</span></section>` : ''}<section><h2>${zelf ? 'Lees de vraag hardop voor' : 'De tv leest de vraag voor'}</h2><p>${zelf ? `${s.voorlezen === 'tv' ? 'De tv kan nu niet voorlezen. ' : ''}${v.opties ? 'Lees ook de antwoorden voor. ' : ''}De knoppen blijven dicht tot je hieronder tikt.` : 'Daarna gaan de knoppen vanzelf open.'}</p><p class="vr">${v.emoji ?? ''} ${esc(v.tekst)}</p>${v.hulp ? `<p>${esc(v.hulp)}</p>` : ''}${opties(v)}<div class="aw"><b>${esc(v.antwoord)}</b>${v.noot ? `<small>${esc(v.noot)}</small>` : ''}</div></section>`;
      balk = `<button class="knop${zelf ? ' hoofd' : ''}" data-doe="volgende">${zelf ? 'Voorgelezen, open de knoppen' : 'Niet wachten, open de knoppen'}</button>`;
    }
    else if (s.fase === 'kies' && v.soort === 'eigen') {
      kaart = `<section class="beurtnu" style="--k:${KLEUR[t?.kleur ?? 0]}"><span>${esc(t?.naam ?? '')} ${s.klaar.length ? 'heeft gekozen' : 'mag kiezen'}</span></section><section><p>Dit team kiest op de eigen telefoon. Er loopt geen klok.</p><p class="vr">${v.emoji ?? ''} ${esc(v.tekst)}</p>${opties(v)}<div class="aw"><b>${esc(v.antwoord)}</b>${v.noot ? `<small>${esc(v.noot)}</small>` : ''}</div>${nogeens()}</section>`;
      balk = '<button class="knop" data-doe="volgende">Sla deze vraag over</button>';
    }
    else if (s.fase === 'kies' || s.fase === 'dicht') {
      const dicht = s.fase === 'dicht';
      kaart = `<section class="beurtnu" style="--k:var(--vonk)"><span>${dicht ? 'De antwoorden zijn binnen' : `${s.klaar.length} van ${s.teams.length} klaar`}</span>${dicht ? '' : '<span class="tel" data-tel>0</span>'}</section>
        <section><p class="vr">${esc(v.tekst)}</p>${opties(v)}<div class="aw"><b>${esc(v.antwoord)}</b>${v.noot ? `<small>${esc(v.noot)}</small>` : ''}</div>
        ${dicht ? `<p>${s.teams.map(x => `${esc(x.naam)}: <b>${esc(keusTekst(v, s.keuzes[x.id]))}</b>`).join('<br>')}</p>` : nogeens()}</section>`;
      balk = dicht ? '<button class="knop hoofd" data-doe="volgende">Laat het antwoord zien</button>' : '<button class="knop" data-doe="klaar">Stop de tijd</button>';
    }
    else if (s.bom) {
      const bij = s.teams.find(x => x.id === s.bom.bij);
      kaart = `<section><h2>BOEM!</h2><p>De bom knalde bij ${esc(bij?.naam ?? 'een team dat weg is')}. ${s.gestraft.length ? 'Dat kost 1 punt.' : s.winnaars.length ? 'De andere teams krijgen er een punt bij.' : ''}</p>${s.bom.puzzel ? `<div class="aw"><small>${esc(s.bom.puzzel.vraag)}</small><b>${esc(s.bom.puzzel.antwoord)}</b></div>` : ''}</section>`;
      balk = '<button class="knop hoofd" data-doe="volgende">Volgende</button>';
    }
    else {
      const wie = v.tips && !t && s.fase === 'open' ? `<section class="beurtnu" style="--k:var(--vonk)"><span>Nu ${v.waarde === 1 ? '1 punt' : `${v.waarde} punten`} waard</span><span class="tel" data-tel>0</span></section>` : '';
      kaart = `${wie}${t ? `<section class="beurtnu" style="--k:${KLEUR[t.kleur]}"><span>${esc(t.naam)}</span><span class="tel"${s.fase === 'beurt' ? ' data-tel' : ''}>0</span></section>` : ''}
        <section><p class="vr">${v.emoji ?? ''} ${esc(v.titel ?? v.tekst)}</p>${opties(v)}
        <div class="aw"><b>${esc(v.antwoord)}</b>${v.noot && v.doe !== 'groep' ? `<small>${esc(v.noot)}</small>` : ''}</div>${v.tips ? `<ol class="tips">${v.tips.map((x, i) => `<li${i < v.getoond ? '' : ' class="nog"'}>${esc(x)}</li>`).join('')}</ol>` : ''}
        ${s.fase === 'antwoord' && s.winnaars.length ? `<p>${s.winst === 1 ? '1 punt' : `${s.winst} punten`} voor ${s.teams.filter(x => s.winnaars.includes(x.id)).map(x => esc(x.naam)).join(' en ')}.</p>` : ''}
        ${s.fase === 'aftel' ? '<p>De tv telt af: 3, 2, 1. Daarna start het liedje en gaan de knoppen open.</p>' : v.muziek ? (s.fragment === 'mist' ? '<p>Dit fragment is niet gevonden. Zing het zelf, of sla de vraag over.</p>' : s.fragment === 'zoekt' ? '<p>Fragment wordt opgezocht…</p>' : `<div class="rij"><button class="knop" data-muziek="${s.speelt ? 0 : 1}">${s.speelt ? 'Muziek stoppen' : 'Muziek aan'}</button><button class="knop" data-muziek="opnieuw">Vanaf het begin</button></div>${s.stuk && s.fase === 'open' && !s.refrein ? '<button class="knop" data-muziek="refrein">Hint: speel het refrein</button>' : ''}`) : s.fase === 'antwoord' ? '' : `${s.fase === 'open' ? nogeens() : ''}<button class="knop" data-deuntje="${s.deuntje ? 0 : vorigeStand}">${s.deuntje ? 'Zet quizmuziekje uit' : 'Zet quizmuziekje aan'}</button>`}</section>`;
      balk = inBeurt ? `<button class="knop nee" data-doe="fout">Fout${s.kostPunt ? '<small>1 punt eraf</small>' : ''}</button>${v.max === 2 ? '<button class="knop half" data-doe="goed" data-punten="1">Eén goed<small>1 punt</small></button><button class="knop ja" data-doe="goed" data-punten="2">Allebei<small>2 punten</small></button>' : `<button class="knop ja" data-doe="goed">Goed${v.tips ? `<small>${v.waarde === 1 ? '1 punt' : `${v.waarde} punten`}</small>` : ''}</button>`}`
        : s.fase === 'aftel' ? '<button class="knop hoofd" data-doe="volgende">Nu starten</button>'
        : s.fase === 'open' ? '<button class="knop" data-doe="onthul">Niemand weet het</button>'
          : '<button class="knop hoofd" data-doe="volgende">Volgende</button>';
    }
    return `${tvMelding()}${kaart}${ploegen()}<section><details${open ? ' open' : ''}><summary>Meer</summary>
      ${s.ronde?.doel === 'k' ? `<div class="kinderen">${kinderen()}</div>` : ''}
      ${s.middernacht || s.jaarwissel ? `<button class="knop" data-nacht="${s.middernacht ? 0 : 1}">${s.middernacht ? 'Terug naar de quiz' : 'Aftellen naar middernacht op tv'}</button>` : ''}
      <p>Beeld op de tv. Hapert het of wordt het blokkerig? Kies Rustig.</p>${beeld()}
      <p>Quizmuziekje op de tv. Regelt ook de muziek onder de opdrachten.</p>${standen()}</details></section><div class="balk"><div>${balk}</div></div>`;
  }

  let staatEr = '';
  function teken() {
    const html = `<div class="meester"><header>${s.fase === 'lobby' ? `<span>Kamer ${esc(code)}</span>` : '<button class="terug" data-doe="lobby">Rondes kiezen</button>'}<span>${s.ronde ? `Ronde ${s.ronde.nr}/${s.ronde.van}${s.rad ? `, beurt ${s.rad.nr}/${s.ronde.aantal}` : s.vraag ? `, ${s.ronde.rad ? 'beurt' : WAT[s.vraag.doe] ?? 'vraag'} ${s.vraag.nr}/${s.ronde.aantal}` : ''}` : ''}</span></header>${s.fase === 'lobby' ? lobby() : spel()}</div>`;
    // Niets veranderd? Dan het scherm met rust laten, anders kan een tik van de quizmaster verloren gaan.
    if (html !== staatEr) {
      const y = scrollY;
      const typt = document.activeElement?.id === 'eigen', nieuw = !staatEr.includes('id="zelf"');
      app.innerHTML = staatEr = html;
      scrollTo(0, y);
      const veld = document.getElementById('eigen');
      if (veld) { if (nieuw) { eigen = ''; scrollTo(0, 0); } veld.value = eigen; veld.oninput = () => { eigen = veld.value; }; if (typt) veld.focus(); } // wat er al getypt was, blijft staan
      app.querySelector('details')?.addEventListener('toggle', e => { open = e.target.open; });
    }
    clearInterval(tijd);
    if (loopt(s)) { tel(s.eind); tijd = setInterval(() => tel(s.eind), 100); }
  }

  // Een tweede tik binnen drie seconden bevestigt.
  function zeker(wat) {
    if (weg === wat) { weg = null; return true; }
    weg = wat; teken(); setTimeout(() => { if (weg === wat) { weg = null; teken(); } }, 3000);
    return false;
  }

  const op = () => `${s.i}/${s.fase}/${s.beurt ?? ''}${s.rad ? `/${s.rad.n}/${s.rad.staat === 'draait'}` : ''}`; // een dubbele tik hoort bij een vorige stap en telt dan niet
  const kiesWoord = w => lijn.zend({ t: 'woord', op: op(), ...w });
  app.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'zelf') { if (eigen.trim()) kiesWoord({ woord: eigen }); else meld('Typ eerst zelf iets.'); } });
  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !s) return;
    const d = b.dataset;
    if (d.doe === 'start') lijn.zend({ t: 'start', rondes: volgorde(), door });
    else if (d.doe) lijn.zend({ t: d.doe, op: op(), punten: d.punten ? +d.punten : undefined });
    else if (d.woord) kiesWoord({ id: d.woord });
    else if (d.puzzel) kiesWoord({ soort: d.puzzel });
    else if (d.bomdoor) lijn.zend({ t: 'bomdoor', n: +d.bomdoor });
    else if (d.bomterug) lijn.zend({ t: 'bomterug', n: +d.bomterug, team: +d.wie });
    else if (d.radkies) lijn.zend({ t: 'radkies', op: op(), deel: d.radkies });
    else if (d.deel) { const delen = s.radDelen.includes(d.deel) ? s.radDelen.filter(x => x !== d.deel) : [...s.radDelen, d.deel]; if (delen.length > 1) lijn.zend({ t: 'regels', delen }); else meld('Er moeten er minstens twee op het rad staan.'); }
    else if (d.sec) lijn.zend({ t: 'tekentijd', sec: +d.sec });
    else if (d.zwaar) lijn.zend({ t: 'niveau', op: op(), zwaar: d.zwaar === '1' });
    else if ('verras' in d && s.puzzels && Math.random() < .6) { const l = s.puzzels; kiesWoord({ soort: l[Math.floor(Math.random() * l.length)].id }); } // bij de bom is een puzzel ook een verrassing
    else if ('verras' in d) { const vers = s.woorden.filter(w => !w.al), uit = vers.length ? vers : s.woorden; kiesWoord({ id: uit[Math.floor(Math.random() * uit.length)].id }); }
    else if (d.kroon) lijn.zend({ t: 'kroon', team: +d.kroon });
    else if (d.doel) { zet(d.doel); teken(); }
    else if (d.door) { door = d.door === '1'; teken(); }
    else if (d.jaar !== undefined) lijn.zend({ t: 'leeftijd', team: +d.t, jaar: d.jaar ? +d.jaar : null });
    else if (d.lezer) lijn.zend({ t: 'regels', voorlezen: d.lezer });
    else if (d.voor) lijn.zend({ t: 'regels', voorsprong: +d.voor });
    else if ('stemproef' in d) lijn.zend({ t: 'stemproef' });
    else if ('nogeens' in d) lijn.zend({ t: 'leesvoor' });
    else if (d.p) lijn.zend({ t: 'punt', team: +d.t, d: +d.p });
    else if (d.weg) { if (zeker(+d.weg)) lijn.zend({ t: 'teamweg', team: +d.weg }); else meld('Tik nog een keer om dit team te verwijderen.'); }
    else if (d.muziek) lijn.zend({ t: 'muziek', aan: d.muziek !== '0', opnieuw: d.muziek === 'opnieuw', refrein: d.muziek === 'refrein' });
    else if (d.deuntje) { if (s.deuntje) vorigeStand = s.deuntje; lijn.zend({ t: 'deuntje', stand: +d.deuntje }); }
    else if (d.tijd) lijn.zend({ t: 'regels', tijd: +d.tijd });
    else if (d.aftrek) lijn.zend({ t: 'regels', aftrek: d.aftrek === '1' });
    else if (d.rustig) lijn.zend({ t: 'regels', rustig: d.rustig === '1' });
    else if (d.vrij) { if (zeker(d.vrij)) lijn.zend({ t: 'vrij', ronde: d.vrij }); }
    else if (d.nacht) lijn.zend({ t: 'middernacht', aan: d.nacht === '1' });
    else if ('wis' in d) { aangeraakt = true; gekozen.clear(); teken(); }
  });
  app.addEventListener('change', e => {
    const id = e.target.dataset?.ronde; if (!id) return; aangeraakt = true;
    e.target.checked ? gekozen.add(id) : gekozen.delete(id); teken();
  });
}
