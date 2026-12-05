const TEXT_MODEL_ID = '1eea8efe-f9bb-4029-b959-346d889e12cc';
const STORAGE_KEY = 'neonForgeWorkspace';
const APP_SOURCE_FILES = ['index.html', 'styles.css', 'main.js', 'bridge-chat.js', 'locales/en.json', 'miniapp.i18n.json', 'manifest.json', 'sw.js', 'icons/icon-192.svg', 'icons/icon-512.svg'];

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const standaloneMessages = {
  'actions.disableAdult': 'Disable 18+ mode',
  'actions.enableAdult': 'Enable 18+ mode',
  'actions.generate': 'Generate',
  'actions.generating': 'Generating…',
  'actions.removeModule': 'Remove module',
  'personality.builder': 'Builder',
  'personality.creativeMode': 'Creative',
  'personality.directMode': 'Direct',
  'personality.warmMode': 'Warm',
  'metrics.adult': '18+ mode',
  'metrics.studio': 'Studio',
  'metrics.adultHint': 'separate creative profile',
  'metrics.modeHint': 'direct + creative',
  'mode.enabled': 'ON',
  'brain.memoryCount': 'memories',
  'brain.empty': 'No memories yet',
  'modules.empty': 'No modules yet. Add your first capability.',
  'modules.defaultDescription': 'A new Neon Forge capability.',
  'models.selected': 'Selected',
  'models.use': 'Use model',
  'models.attached': 'Attached: ',
  'models.noUpload': 'No local model attached.',
  'staged.files': 'files',
  'response.loading': 'Thinking locally…',
  'errors.storageLoad': 'Workspace memory could not be loaded.',
  'errors.storageSave': 'Workspace memory could not be saved.',
  'errors.emptyPrompt': 'Write a prompt first.',
  'errors.generation': 'Generation is unavailable right now. Check the AI runtime or try again.',
  'errors.adultRequired': 'Enable 18+ mode first with the age confirmation.',
  'errors.characterFields': 'Add a character name and brief first.',
  'errors.githubFields': 'Add an owner, repository, and token first.',
  'errors.githubConnect': 'GitHub could not verify that token.',
  'errors.githubTokenFormat': 'Paste a full GitHub token beginning with ghp_ or github_pat_, without spaces or Bearer.',
  'errors.githubUnauthorized': 'GitHub rejected this token. Check that it is complete, active, and not expired.',
  'errors.githubForbidden': 'GitHub accepted the token but denied access. Give it repository Contents read/write access, then try again.',
  'errors.githubNotFound': 'GitHub could not access that repository. Check the owner, repository name, and token repository access.',
  'errors.githubInvalid': 'GitHub rejected the repository request. Check the repository name and token permissions.',
  'errors.githubNetwork': 'GitHub could not be reached. Check your connection, browser privacy settings, or try again.',
  'errors.githubNotConnected': 'Connect GitHub before committing.',
  'errors.githubCommit': 'GitHub could not create the commit. Check the repo, branch, and token permissions.',
  'toast.moduleRemoved': 'Module removed.',
  'toast.modelSelected': '{model} selected.',
  'toast.generated': 'Generation complete.',
  'toast.remembered': 'Prompt remembered in the mini brain.',
  'toast.moduleAdded': 'Module added to the forge.',
  'toast.adultDisabled': '18+ mode disabled and its session state cleared.',
  'toast.adultEnabled': '18+ mode enabled for this session.',
  'toast.characterSaved': 'Adult character module saved.',
  'toast.githubConnected': 'GitHub connected for this session.',
  'toast.githubPushed': 'Workspace committed and pushed.',
  'toast.catalogRefreshed': 'Model catalog refreshed.',
  'toast.modelAttached': 'Local model manifest attached.',
  'dialogs.moduleName': 'Name your new module',
  'dialogs.moduleDescription': 'What does this module do?',
  'dialogs.adultConfirm': 'Are you 18 or older and choosing to enable a separate mature creative profile?\n\nThis is self-confirmation, not age verification.',
  'github.disconnected': 'Not connected',
  'github.connected': 'Connected',
  'github.tokenMemory': 'Token held in memory only.',
  'github.committing': 'Creating blobs, tree, and commit…',
  'github.pushed': 'Pushed app files to main: ',
  'github.pagesReady': 'Pages link ready',
  'install.unavailable': 'Open the HTTPS GitHub Pages URL in Chrome or Edge, reload once, then use the browser menu if Install is not offered yet.',
  'install.accepted': 'Neon Forge installed.',
  'install.dismissed': 'Install dismissed.',
  'install.failed': 'Install could not be started.',
  'install.offlineUnavailable': 'Offline shell could not be registered in this preview.',
};

