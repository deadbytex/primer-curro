/* PrimerCurro · estado local (localStorage). Nada sale del navegador salvo que actives la IA. */
(function () {
  'use strict';
  window.PC = window.PC || {};
  const U = PC.utils;
  const D = PC.data;
  const KEY = 'primercurro.v1';

  function defaults() {
    return {
      version: 1,
      settings: { aiEnabled: false, provider: 'openai', apiKey: '', model: '', baseUrl: 'https://api.openai.com/v1' },
      cv: null,
      chats: [],
      activeChatId: null,
      checklist: {},
      ui: { tab: 'chat' }
    };
  }

  function merge(base, saved) {
    if (!saved || typeof saved !== 'object') return base;
    const out = defaults();
    out.settings = Object.assign({}, out.settings, saved.settings || {});
    out.cv = saved.cv && typeof saved.cv === 'object' ? saved.cv : null;
    out.chats = Array.isArray(saved.chats) ? saved.chats : [];
    out.activeChatId = saved.activeChatId || null;
    out.checklist = saved.checklist && typeof saved.checklist === 'object' ? saved.checklist : {};
    out.ui = Object.assign({}, out.ui, saved.ui || {});
    return out;
  }

  let state;
  let storageOk = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    state = raw ? merge(defaults(), JSON.parse(raw)) : defaults();
  } catch (e) {
    state = defaults();
    storageOk = false;
  }
  const listeners = new Set();

  function persist() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
      storageOk = true;
    } catch (e) {
      storageOk = false;
    }
    listeners.forEach(function (fn) { try { fn(state); } catch (e) { /* nada */ } });
  }

  function subscribe(fn) { listeners.add(fn); return function () { listeners.delete(fn); }; }

  /* ---------------- Ajustes ---------------- */
  function saveSettings(patch) {
    state.settings = Object.assign({}, state.settings, patch);
    persist();
  }

  function setTab(tab) {
    state.ui.tab = tab;
    persist();
  }

  /* ---------------- CV ---------------- */
  function setCv(cv) { state.cv = cv; persist(); }
  function clearCv() { state.cv = null; persist(); }

  /* ---------------- Conversaciones ---------------- */
  function makeChat() {
    const now = new Date().toISOString();
    const chat = { id: U.uid('chat'), title: 'Nueva conversación', createdAt: now, updatedAt: now, messages: [], context: {} };
    return chat;
  }

  function newChat() {
    const chat = makeChat();
    state.chats.unshift(chat);
    state.activeChatId = chat.id;
    persist();
    return chat;
  }

  function getChat(id) {
    return state.chats.find(function (c) { return c.id === id; }) || null;
  }

  function activeChat() {
    let chat = state.chats.find(function (c) { return c.id === state.activeChatId; });
    if (!chat) {
      chat = state.chats[0] || null;
      if (chat) state.activeChatId = chat.id;
    }
    return chat;
  }

  function setActiveChat(id) {
    if (getChat(id)) { state.activeChatId = id; persist(); }
  }

  function addMessage(chatId, msg) {
    const chat = getChat(chatId);
    if (!chat) return null;
    const message = Object.assign({ id: U.uid('msg'), at: new Date().toISOString() }, msg);
    chat.messages.push(message);
    chat.updatedAt = message.at;
    if (message.role === 'user' && (chat.title === 'Nueva conversación' || !chat.title)) {
      chat.title = U.truncate(String(message.content || 'Conversación').replace(/\s+/g, ' '), 46);
    }
    // ordenar por más reciente
    state.chats.sort(function (a, b) { return (b.updatedAt || '').localeCompare(a.updatedAt || ''); });
    persist();
    return message;
  }

  function updateMessage(chatId, msgId, patch) {
    const chat = getChat(chatId);
    if (!chat) return;
    const m = chat.messages.find(function (x) { return x.id === msgId; });
    if (m) { Object.assign(m, patch); chat.updatedAt = new Date().toISOString(); persist(); }
  }

  function updateChatContext(chatId, patch) {
    const chat = getChat(chatId);
    if (!chat) return;
    chat.context = Object.assign({}, chat.context || {}, patch);
    persist();
  }

  function deleteChat(id) {
    state.chats = state.chats.filter(function (c) { return c.id !== id; });
    if (state.activeChatId === id) state.activeChatId = state.chats.length ? state.chats[0].id : null;
    persist();
  }

  function clearChats() {
    state.chats = [];
    state.activeChatId = null;
    persist();
  }

  /* ---------------- Itinerario ---------------- */
  function toggleTask(taskId) {
    if (state.checklist[taskId]) delete state.checklist[taskId];
    else state.checklist[taskId] = true;
    persist();
  }

  function resetChecklist() { state.checklist = {}; persist(); }

  function checklistProgress() {
    let total = 0, done = 0;
    const byStage = {};
    D.ITINERARY.forEach(function (stage) {
      const s = { total: stage.items.length, done: 0 };
      stage.items.forEach(function (item) { total++; if (state.checklist[item.id]) { done++; s.done++; } });
      byStage[stage.id] = s;
    });
    return { total: total, done: done, percent: total ? Math.round((done / total) * 100) : 0, byStage: byStage };
  }

  /* ---------------- Datos ---------------- */
  function resetAll(keepSettings) {
    const settings = state.settings;
    state = defaults();
    if (keepSettings) state.settings = settings;
    persist();
  }

  function stats() {
    const p = checklistProgress();
    return {
      hasCv: !!state.cv,
      chats: state.chats.length,
      messages: state.chats.reduce(function (n, c) { return n + (c.messages ? c.messages.length : 0); }, 0),
      checklist: p.done + '/' + p.total,
      storageOk: storageOk
    };
  }

  PC.store = {
    get state() { return state; },
    get storageOk() { return storageOk; },
    subscribe: subscribe,
    saveSettings: saveSettings, setTab: setTab, setCv: setCv, clearCv: clearCv,
    newChat: newChat, getChat: getChat, activeChat: activeChat, setActiveChat: setActiveChat,
    addMessage: addMessage, updateMessage: updateMessage, updateChatContext: updateChatContext,
    deleteChat: deleteChat, clearChats: clearChats,
    toggleTask: toggleTask, resetChecklist: resetChecklist, checklistProgress: checklistProgress,
    resetAll: resetAll, stats: stats
  };
})();
