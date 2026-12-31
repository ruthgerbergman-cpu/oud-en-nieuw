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
};