const t = (key, values) => {
  const localized = window.miniappI18n?.t?.(key, values);
  let message = localized && localized !== key ? localized : standaloneMessages[key] || key;
  if (values && typeof message === 'string') {
    Object.entries(values).forEach(([name, value]) => { message = message.replaceAll(`{${name}}`, String(value)); });
  }
  return message;
};

const catalogModels = [
  { id: TEXT_MODEL_ID, title: 'DeepSeek V4.1 Flash Instant', tag: 'Free · 1 credit', description: 'Fast hosted generation for everyday prompts, writing, and builder recipes.', capability: 'text → text' },
  { id: '3d341c50-3929-4058-9550-18b3fa5fdccf', title: 'MiniMax M3.1 Flash', tag: 'Free · 1 credit', description: 'Fast reasoning for larger build plans and technical drafts.', capability: 'text + image → text' },
  { id: 'e8099a1f-7009-42bf-bc34-2d1b8bc1eaca', title: 'Muse Ember', tag: 'Free · 1 credit', description: 'Compact creative help for characters, modules, and interface copy.', capability: 'text + image → text' },
];

const defaultModules = [
  { id: 'prompt-studio', name: 'Prompt Studio', description: 'Generate copy, plans, and structured ideas.', symbol: '✦', status: 'ready' },
  { id: 'mini-brain', name: 'Mini Brain', description: 'Keep project memories in a portable JSON manifest.', symbol: '◌', status: 'ready' },
  { id: 'github-shipyard', name: 'GitHub Shipyard', description: 'Commit the workspace brain and module manifest.', symbol: '⌁', status: 'ready' },
];

let state = {
  selectedModel: TEXT_MODEL_ID,
  personality: { creative: 72, direct: 84, warm: 58 },
  modules: defaultModules,
  brain: [],
  modelUpload: '',
  adultEnabled: false,
  character: null,
};
let adultConfirmed = false;
let githubConnected = false;
let installPrompt = null;
let toastTimer;

function showToast(message, kind = 'info') {
  const toast = $('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.dataset.kind = kind;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3600);
}

async function loadState() {
  try {
    const raw = await window.miniappsAI?.storage?.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return;
    state = {
      ...state,
      ...saved,
      personality: { ...state.personality, ...(saved.personality || {}) },
      modules: Array.isArray(saved.modules) ? saved.modules : state.modules,
      brain: Array.isArray(saved.brain) ? saved.brain : state.brain,
      adultEnabled: false,
    };
  } catch (error) {
    console.warn('Workspace state could not be loaded.', error);
    showToast(t('errors.storageLoad'));
  }
}

async function saveState() {
  try {
    await window.miniappsAI?.storage?.setItem(STORAGE_KEY, JSON.stringify({
      selectedModel: state.selectedModel,
      personality: state.personality,
      modules: state.modules,
      brain: state.brain.slice(-40),
      modelUpload: state.modelUpload,
      character: state.character,
    }));
  } catch (error) {
    console.warn('Workspace state could not be saved.', error);
    showToast(t('errors.storageSave'));
  }
}

function modelById(id) {
  return catalogModels.find((model) => model.id === id) || catalogModels[0];
}

function populateModelSelect() {
  const select = $('#modelSelect');
  if (!select) return;
  select.replaceChildren();
  catalogModels.forEach((model) => {
    const option = document.createElement('option');
    option.value = model.id;
    option.textContent = model.title;
    select.append(option);
  });
  select.value = modelById(state.selectedModel).id;
}

function populatePersonalitySelect() {
  const select = $('#personalitySelect');
  if (!select) return;
  const options = [
    ['builder', t('personality.builder')],
    ['creative', t('personality.creativeMode')],
    ['direct', t('personality.directMode')],
    ['warm', t('personality.warmMode')],
  ];
  select.replaceChildren();
  options.forEach(([value, label]) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    select.append(option);
  });
}

