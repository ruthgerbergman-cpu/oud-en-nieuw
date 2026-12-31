// Waar een liedje voor de volwassenen begint: op een stuk waarin je de titel en de artiest niet hoort.
// van en tot: dat stuk, in seconden. Het blijft herhalen tot iemand drukt.
// url: een andere uitgave van hetzelfde nummer, als het vaste fragment alleen uit refrein bestaat.
// refrein: de seconde in het vaste fragment waar het refrein begint. Dat klinkt na het antwoord.
export default {
  // Foute hits
  'Vengaboys|Boom, Boom, Boom, Boom': { van: 14.4, tot: 28.8 },
  'Village People|Y.M.C.A.': { van: 0.2, tot: 14.2, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/d7/ff/36/d7ff36ab-3756-079a-5f12-3fa616e95a64/mzaf_2805463762976087995.plus.aac.p.m4a' },
  'Los del Río|Macarena': { van: 11.9, tot: 29.4 },
  'Aqua|Barbie Girl': { van: 13.3, tot: 29.4, refrein: 1, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/1f/41/7b/1f417bd3-9c7d-4c48-bf16-40b80c887d74/mzaf_8034278847375057273.plus.aac.p.m4a' },
  'Snollebollekes|Links Rechts': { van: 0.8, tot: 12.7, refrein: 12.8 },
  'Las Ketchup|The Ketchup Song': { van: 10.3, tot: 29.4, refrein: 6.5, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview128/v4/29/98/af/2998af0c-6da6-8ea5-f052-3ff6a4423b3c/mzaf_8984730345212748313.plus.aac.p.m4a' },
  'Boney M.|Daddy Cool': { van: 13, tot: 28, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/5e/94/13/5e94139d-250c-01f8-3947-3788fae5916c/mzaf_499275015480679621.plus.aac.p.m4a' },
  'Right Said Fred|I’m Too Sexy': { van: 9.9, tot: 26, refrein: 1, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/78/e9/8c/78e98c43-0c79-bdda-16ec-290a25d0b9c9/mzaf_4170232541003590782.plus.aac.p.m4a' },
  'DJ Ötzi|Hey Baby': { van: 5, tot: 18.6, refrein: 17, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview30/v4/f1/08/93/f108930c-c261-cd5c-6f2f-7ef4b6fe1f2f/mzaf_4424016743228231874.plus.aac.p.m4a' },
  'André van Duin|Er staat een paard in de gang': { van: 1.6, tot: 11.2, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview128/v4/12/9c/8b/129c8b13-3e14-bf4b-57d1-39358fc4a07b/mzaf_5146883311048845312.plus.aac.p.m4a' },
  // Jaren 90 en 00
  'Britney Spears|…Baby One More Time': { van: 15.7, tot: 29.4 },
  'Anouk|Nobody’s Wife': { van: 11, tot: 29.4 },
  'Backstreet Boys|I Want It That Way': { van: 19.3, tot: 29.4 },
  'Alice Deejay|Better Off Alone': { van: 0.2, tot: 23.7, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/cc/c4/5c/ccc45cbc-91d6-d216-0fd4-462368b278b2/mzaf_13260994910514537128.plus.aac.p.m4a' },
  'Krezip|I Would Stay': { van: 9.9, tot: 29.4 },
  'Beyoncé|Crazy In Love': { van: 0.5, tot: 10, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/79/ed/40/79ed402c-7856-c5b5-2859-dc794c355f79/mzaf_15658266706217015171.plus.aac.p.m4a' },
  // Jaren 80
  'a-ha|Take On Me': { van: 2.2, tot: 21.2, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/bd/56/37/bd56373a-78f2-6c5c-3074-c520d885ce4a/mzaf_2495719049309140162.plus.aac.p.m4a' },
  'Cyndi Lauper|Girls Just Want to Have Fun': { van: 7.3, tot: 20.6, refrein: 6, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/77/91/3b/77913bc1-27b7-136a-dcc9-a39f4713b33f/mzaf_11135246833361142492.plus.aac.p.m4a' },
  'Eurythmics|Sweet Dreams': { van: 0.2, tot: 29.4, refrein: 2, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/65/eb/89/65eb89f3-63b5-51d1-84e9-362ddb0259e1/mzaf_13469396206931835946.plus.aac.p.m4a' },
  'Rick Astley|Never Gonna Give You Up': { van: 16.4, tot: 29.4 },
  'Dolly Dots|Love Me Just a Little Bit More': { van: 0.4, tot: 11.9, refrein: 12 },
  'Wham!|Wake Me Up Before You Go-Go': { van: 15.9, tot: 29.4, refrein: 0.4 },
  'Madonna|Like a Prayer': { van: 12, tot: 29.4 },
  'Whitney Houston|I Wanna Dance with Somebody': { van: 0.5, tot: 15, refrein: 15.3 },
  // 2010 tot nu
  'Avicii|Wake Me Up': { van: 9, tot: 29.3, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/4a/28/b6/4a28b6aa-1ffd-3303-38c5-77f5a9a44643/mzaf_17279026483960407346.plus.aac.p.m4a' },
  'Joost|Europapa': { van: 19.6, tot: 29.4 },
  'Ed Sheeran|Shape of You': { van: 10, tot: 29.4, refrein: 3 },
  'Luis Fonsi|Despacito': { van: 1, tot: 29.4, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/46/42/db/4642db8f-13f6-457d-bd3e-1d9c22654ace/mzaf_16062777735482664257.plus.aac.p.m4a' },
  'Duncan Laurence|Arcade': { van: 0, tot: 14.4, refrein: 14.5 },
  'The Weeknd|Blinding Lights': { van: 6.7, tot: 29.4 },
  'Harry Styles|As It Was': { van: 20.4, tot: 29.4, refrein: 2 },
  // Hollandse meezingers
  'Frans Bauer|Heb je even voor mij': { van: 13.5, tot: 29.4, refrein: 9.5 },
  'Normaal|Oerend hard': { van: 11.7, tot: 29.4, refrein: 17.5, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/4b/c6/cc/4bc6cc58-ebc7-10e3-fd6c-8f6e52b34f54/mzaf_6584189888280868327.plus.aac.p.m4a' },
  'Jan Smit|Als de morgen is gekomen': { van: 9.8, tot: 29.4, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/f9/63/51/f9635102-af33-9f3e-8799-00df54ae3279/mzaf_12601368164178721524.plus.aac.p.m4a' },
  'Het Goede Doel|België': { van: 0.3, tot: 29.4, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/16/f0/2c/16f02c84-28db-61ad-c05e-b33af2c8d090/mzaf_4419805437471802184.plus.aac.p.m4a' },
  'Rowwen Hèze|Bestel mar': { van: 16.7, tot: 29.4, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/64/ce/32/64ce3203-53ce-6b5e-fe5c-b33860729cbb/mzaf_1681512760147347094.plus.aac.p.m4a' },
  'Gerard Joling|Maak me gek': { van: 1.4, tot: 23.7, refrein: 12, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview126/v4/f3/69/6d/f3696d9d-afa2-fd44-44cc-c227e983d7c2/mzaf_17724423779481769073.plus.aac.p.m4a' },
  'Acda en de Munnik|Het regent zonnestralen': { van: 0.2, tot: 18.6, refrein: 18.8 },
  'Wolter Kroes|Viva Hollandia': { van: 8.6, tot: 16.9, refrein: 0.5 },
  // Muziek
  'ABBA|Happy New Year': { van: 5.9, tot: 18.4 },
  'André Hazes|Bloed, zweet en tranen': { van: 22.2, tot: 29.4 },
  'Golden Earring|Radar Love': { van: 10, tot: 29.4, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/46/52/64/465264fe-8153-ab4c-c875-2eb087092d1c/mzaf_9996538824650952262.plus.aac.p.m4a' },
  'Europe|The Final Countdown': { van: 1.4, tot: 29.4, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/5f/79/31/5f793165-8ccd-03f2-5554-0d1da458b3ad/mzaf_8400367825587527132.plus.aac.p.m4a' },
  'Guus Meeuwis|Het is een nacht': { van: 15.8, tot: 29.4, refrein: 16, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview126/v4/74/cd/eb/74cdeb9f-c8ba-26b7-059f-9aeefdf0a1e0/mzaf_13924602608350072598.plus.aac.p.m4a' },
  'Earth, Wind & Fire|September': { van: 1, tot: 21.7, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/e4/94/3c/e4943c6a-633b-b10f-0f84-22148e48c55e/mzaf_11184005985697747963.plus.aac.p.m4a' },
  'Doe Maar|Smoorverliefd': { van: 10, tot: 22.2, refrein: 11.5, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/98/bd/62/98bd6255-07aa-5420-6f68-01900e837d17/mzaf_15757636499768889571.plus.aac.p.m4a' },
  'Queen|Don’t Stop Me Now': { van: 3.3, tot: 17.5, refrein: 17.5 },
  // Filmhits
  'Ray Parker Jr.|Ghostbusters': { van: 0, tot: 27, refrein: 22.3 },
};
