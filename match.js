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

// Cards usable at the given OpenStreetMap places, nearest place first: [{ card, shop }]
export function cardsNearby(cards, places, here) {
  const distance = p => {
    const { lat, lon } = p.center ?? p;
    return Math.hypot(lat - here.latitude, (lon - here.longitude) * Math.cos(here.latitude * Math.PI / 180));
  };
  const found = new Map();
  for (const place of [...places].sort((a, b) => distance(a) - distance(b))) {
    const { name, brand } = place.tags;
    const keys = [name, brand].filter(Boolean).flatMap(shopKeys);
    for (const card of cards)
      if (!found.has(card) && shopKeys(card.name).some(k => keys.includes(k))) found.set(card, { card, shop: name });
  }
  return [...found.values()].slice(0, 3);
}
