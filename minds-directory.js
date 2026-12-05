import { MINDS, CATEGORIES } from './minds-catalog.js';

const STORAGE_KEY = 'neonForgeMindsCatalog';
const $ = (selector) => document.querySelector(selector);
const t = (key, values) => {
  const fallback = {
    'minds.cardCount': '{count} Minds',
    'minds.results': '{count} results',
    'minds.empty': 'No Minds match those filters.',
    'minds.imported': '{count} Minds imported.',
    'minds.importError': 'Could not read that catalog. Check the format and try again.',
    'minds.copied': 'Mind brief copied.',
    'minds.prompted': 'Brief added to Prompt Studio.',
    'minds.premium': 'Premium',
    'minds.private': 'Private',
    'minds.anon': 'Anon',
    'minds.use': 'Use in Prompt Studio',
    'minds.copy': 'Copy brief',
    'minds.view': 'View →',
    'minds.close': 'Close details',
    'minds.importHint': 'Paste the full catalog text here to add entries that are not seeded yet.',
  };
  let message = window.miniappI18n?.t?.(key, values) || fallback[key] || key;
  if (values) Object.entries(values).forEach(([name, value]) => { message = message.replaceAll(`{${name}}`, String(value)); });
  return message;
};

let allMinds = [...MINDS];
let filters = { query: '', access: 'all', premium: 'all', category: 'All' };
let selectedMind = null;

function normalize(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function codeFor(name, index) {
  return normalize(name).split(/\s+/).map((part) => part[0] || '').join('').slice(0, 3).toUpperCase() || `M${index + 1}`;
}

function parseCatalog(raw) {
  const lines = String(raw || '').split(/\r?\n/).map(normalize).filter(Boolean);
  const categoryStart = lines.findIndex((line) => /^categories$/i.test(line));
  const catalogLines = categoryStart >= 0 ? lines.slice(0, categoryStart) : lines;
  const records = [];
  const isAccess = (line) => /^(private|anon)$/i.test(line);
  const isPremium = (line) => /^premium$/i.test(line);
  const isNoise = (line) => /^(minds|categories|characters|code & dev|research|games|finance|business|writing|education|lifestyle|spirituality|productivity|photo & video|art & design|entertainment|health & wellness|legal)$/i.test(line) || /^\+\d+ more$/i.test(line);
  const isCode = (line) => line.length <= 4 && !line.includes(' ') && !isAccess(line) && !isPremium(line) && !isNoise(line);
  for (let index = 0; index < catalogLines.length; index += 1) {
    const code = catalogLines[index];
    if (!isCode(code) || !catalogLines[index + 1] || isNoise(catalogLines[index + 1])) continue;
    const name = catalogLines[index + 1];
    let cursor = index + 2;
    while (cursor < catalogLines.length && isNoise(catalogLines[cursor])) cursor += 1;
    if (!catalogLines[cursor] || isCode(catalogLines[cursor]) || isAccess(catalogLines[cursor]) || isPremium(catalogLines[cursor])) continue;
    const description = catalogLines[cursor];
    cursor += 1;
    let access = 'Private';
    let premium = false;
    while (cursor < catalogLines.length && (isAccess(catalogLines[cursor]) || isPremium(catalogLines[cursor]))) {
      if (isAccess(catalogLines[cursor])) access = catalogLines[cursor][0].toUpperCase() + catalogLines[cursor].slice(1).toLowerCase();
      if (isPremium(catalogLines[cursor])) premium = true;
      cursor += 1;
    }
    records.push({ code, name, description, access, premium, category: 'Imported' });
    index = cursor - 1;
  }
  return records.filter((mind) => mind.name && mind.description && mind.name.length < 140);
}

async function loadImported() {
  try {
    const raw = await window.miniappsAI?.storage?.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved)) return;
    const names = new Set(MINDS.map((mind) => mind.name.toLowerCase()));
    allMinds = [...MINDS, ...saved.filter((mind) => mind?.name && !names.has(String(mind.name).toLowerCase()))];
  } catch (error) {
    console.warn('Minds catalog could not be loaded.', error);
  }
}

async function saveImported(records) {
  const seededNames = new Set(MINDS.map((mind) => mind.name.toLowerCase()));
  const imported = records.filter((mind) => !seededNames.has(mind.name.toLowerCase()));
  await window.miniappsAI?.storage?.setItem(STORAGE_KEY, JSON.stringify(imported.slice(0, 1000)));
}

function filteredMinds() {
  const query = filters.query.toLowerCase();
  return allMinds.filter((mind) => {
    const matchesQuery = !query || `${mind.name} ${mind.description} ${mind.category}`.toLowerCase().includes(query);
    const matchesAccess = filters.access === 'all' || mind.access.toLowerCase() === filters.access;
    const matchesPremium = filters.premium === 'all' || (filters.premium === 'premium' ? mind.premium : !mind.premium);
    const matchesCategory = filters.category === 'All' || mind.category === filters.category;
    return matchesQuery && matchesAccess && matchesPremium && matchesCategory;
  });
}