function renderMetrics() {
  $('#brainMetric').textContent = String(state.brain.length);
  $('#moduleMetric').textContent = String(state.modules.length);
  $('#modeMetric').textContent = state.adultEnabled ? t('metrics.adult') : t('metrics.studio');
  $('#modeHint').textContent = state.adultEnabled ? t('metrics.adultHint') : t('metrics.modeHint');
  $('#adultStatus').textContent = state.adultEnabled ? t('mode.enabled') : '18+';
  $('#adultToggleButton').textContent = state.adultEnabled ? t('actions.disableAdult') : t('actions.enableAdult');
}

function renderBrain() {
  const preview = $('#brainPreview');
  if (!preview) return;
  preview.replaceChildren();
  const orb = document.createElement('span');
  orb.className = 'memory-orb';
  preview.append(orb);
  const text = document.createElement('span');
  text.textContent = state.brain.length ? `${state.brain.length} ${t('brain.memoryCount')}` : t('brain.empty');
  preview.append(text);
}

function renderModules() {
  const list = $('#moduleList');
  if (!list) return;
  list.replaceChildren();
  if (!state.modules.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = t('modules.empty');
    list.append(empty);
  }
  state.modules.forEach((module) => {
    const card = document.createElement('article');
    card.className = 'module-card';
    const symbol = document.createElement('span');
    symbol.className = 'module-symbol';
    symbol.textContent = module.symbol || '＋';
    const body = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = module.name;
    const copy = document.createElement('p');
    copy.textContent = module.description;
    body.append(title, copy);
    const actions = document.createElement('div');
    actions.className = 'module-actions';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', t('actions.removeModule'));
    remove.addEventListener('click', async () => {
      state.modules = state.modules.filter((item) => item.id !== module.id);
      await saveState();
      renderAll();
      showToast(t('toast.moduleRemoved'));
    });
    actions.append(remove);
    card.append(symbol, body, actions);
    list.append(card);
  });
}

function renderModels() {
  const grid = $('#modelGrid');
  if (!grid) return;
  grid.replaceChildren();
  catalogModels.forEach((model) => {
    const card = document.createElement('article');
    card.className = `model-card${model.id === state.selectedModel ? ' selected' : ''}`;
    const top = document.createElement('div');
    top.className = 'model-top';
    const title = document.createElement('h3');
    title.textContent = model.title;
    const tag = document.createElement('span');
    tag.className = 'model-tag';
    tag.textContent = model.tag;
    top.append(title, tag);
    const copy = document.createElement('p');
    copy.textContent = model.description;
    const meta = document.createElement('div');
    meta.className = 'model-meta';
    meta.textContent = `${model.capability} · ${model.id.slice(0, 8)}`;
    const button = document.createElement('button');
    button.className = model.id === state.selectedModel ? 'secondary-button' : 'ghost-button';
    button.type = 'button';
    button.textContent = model.id === state.selectedModel ? t('models.selected') : t('models.use');
    button.addEventListener('click', async () => {
      state.selectedModel = model.id;
      await saveState();
      populateModelSelect();
      renderModels();
      showToast(t('toast.modelSelected', { model: model.title }));
    });
    card.append(top, copy, meta, button);
    grid.append(card);
  });
}

