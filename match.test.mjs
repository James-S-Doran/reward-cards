// Run with: node match.test.mjs
import assert from 'node:assert/strict';
import { shopKeys, cardsNearby, cardsUsedHere, countUse, alreadyCounted, metres } from './match.js';

const same = (a, b) => shopKeys(a).some(k => shopKeys(b).includes(k));
for (const [card, shop] of [
  ['Tesco Clubcard', 'Tesco Express'], ['Nectar', "Sainsbury's Local"], ['Nectar', 'Argos'],
  ['M&S Sparks', 'Marks & Spencer'], ['Co-op', 'The Co-operative Food'], ['Holland and Barrett', 'Holland & Barrett'],
  ['nandos', "Nando's"], ['My Waitrose', 'Waitrose & Partners'],
]) assert(same(card, shop), `${card} should match ${shop}`);
assert(!same('Tesco', 'Boots'));
assert(!same('', ''));

const cards = [{ name: 'Tesco' }, { name: 'Boots Advantage' }, { name: 'IKEA' }];
const here = { lat: 52.29, lon: -1.535 };
const places = [
  { lat: 52.292, lon: -1.535, tags: { name: 'Tesco Express' } },
  { center: { lat: 52.2901, lon: -1.535 }, tags: { name: 'Boots' } },
  { lat: 52.29, lon: -1.535, tags: { name: 'Greggs' } },
];
assert.deepEqual(cardsNearby(cards, places, here).map(m => m.shop), ['Boots', 'Tesco Express']);
assert(Math.abs(metres(here, { lat: 52.291, lon: -1.535 }) - 111) < 1);

const [tesco, boots] = cards;
const hour = 3600e3;
countUse(tesco, { ...here, time: hour });
assert(alreadyCounted(tesco, { time: hour + 60e3 }));
assert(!alreadyCounted(tesco, { time: 2 * hour }));
countUse(tesco, { lat: 52.2905, lon: -1.535, time: 2 * hour }); // 56 m away: same place
countUse(tesco, { lat: 52.3, lon: -1.535, time: 3 * hour }); // 1.1 km away: another place
countUse(boots, { ...here, time: hour });
assert.equal(tesco.uses, 3);
assert.deepEqual(tesco.spots.map(s => s.times), [2, 1]);
assert.deepEqual(cardsUsedHere(cards, here), [{ card: tesco, times: 2 }, { card: boots, times: 1 }]);
assert.deepEqual(cardsUsedHere(cards, { lat: 51, lon: 0 }), []);
console.log('ok');