function mindCard(mind) {
  const card = document.createElement('article');
  card.className = 'mind-card';
  card.tabIndex = 0;
  card.dataset.name = mind.name;
  const top = document.createElement('div');
  top.className = 'mind-card-top';
  const mark = document.createElement('span');
  mark.className = 'mind-mark';
  mark.textContent = mind.code.slice(0, 3);
  const badges = document.createElement('div');
  badges.className = 'mind-badges';
  [mind.access, mind.premium ? t('minds.premium') : ''].filter(Boolean).forEach((label) => {
    const badge = document.createElement('span');
    badge.className = 'mind-badge';
    badge.textContent = label;
    badges.appendChild(badge);
  });
  top.append(mark, badges);
  const title = document.createElement('h3');
  title.textContent = mind.name;
  const description = document.createElement('p');
  description.textContent = mind.description;
  const footer = document.createElement('div');
  footer.className = 'mind-card-footer';
  const category = document.createElement('span');
  category.textContent = mind.category;
  const open = document.createElement('span');
  open.className = 'mind-open';
  open.textContent = t('minds.view');
  footer.append(category, open);
  card.append(top, title, description, footer);
  card.addEventListener('click', () => openMind(mind));
  card.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openMind(mind); } });
  return card;
}

function render() {
  const results = filteredMinds();
  const grid = $('#mindsGrid');
  if (!grid) return;
  grid.replaceChildren(...results.map(mindCard));
  $('#mindsResultCount').textContent = t('minds.results', { count: results.length.toLocaleString() });
  $('#mindsEmpty').hidden = results.length !== 0;
  $('#mindsSummary').textContent = t('minds.cardCount', { count: allMinds.length.toLocaleString() });
}

function openMind(mind) {
  selectedMind = mind;
  $('#mindDetailTitle').textContent = mind.name;
  $('#mindDetailCode').textContent = mind.code;
  $('#mindDetailDescription').textContent = mind.description;
  $('#mindDetailAccess').textContent = `${mind.access}${mind.premium ? ` · ${t('minds.premium')}` : ''}`;
  $('#mindDetailCategory').textContent = mind.category;
  $('#mindDetail').hidden = false;
  $('#mindDetailClose').focus();
}

function closeMind() {
  $('#mindDetail').hidden = true;
  selectedMind = null;
}

function useInStudio() {
  if (!selectedMind) return;
  const input = $('#promptInput');
  if (input) {
    input.value = `Use this Mind as inspiration: ${selectedMind.name}\n\n${selectedMind.description}\n\nCreate a practical, safe implementation brief for this capability.`;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  document.querySelector('[data-page="studio"]')?.click();
  $('#toast').textContent = t('minds.prompted');
  $('#toast').classList.add('show');
  closeMind();
}

async function copyBrief() {
  if (!selectedMind) return;
  const brief = `${selectedMind.name}\n${selectedMind.description}\nAccess: ${selectedMind.access}\nCategory: ${selectedMind.category}`;
  try {
    await navigator.clipboard.writeText(brief);
    $('#toast').textContent = t('minds.copied');
    $('#toast').classList.add('show');
  } catch (error) {
    $('#mindsCopyFallback').value = brief;
    $('#mindsCopyFallback').select();
    document.execCommand('copy');
  }
}

async function importCatalog() {
  const input = $('#mindsImportInput');
  const records = parseCatalog(input.value);
  if (!records.length) {
    $('#mindsImportStatus').textContent = t('minds.importError');
    return;
  }
  const seededNames = new Set(MINDS.map((mind) => mind.name.toLowerCase()));
  const importedOnly = records.filter((mind) => !seededNames.has(mind.name.toLowerCase()));
  allMinds = [...MINDS, ...importedOnly];
  try {
    await saveImported(allMinds);
    $('#mindsImportStatus').textContent = t('minds.imported', { count: importedOnly.length });
    input.value = '';
    render();
  } catch (error) {
    $('#mindsImportStatus').textContent = t('minds.importError');
  }
}

function init() {
  if (!$('#mindsGrid')) return;
  loadImported().then(render).catch(() => render());
  $('#mindsSearch').addEventListener('input', (event) => { filters.query = event.target.value; render(); });
  $('#mindsAccess').addEventListener('change', (event) => { filters.access = event.target.value; render(); });
  $('#mindsPremium').addEventListener('change', (event) => { filters.premium = event.target.value; render(); });
  $('#mindsCategory').replaceChildren(...CATEGORIES.map((category) => { const option = document.createElement('option'); option.value = category; option.textContent = category; return option; }));
  $('#mindsCategory').addEventListener('change', (event) => { filters.category = event.target.value; render(); });
  $('#mindsImportButton').addEventListener('click', importCatalog);
  $('#mindDetailClose').addEventListener('click', closeMind);
  $('#mindDetail').addEventListener('click', (event) => { if (event.target === $('#mindDetail')) closeMind(); });
  $('#mindUseButton').addEventListener('click', useInStudio);
  $('#mindCopyButton').addEventListener('click', copyBrief);
  $('#mindsImportInput').addEventListener('keydown', (event) => { if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') importCatalog(); });
  render();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
