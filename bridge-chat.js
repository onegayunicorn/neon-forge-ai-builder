const BRIDGE_MODEL_ID = '1eea8efe-f9bb-4029-b959-346d889e12cc';
const BRIDGE_STORAGE_KEY = 'neonForgeBridgeChat';
const WORKSPACE_STORAGE_KEY = 'neonForgeWorkspace';

const bridgeFallbacks = {
  'bridge.statusReady': 'Both workspaces are ready',
  'bridge.statusThinking': 'Reading both workspaces…',
  'bridge.statusError': 'The bridge needs attention',
  'bridge.emptyTitle': 'Start a conversation across both worlds.',
  'bridge.emptyCopy': 'Ask for a product idea, story connection, launch plan, character arc, or anything that benefits from both sides of your workspace.',
  'bridge.you': 'You',
  'bridge.assistant': 'Bridge AI',
  'bridge.error': 'The bridge could not answer right now. Check the AI runtime and try again.',
  'bridge.emptyPrompt': 'Write a message first.',
  'bridge.cleared': 'Bridge conversation cleared.',
  'bridge.saved': 'Story context saved for the next message.',
};
const t = (key, values) => {
  const translated = window.miniappI18n?.t?.(key, values);
  let text = translated && translated !== key ? translated : bridgeFallbacks[key] || key;
  Object.entries(values || {}).forEach(([name, value]) => { text = text.replaceAll(`{${name}}`, String(value)); });
  return text;
};

const $ = (selector) => document.querySelector(selector);
let messages = [];
let workspace = null;
let busy = false;

function safeText(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback;
}

