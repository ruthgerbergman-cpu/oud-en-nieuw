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
- **Hints:** één teamgenoot beeldt iets uit, de rest raadt.

De quizmaster kiest 15 of 20 seconden, wel of geen punt aftrek bij een fout, en een feestelijk of rustig beeld op de tv.

## Zelf aanpassen

- Vragen staan in `lib/vragen.mjs`. Zet nieuwe vragen achteraan in een ronde.
- De naam van de quiz staat in `public/naam.js`.
- Rondes met een `periode` staan alleen in dat deel van het jaar in de lijst, zoals Oud & nieuw.
- Verandert er iets op een scherm? Verhoog dan het nummer in `public/versie.js`.

`npm start` start de quiz op je eigen computer, `npm test` controleert de spelregels en de vragen.
