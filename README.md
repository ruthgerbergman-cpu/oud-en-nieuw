# De Grote Buzzerquiz

Een quiz voor op de tv, met één telefoon per team als drukknop en een telefoon voor de quizmaster.

- **Tv of laptop:** open de site en kies "Dit scherm is de tv". Er verschijnen twee QR-codes.
- **Quizmaster:** scant de kleine code, kiest de rondes en beoordeelt de antwoorden.
- **Teams:** scannen de grote code. Er kunnen zes teams meedoen.

## Spelvormen

- **Drukken:** wie het eerst drukt, mag antwoorden. Fout? Dan is de tegenpartij aan de beurt.
- **Wie ben ik?** Vijf aanwijzingen in 30 seconden. De eerste is 5 punten waard, de laatste 1.
- **Iedereen antwoordt:** elk team kiest op de eigen telefoon. Bij Schatten wint wie er het dichtst bij zit.
- **Muziek:** de teams horen eerst een stuk zonder de titel. Titel en artiest tellen los.
- **Het Grote Rad:** het team tikt op DRAAI! en het rad op de tv kiest: Hints, Teken het!, Wie ben ik?, De bom, Kies zelf of Dubbel. Elk team komt even vaak aan de beurt. De quizmaster bepaalt vooraf wat er op het rad staat.
- **Hints:** één teamgenoot beeldt iets uit, de rest raadt. Volwassenen kiezen per beurt gewoon (1 punt) of moeilijk (3 punten); niet geraden is 1 punt eraf.
- **Teken het!:** één teamgenoot tekent op de telefoon en de tekening verschijnt meteen op de tv. De quizmaster kiest het woord uit een lijst of typt zelf iets.
- **De tikkende bom:** de bom springt van telefoon naar telefoon en knalt na 20 tot 60 seconden. Niemand weet wanneer. De quizmaster kiest per bom: noem iets bij een onderwerp, los een som op, of raad een rebus. De knal kost volwassenen 1 punt; bij kinderen krijgen de andere teams er een punt bij.

De quizmaster kiest 15 of 20 seconden, wel of geen punt aftrek bij een fout, en een feestelijk of rustig beeld op de tv.

## Zelf aanpassen

- Vragen staan in `lib/vragen.mjs`. Zet nieuwe vragen achteraan in een ronde.
- Sommen en rebussen voor de bom staan in `lib/puzzels.mjs`.
- De naam van de quiz staat in `public/naam.js`.
- Rondes met een `periode` staan alleen in dat deel van het jaar in de lijst, zoals Oud & nieuw.
- Verandert er iets op een scherm? Verhoog dan het nummer in `public/versie.js`.

`npm start` start de quiz op je eigen computer, `npm test` controleert de spelregels en de vragen.