function renderStagedFiles() {
  const files = [
    ...APP_SOURCE_FILES.map((path) => [path, 1]),
    ['brain/mini-brain.json', state.brain.length],
    ['modules/manifest.json', state.modules.length],
    ['neon-forge.config.json', 1],
  ];
  const target = $('#stagedFiles');
  if (!target) return;
  target.replaceChildren();
  files.forEach(([path, count]) => {
    const chip = document.createElement('div');
    chip.className = 'file-chip';
    const mark = document.createElement('span');
    mark.textContent = '✓';
    const text = document.createElement('span');
    text.textContent = `${path} · ${count}`;
    chip.append(mark, text);
    target.append(chip);
  });
  $('#stagedCount').textContent = `${files.length} ${t('staged.files')}`;
}

function renderSliders() {
  ['creative', 'direct', 'warm'].forEach((key) => {
    const slider = $(`#${key}Slider`);
    const output = $(`#${key}Value`);
    if (slider && output) {
      slider.value = String(state.personality[key]);
      output.value = String(state.personality[key]);
      output.textContent = String(state.personality[key]);
    }
  });
}

function renderAll() {
  populateModelSelect();
  populatePersonalitySelect();
  renderMetrics();
  renderBrain();
  renderModules();
  renderModels();
  renderStagedFiles();
  renderSliders();
  const upload = $('#uploadStatus');
  if (upload) upload.textContent = state.modelUpload ? `${t('models.attached')} ${state.modelUpload}` : t('models.noUpload');
}

