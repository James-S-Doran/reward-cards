import { cardsNearby } from './match.js';

const $ = id => document.getElementById(id);
// Prefixed because every site on the same github.io address shares this storage.
const STORE = 'reward-cards';
const LOCATE = 'reward-cards-locate';
let cards = JSON.parse(localStorage.getItem(STORE) ?? '[]');
let current = null; // card being viewed or edited; null while adding
let wakeLock;

ZXingWASM.prepareZXingModule({ overrides: { locateFile: file => `zxing-3.1.9/${file}` } });

function save(next) {
  try {
    localStorage.setItem(STORE, JSON.stringify(next));
  } catch {
    alert('Your phone would not save this. Check it has free space and you are not in private browsing.');
    return false;
  }
  cards = next;
  navigator.storage?.persist?.();
  render();
  return true;
}

// --- List ---

function cardItem(card, label = card.name) {
  const li = document.createElement('li');
  const button = document.createElement('button');
  button.textContent = label;
  button.onclick = () => openCard(card);
  li.append(button);
  return li;
}

function render() {
  const query = $('search').value.trim().toLowerCase();
  const shown = cards.filter(c => c.name.toLowerCase().includes(query)).sort((a, b) => a.name.localeCompare(b.name));
  $('list').replaceChildren(...shown.map(c => cardItem(c)));
  $('empty').textContent = shown.length ? '' : cards.length ? 'No cards match your search.' : 'No cards yet. Tap Add card to start.';
}

// --- Showing a card ---

async function drawBarcode(img, { code, format }) {
  const { svg, error } = await ZXingWASM.writeBarcode(code, { format, scale: 4, withQuietZones: true });
  if (error) throw new Error(error);
  img.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace(/width="(\d+)" height="(\d+)"/, '$& viewBox="0 0 $1 $2"'));
}

async function openCard(card) {
  current = card;
  $('viewName').textContent = card.name;
  $('viewNumber').textContent = card.code;
  $('viewCode').removeAttribute('src');
  $('viewCode').alt = `Barcode for ${card.name}`;
  $('view').showModal();
  navigator.wakeLock?.request('screen').then(lock => {
    if ($('view').open) wakeLock = lock; else lock.release();
  }, () => {});
  await drawBarcode($('viewCode'), card).catch(() => { $('viewCode').alt = 'The barcode could not be drawn. Read out the number below.'; });
}

$('close').onclick = () => $('view').close();
$('view').onclose = () => { wakeLock?.release(); wakeLock = null; };
$('edit').onclick = () => { $('view').close(); openEditor(current); };

// --- Adding and editing ---

function openEditor(card) {
  current = card;
  $('form').reset();
  $('status').textContent = card ? '' : 'Photograph the barcode, choose a screenshot of it from the shop’s own app, or type the number in below.';
  $('editorTitle').textContent = card ? 'Edit card' : 'Add card';
  $('delete').hidden = !card;
  if (card) for (const key of ['name', 'code', 'format']) $(key).value = card[key];
  $('editor').showModal();
  preview();
}

const formCard = () => ({ name: $('name').value.trim(), code: $('code').value.trim(), format: $('format').value });

async function preview() {
  const card = formCard();
  const ok = card.code && await drawBarcode($('preview'), card).then(() => true, () => false);
  $('preview').hidden = !ok;
  return ok;
}

