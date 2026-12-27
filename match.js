// Scheme names that differ from the shop's own name.
const ALIASES = {
  nectar: ['sainsburys', 'argos', 'esso'],
  clubcard: ['tesco'],
  sparks: ['ms'], marks: ['ms'], m: ['ms'],
  advantage: ['boots'],
  more: ['morrisons'],
  mywaitrose: ['waitrose'],
  cooperative: ['coop'],
};

// "Tesco Clubcard" -> ["tesco"], "The Co-operative Food" -> ["coop"]
// shortcut: compares first words only, so "Pets Corner" matches "Pets at Home"; compare more words if that gets annoying.
export function shopKeys(name) {
  const words = name.normalize('NFD').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/)
    .filter(w => w && !['the', 'my'].includes(w));
  const first = words[0];
  return first ? ALIASES[first] ?? [first] : [];
}

export const NEAR = 150; // metres: covers a big supermarket plus indoor GPS error

export const metres = (a, b) =>
  111320 * Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(a.lat * Math.PI / 180));

// Cards usable at the given OpenStreetMap places, nearest place first: [{ card, shop, distance }]
export function cardsNearby(cards, places, here) {
  const found = new Map();
  const sorted = places.map(p => ({ tags: p.tags, distance: metres(here, p.center ?? p) })).sort((a, b) => a.distance - b.distance);
  for (const { tags: { name, brand }, distance } of sorted) {
    const keys = [name, brand].filter(Boolean).flatMap(shopKeys);
    for (const card of cards)
      if (!found.has(card) && shopKeys(card.name).some(k => keys.includes(k))) found.set(card, { card, shop: name, distance });
  }
  return [...found.values()];
}

const spotNear = (card, here) => card.spots?.find(s => metres(s, here) <= NEAR);

// Cards used at this place before, most used first: [{ card, times }]
export const cardsUsedHere = (cards, here) => cards
  .map(card => ({ card, times: spotNear(card, here)?.times ?? 0 }))
  .filter(c => c.times).sort((a, b) => b.times - a.times);

// Opening a card twice at one till is one use.
export const alreadyCounted = (card, use) => use.time - (card.lastUsed ?? 0) < 30 * 60 * 1000;

export function countUse(card, { lat, lon, time }) {
  card.uses = (card.uses ?? 0) + 1;
  card.lastUsed = time;
  const spot = spotNear(card, { lat, lon });
  if (spot) spot.times++;
  else (card.spots ??= []).push({ lat, lon, times: 1 });
}