function showPage(pageName) {
  $$('.page').forEach((page) => page.classList.toggle('active', page.id === `page-${pageName}`));
  $$('[data-page]').forEach((button) => button.classList.toggle('active', button.dataset.page === pageName));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function personalityText() {
  const p = state.personality;
  return `Creative ${p.creative}/100, direct ${p.direct}/100, warm ${p.warm}/100.`;
}

function activeSystemPrompt() {
  const selected = $('#personalitySelect')?.value || 'builder';
  const adultLine = state.adultEnabled ? ' This is an adult-only fictional creative profile; keep characters clearly adult and consensual.' : '';
  return `You are Neon Forge, a focused local AI builder. Be direct, useful, imaginative, and honest about uncertainty. Personality preset: ${selected}. ${personalityText()}${adultLine} Do not claim to have taken actions you did not take.`;
}

async function generate() {
  const input = $('#promptInput');
  const response = $('#responseBox');
  const button = $('#generateButton');
  const prompt = input.value.trim();
  if (!prompt) {
    showToast(t('errors.emptyPrompt'));
    input.focus();
    return;
  }
  button.disabled = true;
  button.textContent = t('actions.generating');
  response.replaceChildren();
  const meta = document.createElement('div');
  meta.className = 'response-meta';
  meta.textContent = `${modelById(state.selectedModel).title} · ${state.adultEnabled ? t('metrics.adult') : t('metrics.studio')}`;
  const content = document.createElement('div');
  content.className = 'response-content';
  content.textContent = t('response.loading');
  response.append(meta, content);
  try {
    if (!window.miniappsAI?.callModel) throw new Error('AI runtime unavailable');
    const result = await window.miniappsAI.callModel({
      modelId: state.selectedModel,
      messages: [
        { role: 'system', content: activeSystemPrompt() },
        { role: 'user', content: prompt },
      ],
      timeoutMs: 45000,
    });
    const text = window.miniappsAI.extractText(result);
    if (!text) throw new Error('The model returned no text.');
    content.textContent = text;
    showToast(t('toast.generated'));
  } catch (error) {
    console.warn('Generation failed.', error);
    content.textContent = t('errors.generation');
    showToast(t('errors.generation'), 'error');
  } finally {
    button.disabled = false;
    button.replaceChildren();
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '✦';
    const label = document.createElement('span');
    label.textContent = t('actions.generate');
    button.append(icon, label);
  }
}

async function rememberPrompt() {
  const prompt = $('#promptInput').value.trim();
  if (!prompt) {
    showToast(t('errors.emptyPrompt'));
    return;
  }
  state.brain.push({ id: Date.now(), text: prompt, createdAt: new Date().toISOString() });
  state.brain = state.brain.slice(-40);
  await saveState();
  renderAll();
  showToast(t('toast.remembered'));
}

async function newModule() {
  const name = window.prompt(t('dialogs.moduleName'));
  if (!name?.trim()) return;
  const description = window.prompt(t('dialogs.moduleDescription')) || t('modules.defaultDescription');
  state.modules.push({ id: `module-${Date.now()}`, name: name.trim(), description: description.trim(), symbol: '＋', status: 'draft' });
  await saveState();
  renderAll();
  showPage('modules');
  showToast(t('toast.moduleAdded'));
}

async function toggleAdult() {
  if (state.adultEnabled) {
    state.adultEnabled = false;
    adultConfirmed = false;
    await saveState();
    renderAll();
    showToast(t('toast.adultDisabled'));
    return;
  }
  const confirmed = window.confirm(t('dialogs.adultConfirm'));
  if (!confirmed) return;
  adultConfirmed = true;
  state.adultEnabled = true;
  await saveState();
  renderAll();
  showToast(t('toast.adultEnabled'));
}

function openCharacter() {
  if (!state.adultEnabled || !adultConfirmed) {
    showToast(t('errors.adultRequired'));
    return;
  }
  $('#characterPanel').classList.remove('hidden');
  $('#characterPanel').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function saveCharacter() {
  if (!state.adultEnabled || !adultConfirmed) {
    showToast(t('errors.adultRequired'));
    return;
  }
  const name = $('#characterName').value.trim();
  const vibe = $('#characterVibe').value.trim();
  const brief = $('#characterPrompt').value.trim();
  if (!name || !brief) {
    showToast(t('errors.characterFields'));
    return;
  }
  state.character = { name, vibe, brief, updatedAt: new Date().toISOString() };
  const existing = state.modules.find((module) => module.id === 'adult-character');
  const description = `${name}${vibe ? ` · ${vibe}` : ''} · adult fictional persona`;
  if (existing) existing.description = description;
  else state.modules.push({ id: 'adult-character', name: 'Adult Character', description, symbol: '◇', status: 'draft' });
  await saveState();
  renderAll();
  showToast(t('toast.characterSaved'));
}

function base64FromText(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

async function githubRequest(url, options = {}) {
  let response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    throw new TypeError('GitHub network request failed.', { cause: error });
  }
  let body = null;
  try { body = await response.json(); } catch (_) { body = {}; }
  if (!response.ok) {
    throw Object.assign(new Error(body.message || `GitHub HTTP ${response.status}`), {
      status: response.status,
      githubMessage: body.message || '',
    });
  }
  return body;
}

function githubHeaders(token) {
  return { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' };
}

function normalizeGithubToken(value) {
  return String(value || '').replace(/[\s\u200B-\u200D\uFEFF]/g, '').trim();
}

function validGithubTokenFormat(token) {
  return /^(gh[pousr]_|github_pat_)[A-Za-z0-9_]+$/.test(token) && token.length >= 20;
}

function githubErrorMessage(error, action = 'connect') {
  const status = Number(error?.status || 0);
  if (status === 401) return t('errors.githubUnauthorized');
  if (status === 403) return t('errors.githubForbidden');
  if (status === 404) return t('errors.githubNotFound');
  if (status === 422) return t('errors.githubInvalid');
  if (error?.name === 'TypeError' || /failed to fetch|network/i.test(error?.message || '')) {
    return t('errors.githubNetwork');
  }
  return action === 'commit' ? t('errors.githubCommit') : t('errors.githubConnect');
}

async function readAppSourceFiles() {
  return Promise.all(APP_SOURCE_FILES.map(async (path) => {
    const response = await fetch(`./${path}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Could not read ${path}.`);
    return { path, content: await response.text() };
  }));
}

function githubPagesUrl(owner, repo) {
  return repo.toLowerCase() === `${owner.toLowerCase()}.github.io`
    ? `https://${owner}.github.io/`
    : `https://${owner}.github.io/${repo}/`;
}

async function connectGithub() {
  const token = normalizeGithubToken($('#githubToken').value);
  const owner = $('#githubOwner').value.trim();
  const repo = $('#githubRepo').value.trim().replace(/\.git$/i, '');
  const tokenInput = $('#githubToken');
  if (!token || !owner || !repo) {
    showToast(t('errors.githubFields'));
    tokenInput.focus();
    return;
  }
  if (!validGithubTokenFormat(token)) {
    $('#githubMessage').textContent = t('errors.githubTokenFormat');
    showToast(t('errors.githubTokenFormat'), 'error');
    tokenInput.focus();
    return;
  }
  tokenInput.value = token;
  const button = $('#connectGithubButton');
  button.disabled = true;
  try {
    const user = await githubRequest('https://api.github.com/user', { headers: githubHeaders(token) });
    const repository = await githubRequest(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, { headers: githubHeaders(token) });
    if (repository.permissions && repository.permissions.push === false) {
      throw Object.assign(new Error('Repository is not writable.'), { status: 403 });
    }
    githubConnected = true;
    $('#githubState').textContent = `${t('github.connected')} · ${user.login || owner}`;
    $('#githubState').classList.add('connected');
    $('#githubMessage').textContent = `${t('github.tokenMemory')} ${repository.full_name || `${owner}/${repo}`}`;
    showToast(t('toast.githubConnected'));
  } catch (error) {
    githubConnected = false;
    $('#githubState').textContent = t('github.disconnected');
    $('#githubState').classList.remove('connected');
    const message = githubErrorMessage(error);
    $('#githubMessage').textContent = message;
    showToast(message, 'error');
  } finally {
    button.disabled = false;
  }
}

async function commitGithub() {
  if (!githubConnected) {
    showToast(t('errors.githubNotConnected'));
    return;
  }
  const token = normalizeGithubToken($('#githubToken').value);
  const owner = $('#githubOwner').value.trim();
  const repo = $('#githubRepo').value.trim();
  const branch = 'main';
  const message = $('#commitMessage').value.trim() || 'Update Neon Forge workspace';
  if (!token || !owner || !repo) {
    showToast(t('errors.githubFields'));
    return;
  }
  if (!validGithubTokenFormat(token)) {
    $('#githubMessage').textContent = t('errors.githubTokenFormat');
    showToast(t('errors.githubTokenFormat'), 'error');
    $('#githubToken').focus();
    return;
  }
  const button = $('#commitGithubButton');
  button.disabled = true;
  $('#githubMessage').textContent = t('github.committing');
  const headers = githubHeaders(token);
  const root = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const workspaceFiles = [
    { path: 'neon-forge/brain/mini-brain.json', content: JSON.stringify(state.brain, null, 2) },
    { path: 'neon-forge/modules/manifest.json', content: JSON.stringify(state.modules, null, 2) },
    { path: 'neon-forge/neon-forge.config.json', content: JSON.stringify({ model: state.selectedModel, personality: state.personality, generatedAt: new Date().toISOString() }, null, 2) },
  ];
  try {
    const files = [...await readAppSourceFiles(), ...workspaceFiles];
    const ref = await githubRequest(`${root}/git/ref/heads/${encodeURIComponent(branch)}`, { headers });
    const baseSha = ref.object.sha;
    const baseCommit = await githubRequest(`${root}/git/commits/${baseSha}`, { headers });
    const treeEntries = [];
    for (const file of files) {
      const blob = await githubRequest(`${root}/git/blobs`, { method: 'POST', headers, body: JSON.stringify({ content: base64FromText(file.content), encoding: 'base64' }) });
      treeEntries.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha });
    }
    const tree = await githubRequest(`${root}/git/trees`, { method: 'POST', headers, body: JSON.stringify({ base_tree: baseCommit.tree.sha, tree: treeEntries }) });
    const commit = await githubRequest(`${root}/git/commits`, { method: 'POST', headers, body: JSON.stringify({ message, tree: tree.sha, parents: [baseSha] }) });
    await githubRequest(`${root}/git/refs/heads/${encodeURIComponent(branch)}`, { method: 'PATCH', headers, body: JSON.stringify({ sha: commit.sha, force: false }) });
    const pagesButton = $('#launchPagesButton');
    pagesButton.href = githubPagesUrl(owner, repo);
    pagesButton.classList.remove('hidden');
    $('#githubMessage').textContent = `${t('github.pushed')} ${commit.sha.slice(0, 7)} · ${t('github.pagesReady')}`;
    showToast(t('toast.githubPushed'));
  } catch (error) {
    console.warn('GitHub commit failed.', error);
    const message = githubErrorMessage(error, 'commit');
    $('#githubMessage').textContent = message;
    showToast(message, 'error');
  } finally {
    button.disabled = false;
  }
}

function handleInstall() {
  const isInstalled = window.matchMedia?.('(display-mode: standalone)').matches
    || window.navigator.standalone === true;
  if (isInstalled) {
    showToast(t('install.accepted'));
    return;
  }
  if (!installPrompt) {
    showToast(t('install.unavailable'));
    return;
  }
  installPrompt.prompt();
  installPrompt.userChoice.then((choice) => {
    showToast(choice.outcome === 'accepted' ? t('install.accepted') : t('install.dismissed'));
    installPrompt = null;
  }).catch(() => showToast(t('install.failed'), 'error'));
}

function bindEvents() {
  $$('[data-page]').forEach((button) => button.addEventListener('click', () => showPage(button.dataset.page)));
  $('#generateButton').addEventListener('click', generate);
  $('#clearPromptButton').addEventListener('click', () => { $('#promptInput').value = ''; $('#charCount').textContent = '0 / 4,000'; $('#promptInput').focus(); });
  $('#saveBrainButton').addEventListener('click', rememberPrompt);
  $('#promptInput').addEventListener('input', () => { $('#charCount').textContent = `${$('#promptInput').value.length.toLocaleString()} / 4,000`; });
  $('#promptInput').addEventListener('keydown', (event) => { if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') generate(); });
  $('#modelSelect').addEventListener('change', async (event) => { state.selectedModel = event.target.value; await saveState(); renderModels(); });
  $('#adultToggleButton').addEventListener('click', toggleAdult);
  $('#viewBrainButton').addEventListener('click', () => showToast(state.brain.length ? state.brain.map((item) => item.text).join(' · ') : t('brain.empty')));
  $('#refreshModelsButton').addEventListener('click', () => { renderModels(); showToast(t('toast.catalogRefreshed')); });
  $('#modelUpload').addEventListener('change', async (event) => { const file = event.target.files?.[0]; if (!file) return; state.modelUpload = file.name; await saveState(); renderAll(); showToast(t('toast.modelAttached')); });
  $('#newModuleButton').addEventListener('click', newModule);
  $('#adultCharacterButton').addEventListener('click', openCharacter);
  $('#closeCharacterButton').addEventListener('click', () => $('#characterPanel').classList.add('hidden'));
  $('#saveCharacterButton').addEventListener('click', saveCharacter);
  $('#connectGithubButton').addEventListener('click', connectGithub);
  $('#githubToken').addEventListener('input', () => {
    githubConnected = false;
    $('#githubState').textContent = t('github.disconnected');
    $('#githubState').classList.remove('connected');
    $('#launchPagesButton').classList.add('hidden');
  });
  $('#commitGithubButton').addEventListener('click', commitGithub);
  $('#installButton').addEventListener('click', handleInstall);
  $('#profileButton').addEventListener('click', () => showToast(t('toast.profile')));
  ['creative', 'direct', 'warm'].forEach((key) => $(`#${key}Slider`).addEventListener('input', async (event) => { state.personality[key] = Number(event.target.value); $(`#${key}Value`).textContent = event.target.value; await saveState(); }));
}

window.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); installPrompt = event; });
window.addEventListener('appinstalled', () => { installPrompt = null; showToast(t('install.accepted')); });

document.addEventListener('DOMContentLoaded', async () => {
  await loadState();
  bindEvents();
  renderAll();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', {
      scope: './',
      updateViaCache: 'none',
    }).then((registration) => {
      registration.update().catch(() => undefined);
    }).catch(() => {
      showToast(t('install.offlineUnavailable'));
    });
  }
});