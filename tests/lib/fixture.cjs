'use strict';

const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const {createServer} = require(path.join(root, 'server.cjs'));

const ADDRESS = [
  '85/103 Soi Hua Don 8',
  'Baan View Viman Condo, 7th Floor, Nong Kae, Hua Hin',
  'Prachuap Khiri Khan 77110'
];
const EMAIL = 'inthesummer2010@gmail.com';
const LEGAL_ROUTES = ['/impressum', '/datenschutz', '/legal', '/privacy'];
const GAMES = [
  {id: 'arena', state: 'MENU', title: 'Ultimate Arena'},
  {id: 'snake', state: 'SNAKE', title: 'Snake'},
  {id: 'breaker', state: 'BREAKER', title: 'Neon Breaker'},
  {id: 'rally', state: 'RALLY', title: 'Neon Rally'},
  {id: 'orbit', state: 'ORBIT', title: 'Orbit Dash'},
  {id: 'salvage', state: 'SALVAGE', title: 'Neon Salvage'},
  {id: 'prism', state: 'PRISM', title: 'Prism Merge'},
  {id: 'cloud', state: 'CLOUD', title: 'Cloud Hop'},
  {id: 'tower', state: 'TOWER', title: 'Tower Bastion'},
  {id: 'crystalrun', state: 'CRYSTALRUN', title: 'Crystal Run 3D'},
  {id: 'newyork', state: 'NYRUN', title: 'New York Rush'},
  {id: 'minigolf', state: 'MINIGOLF', title: 'Minigolf Cup'},
  {id: 'royal', state: 'ROYAL', title: 'Royal Cards'},
  {id: 'schrottflitzer', state: 'SCHROTTFLITZER', title: 'Schrottflitzer'}
];
const LEAKS = [
  'adsbygoogle',
  'pagead2.googlesyndication.com',
  'ADVERTISING_ENABLED',
  'Meerane',
  'Pfarrberg 17a',
  '08393 Meerane',
  'wechselnde Länder',
  'operator age corrected',
  'Ihre E-Mail-Adresse',
  'deutschen Postadresse',
  'German postal address',
  'noch zu klären'
];

async function withServer(run) {
  const app = createServer();
  const address = await app.listen(0, '127.0.0.1');
  const origin = `http://127.0.0.1:${address.port}`;
  try {
    return await run({origin, port: address.port});
  } finally {
    await app.close();
  }
}

module.exports = {root, ADDRESS, EMAIL, LEGAL_ROUTES, GAMES, LEAKS, withServer};
