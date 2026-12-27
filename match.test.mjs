// Run with: node match.test.mjs
import assert from 'node:assert/strict';
import { shopKeys, cardsNearby } from './match.js';

const same = (a, b) => shopKeys(a).some(k => shopKeys(b).includes(k));
for (const [card, shop] of [
  ['Tesco Clubcard', 'Tesco Express'], ['Nectar', "Sainsbury's Local"], ['Nectar', 'Argos'],
  ['M&S Sparks', 'Marks & Spencer'], ['Co-op', 'The Co-operative Food'], ['Holland and Barrett', 'Holland & Barrett'],
  ['nandos', "Nando's"], ['My Waitrose', 'Waitrose & Partners'],
]) assert(same(card, shop), `${card} should match ${shop}`);
assert(!same('Tesco', 'Boots'));
assert(!same('', ''));

const cards = [{ name: 'Tesco' }, { name: 'Boots Advantage' }, { name: 'IKEA' }];
const here = { latitude: 52.29, longitude: -1.535 };
const places = [
  { lat: 52.292, lon: -1.535, tags: { name: 'Tesco Express' } },
  { center: { lat: 52.2901, lon: -1.535 }, tags: { name: 'Boots' } },
  { lat: 52.29, lon: -1.535, tags: { name: 'Greggs' } },
];
assert.deepEqual(cardsNearby(cards, places, here).map(m => m.shop), ['Boots', 'Tesco Express']);
console.log('ok');