async function loadBridgeData() {
  try {
    const [chatRaw, workspaceRaw] = await Promise.all([
      window.miniappsAI?.storage?.getItem(BRIDGE_STORAGE_KEY),
      window.miniappsAI?.storage?.getItem(WORKSPACE_STORAGE_KEY),
    ]);
    if (chatRaw) {
      const saved = JSON.parse(chatRaw);
      if (Array.isArray(saved)) messages = saved.filter((item) => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string').slice(-20);
    }
    if (workspaceRaw) workspace = JSON.parse(workspaceRaw);
  } catch (error) {
    console.warn('Bridge data could not be loaded.', error);
    workspace = null;
    messages = [];
  }
}

async function saveMessages() {
  try {
    await window.miniappsAI?.storage?.setItem(BRIDGE_STORAGE_KEY, JSON.stringify(messages.slice(-20)));
  } catch (error) {
    console.warn('Bridge conversation could not be saved.', error);
  }
}

function renderMessages() {
  const list = $('#bridgeMessages');
  if (!list) return;
  list.replaceChildren();
  if (!messages.length) {
    const empty = document.createElement('div');
    empty.className = 'bridge-empty';
    const icon = document.createElement('span');
    icon.className = 'bridge-empty-icon';
    icon.textContent = '↔';
    const title = document.createElement('strong');
    title.textContent = t('bridge.emptyTitle');
    const copy = document.createElement('p');
    copy.textContent = t('bridge.emptyCopy');
    empty.append(icon, title, copy);
    list.append(empty);
    return;
  }
  messages.forEach((message) => {
    const item = document.createElement('article');
    item.className = `bridge-message ${message.role === 'user' ? 'from-user' : 'from-assistant'}`;
    const label = document.createElement('span');
    label.className = 'bridge-message-label';
    label.textContent = message.role === 'user' ? t('bridge.you') : t('bridge.assistant');
    const content = document.createElement('p');
    content.textContent = message.content;
    item.append(label, content);
    list.append(item);
  });
  list.lastElementChild?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function setStatus(key, kind = '') {
  const status = $('#bridgeStatus');
  if (!status) return;
  status.textContent = t(key);
  status.className = `bridge-status ${kind}`.trim();
}

function selectedSources() {
  return {
    forge: $('#bridgeForgeSource')?.checked !== false,
    aura: $('#bridgeAuraSource')?.checked !== false,
  };
}

function forgeContext() {
  if (!workspace) return 'Neon Forge has no saved local workspace data yet.';
  const modules = Array.isArray(workspace.modules) ? workspace.modules : [];
  const brain = Array.isArray(workspace.brain) ? workspace.brain : [];
  const personality = workspace.personality || {};
  return [
    `Workspace mode: ${workspace.adultEnabled ? '18+ fictional creative profile enabled' : 'standard studio'}.`,
    `Selected model: ${safeText(workspace.selectedModel, 'default hosted model')}.`,
    `Personality: creative ${personality.creative ?? 72}/100, direct ${personality.direct ?? 84}/100, warm ${personality.warm ?? 58}/100.`,
    `Modules: ${modules.length ? modules.map((item) => `${safeText(item.name, 'Unnamed module')} — ${safeText(item.description, 'no description')}`).join('; ') : 'none saved'}.`,
    `Mini brain memories: ${brain.length ? brain.map((item) => safeText(item.text)).filter(Boolean).slice(-6).join(' | ') : 'none saved'}.`,
  ].join('\n');
}

function auraContext() {
  const brief = safeText($('#auraContextInput')?.value);
  return [
    'AuraStory is the creative half of this app: a writing, role-play, myth, and worldbuilding dashboard.',
    'Use this side for atmosphere, characters, scenes, lore, emotional arcs, and story continuity.',
    `Current story brief from the user: ${brief || 'No extra story brief saved yet.'}`,
  ].join('\n');
}

function buildContext() {
  const sources = selectedSources();
  const blocks = [];
  if (sources.forge) blocks.push(`NEON FORGE PROJECT CONTEXT\n${forgeContext()}`);
  if (sources.aura) blocks.push(`AURASTORY CREATIVE CONTEXT\n${auraContext()}`);
  return blocks.join('\n\n');
}

function systemPrompt() {
  return `You are Bridge AI inside Neon Forge + AuraStory. Connect practical product building with imaginative storytelling. Use only the workspace context supplied below; never claim to have accessed private files or the embedded AuraStory page directly. Be concise but useful. When the user asks for a plan, separate build steps from creative direction. When context is missing, ask one focused follow-up question.\n\n${buildContext()}`;
}

async function sendMessage() {
  if (busy) return;
  const input = $('#bridgeInput');
  const prompt = safeText(input?.value);
  if (!prompt) {
    setStatus('bridge.statusError', 'error');
    showBridgeToast(t('bridge.emptyPrompt'));
    input?.focus();
    return;
  }
  busy = true;
  const button = $('#bridgeSendButton');
  if (button) button.disabled = true;
  messages.push({ role: 'user', content: prompt });
  renderMessages();
  if (input) { input.value = ''; input.style.height = ''; }
  setStatus('bridge.statusThinking', 'thinking');
  try {
    if (!window.miniappsAI?.callModel || !window.miniappsAI?.extractText) throw new Error('AI runtime unavailable');
    const recent = messages.slice(-10).map((item) => ({ role: item.role, content: item.content }));
    const result = await window.miniappsAI.callModel({
      modelId: BRIDGE_MODEL_ID,
      messages: [{ role: 'system', content: systemPrompt() }, ...recent],
      timeoutMs: 45000,
    });
    const answer = safeText(window.miniappsAI.extractText(result));
    if (!answer) throw new Error('The model returned no text.');
    messages.push({ role: 'assistant', content: answer });
    await saveMessages();
    renderMessages();
    setStatus('bridge.statusReady');
  } catch (error) {
    console.warn('Bridge generation failed.', error);
    messages.pop();
    renderMessages();
    setStatus('bridge.statusError', 'error');
    showBridgeToast(t('bridge.error'));
  } finally {
    busy = false;
    if (button) button.disabled = false;
  }
}

function showBridgeToast(message) {
  const toast = $('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(showBridgeToast.timer);
  showBridgeToast.timer = window.setTimeout(() => toast.classList.remove('show'), 3600);
}

async function saveStoryContext() {
  try {
    const value = safeText($('#auraContextInput')?.value);
    await window.miniappsAI?.storage?.setItem('auraStoryBridgeContext', value);
    showBridgeToast(t('bridge.saved'));
  } catch (error) {
    console.warn('Story context could not be saved.', error);
  }
}

async function initBridgeChat() {
  await loadBridgeData();
  try {
    const savedContext = await window.miniappsAI?.storage?.getItem('auraStoryBridgeContext');
    if (savedContext && $('#auraContextInput')) $('#auraContextInput').value = savedContext;
  } catch (error) {
    console.warn('Story context could not be loaded.', error);
  }
  renderMessages();
  $('#bridgeSendButton')?.addEventListener('click', sendMessage);
  $('#bridgeClearButton')?.addEventListener('click', async () => {
    messages = [];
    await saveMessages();
    renderMessages();
    setStatus('bridge.statusReady');
    showBridgeToast(t('bridge.cleared'));
  });
  $('#bridgeSaveContextButton')?.addEventListener('click', saveStoryContext);
  $('#bridgeInput')?.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') sendMessage();
  });
  $('#bridgeInput')?.addEventListener('input', (event) => {
    event.target.style.height = 'auto';
    event.target.style.height = `${Math.min(event.target.scrollHeight, 180)}px`;
  });
}

document.addEventListener('DOMContentLoaded', initBridgeChat);
