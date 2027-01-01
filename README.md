# De Grote Buzzerquiz

Een quiz voor op de tv, met één telefoon per team als drukknop en een telefoon voor de quizmaster.

- **Tv of laptop:** open de site en kies "Dit scherm is de tv". Er verschijnt een QR-code voor de quizmaster.
- **Quizmaster:** scant die code, kiest de rondes en beoordeelt de antwoorden.
- **Teams:** hun code verschijnt zodra de quizmaster binnen is. Er kunnen zes teams meedoen.

Wie de eerste code scant, is de quizmaster. Daarna komt alleen die telefoon er nog in. Valt hij weg, dan staat er op de tv "Even wachten op de quizmaster" en gaat hij verder zodra de quiz weer open is. Moet een andere telefoon het overnemen? Beweeg de muis op de laptop en klik op "Andere quizmaster". Dan verschijnt er een nieuwe code.

## Spelvormen

- **Drukken:** wie het eerst drukt, mag antwoorden. Fout? Dan is de tegenpartij aan de beurt.
- **Wie ben ik?** Vijf aanwijzingen in 30 seconden. De eerste is 5 punten waard, de laatste 1.
- **Iedereen antwoordt:** elk team kiest op de eigen telefoon. Bij Schatten wint wie er het dichtst bij zit.
- **Muziek:** de teams horen eerst een stuk zonder de titel. Titel en artiest tellen los.
- **Het Grote Rad:** het team tikt op DRAAI! en het rad op de tv kiest: Hints, Teken het!, Wie ben ik?, De bom, Kies zelf of Dubbel. Elk team komt even vaak aan de beurt. De quizmaster bepaalt vooraf wat er op het rad staat.
- **Hints:** één teamgenoot beeldt iets uit, de rest raadt. Volwassenen kiezen per beurt gewoon (1 punt) of moeilijk (3 punten); niet geraden is 1 punt eraf.
- **Ieder een eigen vraag** (kinderen): om de beurt een vraag die bij de leeftijd past, van plaatjes en tellen voor de kleinsten tot kennisvragen vanaf 8 jaar. Goed is 1 punt en er loopt geen klok.
- **Teken het!:** één teamgenoot tekent op de telefoon en de tekening verschijnt meteen op de tv. De quizmaster kiest het woord uit een lijst of typt zelf iets.
- **De tikkende bom:** de bom springt van telefoon naar telefoon en knalt na 20 tot 60 seconden. Niemand weet wanneer. De quizmaster kiest per bom: noem iets bij een onderwerp, los een som op, of raad een rebus. De knal kost volwassenen 1 punt; bij kinderen krijgen de andere teams er een punt bij.

De quizmaster kiest 15 of 20 seconden, wel of geen punt aftrek bij een fout, en een feestelijk of rustig beeld op de tv.

## Kinderen van verschillende leeftijd

De quizmaster kan per team een leeftijd invullen, voor het begin of tijdens een kinderronde onder Meer. In de kinderrondes gebeurt dan dit:

- De tv leest de vraag en de antwoorden voor. De knoppen gaan pas open als de vraag is voorgelezen. De quizmaster kan ook zelf voorlezen, of het uitzetten.
- Bij het drukken gaat de knop van een ouder kind later open: 1 of 2 seconden per jaar verschil, met een maximum van 5 jaar.
- De bom geeft ieder team een puzzel die bij de leeftijd past: tellen en kijken voor de kleinsten, sommen en rebussen voor de oudsten.

Voorlezen gaat met een Nederlandse stem van de laptop of de browser. Microsoft Edge en Google Chrome op Windows hebben er meestal een. Is er geen, dan vraagt de quiz de quizmaster om voor te lezen.

## Zelf aanpassen

- Vragen staan in `lib/vragen.mjs`. Zet nieuwe vragen achteraan in een ronde.
- De vragen per leeftijd staan in `lib/eigen.mjs`. Ook daar: nieuwe vragen achteraan.
- Sommen en rebussen voor de bom staan in `lib/puzzels.mjs`.
- De naam van de quiz staat in `public/naam.js`.
- Rondes met een `periode` staan alleen in dat deel van het jaar in de lijst, zoals Oud & nieuw.
- Verandert er iets op een scherm? Verhoog dan het nummer in `public/versie.js`.

`npm start` start de quiz op je eigen computer, `npm test` controleert de spelregels en de vragen.