async function toImageData(file) {
  const bitmap = await createImageBitmap(file);
  // iPhones refuse canvases above about 16 megapixels.
  const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; // transparent screenshots would otherwise turn black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

const read = image => ZXingWASM.readBarcodes(image, { tryHarder: true, textMode: 'Plain' });

// The format that redraws a scanned barcode so it reads back identically, or undefined.
async function exactFormat(scan) {
  const available = [...$('format').options].map(o => o.value);
  // EAN13 last: UPC-E is read as its expanded number, which tills treat the same.
  for (const format of [scan.format, scan.symbology, 'EAN13'].filter(f => available.includes(f))) {
    const { image } = await ZXingWASM.writeBarcode(scan.text, { format, scale: 4, withQuietZones: true });
    const [copy] = image ? await read(image) : [];
    if (copy?.text === scan.text && copy.symbology === scan.symbology && copy.contentType === scan.contentType) return format;
  }
}

async function scanPhoto(event) {
  const file = event.target.files[0];
  event.target.value = ''; // so the same picture can be chosen again
  if (!file) return;
  $('status').textContent = 'Reading the barcode…';
  try {
    const scans = await read(await toImageData(file));
    if (!scans.length) {
      $('status').textContent = 'No barcode found. Try again closer up, in good light, with the whole barcode in the picture.';
      return;
    }
    const format = await exactFormat(scans[0]);
    if (!format) {
      $('status').textContent = 'Sorry, this kind of barcode can’t be copied exactly, so it might not scan at the till.';
      return;
    }
    $('code').value = scans[0].text;
    $('format').value = format;
    await preview();
    $('status').textContent = scans.length > 1
      ? 'That picture has more than one barcode. Check the number below is the right one, or crop the picture and try again.'
      : 'Barcode found. Check the number, then add the shop name.';
    if (!$('name').value) $('name').focus();
  } catch {
    $('status').textContent = 'That picture could not be read. Try another one, or type the number in.';
  }
}

for (const input of document.querySelectorAll('input[type=file]')) input.onchange = scanPhoto;
$('code').oninput = $('format').onchange = preview;
$('add').onclick = () => openEditor(null);
$('cancel').onclick = () => $('editor').close();
$('form').onsubmit = async event => {
  event.preventDefault();
  const card = formCard();
  if (!card.name) { $('status').textContent = 'Add the shop name.'; $('name').focus(); return; }
  if (!await preview()) {
    $('status').textContent = 'That number doesn’t fit the barcode type. Check for a typo, or pick another type.';
    $('status').scrollIntoView({ block: 'center' });
    return;
  }
  if (save(current ? cards.map(c => c === current ? card : c) : [...cards, card])) {
    $('nearList').replaceChildren(); // its buttons hold the old card
    $('editor').close();
  }
};
$('delete').onclick = () => {
  if (confirm(`Delete ${current.name}? This can’t be undone.`) && save(cards.filter(c => c !== current))) {
    $('nearList').replaceChildren();
    $('editor').close();
  }
};

// --- Nearby shops ---

async function locate() {
  const say = text => { $('nearStatus').textContent = text; };
  $('nearList').replaceChildren();
  if (!cards.length) return say('Add a card first, then this can suggest which one to use.');
  $('locate').disabled = true;
  say('Finding shops near you…');
  try {
    const { coords } = await new Promise((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }));
    localStorage.setItem(LOCATE, 'yes');
    // Three decimals is roughly 100 m, so the exact position never leaves the phone.
    const around = `around:300,${coords.latitude.toFixed(3)},${coords.longitude.toFixed(3)}`;
    const response = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: new URLSearchParams({ data: `[out:json][timeout:15];nwr(${around})[name][~"^(shop|amenity|leisure)$"~"."];out tags center;` }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(response.status);
    const matches = cardsNearby(cards, (await response.json()).elements, coords);
    $('nearList').replaceChildren(...matches.map(m => cardItem(m.card, `${m.card.name} – ${m.shop} nearby`)));
    say(matches.length ? 'Shop data © OpenStreetMap contributors.' : 'None of your cards match a shop nearby. Search for it above.');
  } catch (error) {
    if (error.code === 1) localStorage.removeItem(LOCATE);
    say(error.code === 1 ? 'Location is switched off for this app. You can turn it on in your phone’s settings.'
      : 'Couldn’t look up nearby shops just now. Your cards still work below.');
  } finally {
    $('locate').disabled = false;
  }
}

$('locate').onclick = locate;
$('search').oninput = render;
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
$('install').hidden = installed;
// Android only: iPhones give websites no way to offer an install button.
addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  $('installButton').hidden = false;
  $('installSteps').hidden = true;
  $('installButton').onclick = () => {
    event.prompt();
    // A prompt works only once, so fall back to the written steps.
    $('installButton').hidden = true;
    $('installSteps').hidden = false;
  };
});
addEventListener('appinstalled', () => { $('install').hidden = true; });
render();
// Runs by itself only once the person has used the button, so opening the app never surprises them with a location prompt.
if (localStorage.getItem(LOCATE)) locate();
navigator.serviceWorker?.register('sw.js');

// --- Guide ---

const GUIDE = 'reward-cards-guide';
const steps = [...$('guide').querySelectorAll('section')];
let step = 0;

function showStep(n) {
  step = n;
  steps.forEach((section, i) => { section.hidden = i !== n; });
  $('guideCount').textContent = `Step ${n + 1} of ${steps.length}`;
  $('guideBack').textContent = n ? 'Back' : 'Skip';
  $('guideNext').textContent = n < steps.length - 1 ? 'Next' : 'Done';
  steps[n].querySelector('h2').focus(); // so screen readers read the new step
}

function openGuide() {
  $('guide').showModal();
  showStep(0);
}

$('help').onclick = openGuide;
$('guideBack').onclick = () => step ? showStep(step - 1) : $('guide').close();
$('guideNext').onclick = () => step < steps.length - 1 ? showStep(step + 1) : $('guide').close();
$('guide').onclose = () => localStorage.setItem(GUIDE, 'seen');
// Only once installed: before that, the install steps are what people need to see.
if (installed && !localStorage.getItem(GUIDE)) openGuide();
