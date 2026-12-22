/* PrimerCurro · interfaz de usuario */
(function () {
  'use strict';
  window.PC = window.PC || {};
  const U = PC.utils, D = PC.data, st = PC.store;
  const esc = U.escapeHtml;
  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  const TABS = ['chat', 'cv', 'ofertas', 'itinerario', 'ajustes'];
  const OFFER_CHIPS = ['¿Encaja esta oferta conmigo?', 'Redacta un mensaje al reclutador', 'Redacta una carta breve'];

  const ui = {
    chatBusy: false,
    cvBusy: false, cvProgress: '', cvError: null, cvView: 'report', cvAiBusy: false, cvAiError: null,
    settingsMsg: null, settingsBusy: false
  };
  const offerState = {
    busy: false, progress: null, error: null, ocrText: '', result: null, source: null, fileName: null,
    imageUrl: null, textDraft: '', aiBusy: false, aiError: null, aiText: null
  };
  let copyRegistry = {};
  let copySeq = 0;
  let modalActions = [];

  /* ------------------------------------------------------------------ *
   * Utilidades de UI                                                    *
   * ------------------------------------------------------------------ */
  function copyRef(text) { const id = 'cp' + (++copySeq); copyRegistry[id] = String(text); return id; }
  function copyBtn(text, label, cls) {
    return '<button type="button" class="' + (cls || 'btn btn-ghost btn-sm') + '" data-copy="' + copyRef(text) + '">' + esc(label || 'Copiar') + '</button>';
  }
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) { /* probamos el método antiguo */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy'); document.body.removeChild(ta); return ok;
    } catch (e) { return false; }
  }
  let toastTimer = null;
  function toast(msg, type) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast show' + (type ? ' toast-' + type : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 3600);
  }

  function openModal(opts) {
    modalActions = opts.actions || [];
    const host = $('#modal');
    host.innerHTML = '<div class="modal-backdrop" data-modal-close></div>' +
      '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle">' +
      '<h3 id="modalTitle">' + esc(opts.title || '') + '</h3>' +
      '<div class="modal-body">' + (opts.html || '') + '</div>' +
      '<div class="modal-actions">' + modalActions.map(function (a, i) {
        return '<button type="button" class="btn ' + (a.className || 'btn-ghost') + '" data-modal-action="' + i + '">' + esc(a.label) + '</button>';
      }).join('') + '</div></div>';
    host.hidden = false;
    document.body.classList.add('modal-open');
    const first = $('[data-modal-action]', host);
    if (first) first.focus();
  }
  function closeModal() {
    const host = $('#modal');
    host.hidden = true; host.innerHTML = '';
    document.body.classList.remove('modal-open');
  }
  function confirmDialog(opts) {
    openModal({
      title: opts.title,
      html: '<p>' + (opts.html || esc(opts.text || '')) + '</p>',
      actions: [
        { label: opts.cancelText || 'Cancelar', className: 'btn-ghost', onClick: closeModal },
        { label: opts.confirmText || 'Sí, continuar', className: opts.danger ? 'btn-danger' : 'btn-primary', onClick: function () { closeModal(); opts.onConfirm(); } }
      ]
    });
  }

  /* ------------------------------------------------------------------ *
   * Modo (demo / IA / sin conexión)                                     *
   * ------------------------------------------------------------------ */
  function updateModePill() {
    const s = st.state.settings;
    const active = PC.ai.isActive(s);
    const offline = navigator.onLine === false;
    let cls = 'demo', text = 'Modo demo';
    if (active) {
      if (offline) { cls = 'offline'; text = 'IA sin conexión · demo'; }
      else { cls = 'ai'; text = 'IA activada · ' + s.model; }
    } else if (offline) { cls = 'offline'; text = 'Modo demo · sin conexión'; }
    $$('.mode-pill').forEach(function (el) {
      el.className = 'mode-pill mode-' + cls;
      el.innerHTML = '<span class="dot" aria-hidden="true"></span>' + esc(text);
    });
    const note = $('#composerNote');
    if (note) {
      note.innerHTML = active
        ? 'Respuestas generadas por <strong>' + esc((PC.ai.PROVIDERS[s.provider] || {}).name || s.provider) + ' · ' + esc(s.model) + '</strong>. Tu clave se guarda solo en este navegador. Si la IA falla, respondo en modo demo.'
        : 'Estás en <strong>modo demo</strong>: respuestas con guiones expertos adaptadas a tu CV, sin clave de IA y sin enviar tus datos a ningún sitio. Puedes conectar una IA en <a href="#app/ajustes">Ajustes</a>.';
    }
    const banner = $('#offlineBanner');
    if (banner) banner.hidden = !offline;
  }

  /* ------------------------------------------------------------------ *
   * Router por hash: #inicio · #app/chat · #app/cv · ...                *
   * ------------------------------------------------------------------ */
  function parseHash() {
    const h = (window.location.hash || '').replace(/^#\/?/, '');
    if (h.indexOf('app') === 0) {
      const tab = h.split('/')[1] || 'chat';
      return { view: 'app', tab: TABS.indexOf(tab) !== -1 ? tab : 'chat' };
    }
    return { view: 'landing', tab: null };
  }

  let currentView = 'landing';
  function applyRoute(scroll) {
    const r = parseHash();
    currentView = r.view;
    document.body.classList.toggle('in-app', r.view === 'app');
    $('#viewLanding').hidden = r.view !== 'landing';
    $('#viewApp').hidden = r.view !== 'app';
    if (r.view === 'app') {
      if (st.state.ui.tab !== r.tab) st.setTab(r.tab);
      $$('.app-tab').forEach(function (a) {
        const on = a.dataset.tab === r.tab;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      TABS.forEach(function (t) { $('#tab-' + t).hidden = t !== r.tab; });
      renderTab(r.tab);
      if (scroll !== false) window.scrollTo(0, 0);
    } else if (scroll !== false) {
      window.scrollTo(0, 0);
    }
  }
  function goApp(tab) {
    const target = '#app/' + (tab || 'chat');
    if (window.location.hash === target) applyRoute();
    else window.location.hash = target;
  }

  function renderTab(tab) {
    if (tab === 'chat') renderChatTab();
    else if (tab === 'cv') renderCvTab();
    else if (tab === 'ofertas') renderOfertasTab();
    else if (tab === 'itinerario') renderItinerary();
    else if (tab === 'ajustes') renderSettings();
    updateModePill();
  }

  /* ------------------------------------------------------------------ *
   * CHAT                                                                *
   * ------------------------------------------------------------------ */
  function cvCtx() {
    const cv = st.state.cv;
    return cv ? { analysis: cv.analysis, text: cv.text } : null;
  }
  function engineCtx(chat) {
    return {
      cv: st.state.cv,
      analysis: st.state.cv && st.state.cv.analysis ? st.state.cv.analysis : null,
      offer: (chat && chat.context && chat.context.offer) || null,
      lastTopic: (chat && chat.context && chat.context.lastTopic) || null
    };
  }
  function ensureChat() {
    let chat = st.activeChat();
    if (!chat) chat = st.newChat();
    if (!chat.messages.length) {
      const ctx = engineCtx(chat);
      st.addMessage(chat.id, { role: 'assistant', content: PC.engine.welcome(ctx), meta: { welcome: true, mode: 'demo' } });
      st.updateChatContext(chat.id, { suggestions: PC.engine.quickSuggestions(ctx) });
      chat = st.getChat(chat.id);
    }
    return chat;
  }

  function scrollMessages() {
    const box = $('#messages');
    if (box) box.scrollTop = box.scrollHeight;
  }

  function messageHtml(m) {
    const mine = m.role === 'user';
    const meta = m.meta || {};
    let inner;
    if (meta.pending) {
      inner = '<div class="msg-pending"><span class="typing" aria-hidden="true"><i></i><i></i><i></i></span><span class="msg-pending-text">' + esc(m.content || 'Escribiendo…') + '</span></div>';
    } else if (mine) {
      inner = '<div class="msg-text">' + esc(m.content).replace(/\n/g, '<br>') + '</div>' +
        (meta.kind === 'image' ? '<div class="msg-tag">Imagen analizada en tu navegador</div>' : '');
    } else {
      inner = '<div class="md">' + PC.markdown.render(m.content) + '</div>';
    }
    let foot = '';
    if (!mine && !meta.pending) {
      const label = meta.mode === 'ai' ? 'IA' : meta.mode === 'demo-fallback' ? 'Modo demo (la IA no respondió)' : 'Modo demo';
      foot = '<div class="msg-foot"><span class="msg-mode">' + esc(label) + '</span>' +
        '<button type="button" class="msg-copy" data-copy="' + copyRef(m.content) + '" aria-label="Copiar respuesta">Copiar</button></div>';
    }
    return '<div class="msg ' + (mine ? 'msg-user' : 'msg-bot') + (meta.error ? ' msg-error' : '') + '" data-msg-id="' + esc(m.id) + '">' +
      (mine ? '' : '<div class="msg-avatar" aria-hidden="true">' + logoSvg(18) + '</div>') +
      '<div class="msg-bubble">' + inner + foot + '</div></div>';
  }

  function renderHistory() {
    const host = $('#chatHistory');
    const chats = st.state.chats;
    if (!chats.length) { host.innerHTML = '<p class="muted small">Aún no hay conversaciones.</p>'; return; }
    host.innerHTML = chats.map(function (c) {
      const on = c.id === st.state.activeChatId;
      const last = c.messages && c.messages.length ? c.messages[c.messages.length - 1] : null;
      const snippet = last ? U.truncate(String(last.content || '').replace(/[#>*`\-]/g, ' ').replace(/\s+/g, ' ').trim(), 52) : 'Vacía';
      return '<div class="history-item' + (on ? ' active' : '') + '">' +
        '<button type="button" class="history-open" data-open-chat="' + esc(c.id) + '">' +
        '<span class="history-title">' + esc(c.title || 'Conversación') + '</span>' +
        '<span class="history-sub">' + esc(U.formatDate(c.updatedAt)) + ' · ' + esc(snippet) + '</span></button>' +
        '<button type="button" class="history-del" data-del-chat="' + esc(c.id) + '" aria-label="Borrar conversación" title="Borrar conversación">×</button></div>';
    }).join('');
  }

  function renderChatCtx(chat) {
    const host = $('#chatCtx');
    const cv = st.state.cv;
    const offer = chat && chat.context && chat.context.offer;
    let html = '';
    if (cv && cv.analysis) {
      html += '<a class="ctx-chip ctx-cv" href="#app/cv" title="Ver mi CV"><span class="ctx-dot"></span>CV: ' + esc(U.truncate(cv.fileName, 26)) + ' · ' + cv.analysis.score + '/100</a>';
    } else {
      html += '<a class="ctx-chip ctx-empty" href="#app/cv">Sin CV · súbelo para respuestas a medida</a>';
    }
    if (offer) html += '<span class="ctx-chip ctx-offer" title="Oferta analizada en esta conversación">Oferta: ' + esc(U.truncate(offer.title || 'sin título', 32)) + '</span>';
    host.innerHTML = html;
  }

  function renderChatTab(opts) {
    const chat = ensureChat();
    $('#chatSidebar').classList.remove('open');
    renderHistory();
    renderChatCtx(chat);
    const host = $('#messages');
    host.innerHTML = chat.messages.map(messageHtml).join('');
    $('#chatTitleMobile').textContent = chat.title || 'Asistente';
    const chips = (chat.context && chat.context.suggestions) || PC.engine.quickSuggestions(engineCtx(chat));
    const showChips = !ui.chatBusy;
    $('#chatSuggestions').innerHTML = showChips ? chips.map(function (s) {
      return '<button type="button" class="chip" data-suggestion="' + esc(s) + '">' + esc(s) + '</button>';
    }).join('') : '';
    $('#chatInput').disabled = ui.chatBusy;
    $('#btnSend').disabled = ui.chatBusy;
    $('#btnChatAttach').disabled = ui.chatBusy;
    updateModePill();
    requestAnimationFrame(scrollMessages);
  }

  function genericSuggestions() {
    const ctx = engineCtx(st.activeChat());
    return PC.engine.quickSuggestions(ctx);
  }

  /* Genera la respuesta del asistente: IA si está activa; si no o si falla, motor local. */
  async function generateAssistant(chat, opts) {
    const pendingId = opts.pendingId || (st.addMessage(chat.id, { role: 'assistant', content: '', meta: { pending: true } }) || {}).id;
    if (opts.pendingId) st.updateMessage(chat.id, pendingId, { content: '', meta: { pending: true } });
    ui.chatBusy = true;
    renderChatTab();
    const settings = st.state.settings;
    const active = PC.ai.isActive(settings);
    const offline = navigator.onLine === false;
    const local = opts.local();
    let text, mode = 'demo', topic = local.topic, suggestions = local.suggestions;

    if (active && !offline) {
      try {
        const fresh = st.getChat(chat.id);
        const history = fresh.messages.filter(function (m) {
          return m.id !== pendingId && !(m.meta && (m.meta.pending || m.meta.error));
        }).map(function (m) { return { role: m.role, content: m.meta && m.meta.kind === 'image' ? m.content + (opts.userTextExtra ? '\n' + opts.userTextExtra : '') : m.content }; });
        if (opts.extraPrompt) history.push({ role: 'user', content: opts.extraPrompt });
        text = await PC.ai.chat({ settings: settings, messages: history, cv: st.state.cv, offer: (fresh.context && fresh.context.offer) || null });
        mode = 'ai';
        topic = local.topic;
        suggestions = opts.aiSuggestions || genericSuggestions();
      } catch (e) {
        const msg = (e && e.userMessage) || PC.ai.friendlyError(e);
        text = '> ⚠️ No se pudo usar la IA: ' + msg + '\n\nTe respondo en **modo demo**.\n\n' + local.text;
        mode = 'demo-fallback';
      }
    } else if (active && offline) {
      text = '> ⚠️ No hay conexión a internet, así que no puedo usar la IA. Te respondo en **modo demo**.\n\n' + local.text;
      mode = 'demo-fallback';
    } else {
      text = local.text;
    }

    st.updateMessage(chat.id, pendingId, { content: text, meta: { mode: mode, topic: topic } });
    st.updateChatContext(chat.id, { lastTopic: topic || (chat.context && chat.context.lastTopic) || null, suggestions: suggestions });
    ui.chatBusy = false;
    renderChatTab();
  }

  async function respondInChat(userText) {
    const chat = st.activeChat();
    const local = PC.engine.respond({
      text: userText,
      cv: st.state.cv,
      offer: (chat.context && chat.context.offer) || null,
      lastTopic: (chat.context && chat.context.lastTopic) || null
    });
    await generateAssistant(chat, { local: function () { return local; } });
  }

  function offerChatSummary(o) {
    const m = o.match || {};
    let s = '### ' + (o.title || 'Oferta analizada') + '\n\n';
    s += (o.company ? '**' + o.company + '** · ' : '') + o.modality + ' · ' + o.contract + '\n\n';
    s += '**Experiencia:** ' + o.experience + '\n\n';
    if (m.hasCv) {
      s += '**' + m.verdict + ' · ' + m.score + '/100.** ' + m.verdictText + '\n\n';
      if (m.matched.length) s += '- **Coincide con tu CV:** ' + m.matched.join(', ') + '.\n';
      if (m.missing.length) s += '- **No aparece en tu CV:** ' + m.missing.join(', ') + '.\n';
      s += '\n**Qué destacar en tu candidatura**\n';
      if (m.evidence && m.evidence.length) {
        m.evidence.slice(0, 3).forEach(function (e) { s += '- **' + e.skill + '**: ' + (e.line ? 'ya lo mencionas en «' + e.line + '».' : 'ponlo en el perfil y en un proyecto.') + '\n'; });
      } else {
        s += '- Tu formación y tus proyectos: di en 2 líneas qué hiciste y con qué tecnologías.\n';
      }
    } else {
      s += 'No puedo calcular el encaje real porque aún no tengo tu CV. Súbelo en la pestaña **Mi CV** y vuelve a analizar la oferta.\n\n';
      s += '**Lo que pide la oferta:** ' + (m.required && m.required.length ? m.required.join(', ') : 'no se identifican requisitos técnicos claros') + '.\n';
    }
    if (o.watchouts && o.watchouts.length) s += '\n**Punto a aclarar:** ' + o.watchouts[0] + '\n';
    s += '\n**Preguntas útiles para el reclutador**\n';
    (o.questions || []).slice(0, 3).forEach(function (q) { s += '- ' + q + '\n'; });
    s += '\nEn la pestaña **Ofertas** tienes el análisis completo, el **mensaje al reclutador** y una **carta breve** listos para copiar. Aquí mismo puedo redactarlos si me lo pides.';
    return s;
  }

  async function analyzeOfferFlow(text, opts) {
    const chat = opts.chat;
    const o = PC.offer.analyze(text, cvCtx());
    st.updateChatContext(chat.id, { offer: o });
    offerState.result = o; offerState.ocrText = text; offerState.source = opts.source; offerState.fileName = opts.fileName || null;
    offerState.error = null; offerState.aiText = null; offerState.aiError = null;
    if (currentView === 'app' && parseHash().tab === 'ofertas') renderOfertasTab();
    const extraPrompt = 'Analiza la siguiente oferta de empleo para mi primer empleo IT. Compara con mi CV, dime si encaja, qué destacar, qué preguntar y redacta un mensaje breve al reclutador y una carta breve (con corchetes en los datos que falten).\n\n"""\n' + text.slice(0, 5000) + '\n"""';
    await generateAssistant(chat, {
      pendingId: opts.pendingId,
      local: function () { return { text: offerChatSummary(o), topic: 'oferta', suggestions: OFFER_CHIPS }; },
      extraPrompt: extraPrompt,
      userTextExtra: 'Texto leído de la imagen:\n"""\n' + text.slice(0, 5000) + '\n"""',
      aiSuggestions: OFFER_CHIPS
    });
  }

  async function sendChatText(text) {
    text = String(text || '').trim();
    if (!text || ui.chatBusy) return;
    const chat = ensureChat();
    st.addMessage(chat.id, { role: 'user', content: text });
    ui.chatBusy = false;
    renderChatTab();
    const fresh = st.getChat(chat.id);
    const ctxOffer = fresh.context && fresh.context.offer;
    if (PC.offer.looksLikeOffer(text) && !(ctxOffer && text.length < 120)) {
      await analyzeOfferFlow(text, { chat: fresh, source: 'text', fileName: null });
      return;
    }
    await respondInChat(text);
  }

  async function handleChatImage(file) {
    if (ui.chatBusy || !file) return;
    if (!PC.files.isImage(file)) { toast('Adjunta una imagen de la oferta (JPG, PNG, WEBP…). Para PDF o DOCX usa la pestaña Ofertas.', 'error'); return; }
    if (file.size > 12 * 1024 * 1024) { toast('La imagen es demasiado grande (máximo 12 MB).', 'error'); return; }
    const chat = ensureChat();
    const userLabel = 'He subido una imagen: ' + file.name;
    st.addMessage(chat.id, { role: 'user', content: userLabel, meta: { kind: 'image' } });
    const pending = st.addMessage(chat.id, { role: 'assistant', content: 'Leyendo la imagen…', meta: { pending: true } });
    ui.chatBusy = true;
    renderChatTab();
    let lastShown = '';
    const onProgress = function (p) {
      const txt = (p.text || 'Procesando la imagen…') + (p.percent != null ? ' ' + p.percent + '%' : '');
      if (txt === lastShown) return;
      lastShown = txt;
      const el = document.querySelector('[data-msg-id="' + pending.id + '"] .msg-pending-text');
      if (el) el.textContent = txt;
    };
    try {
      const res = await PC.files.extract(file, onProgress);
      if (res.text.replace(/\s/g, '').length < 20) {
        const e = new Error('short'); e.userMessage = 'No se ha podido leer texto suficiente de la imagen. Prueba con una captura más nítida y recta, o pega el texto de la oferta.'; throw e;
      }
      ui.chatBusy = false;
      await analyzeOfferFlow(res.text, { chat: st.getChat(chat.id), pendingId: pending.id, source: 'image', fileName: file.name });
    } catch (e) {
      const msg = (e && e.userMessage) || 'No se pudo leer la imagen.';
      st.updateMessage(chat.id, pending.id, { content: '⚠️ ' + msg + '\n\nPuedes intentarlo con una captura más nítida, pegar el texto de la oferta en el chat o usar la pestaña **Ofertas**.', meta: { error: true, mode: 'demo' } });
      ui.chatBusy = false;
      renderChatTab();
    }
  }

  /* ------------------------------------------------------------------ *
   * MI CV                                                               *
   * ------------------------------------------------------------------ */
  function ringHtml(score) {
    const v = Math.max(0, Math.min(100, Number(score) || 0));
    return '<div class="ring" style="--val:' + v + '" role="img" aria-label="Puntuación ' + v + ' sobre 100"><div class="ring-inner"><strong>' + v + '</strong><span>/100</span></div></div>';
  }
  function barHtml(percent, label) {
    const v = Math.max(0, Math.min(100, Number(percent) || 0));
    return '<div class="bar" role="img" aria-label="' + esc(label || '') + ' ' + v + ' por ciento"><span style="width:' + v + '%"></span></div>';
  }

  function cvUploadCardHtml() {
    return '<section class="upload-card card">' +
      '<div class="upload-drop" id="cvDrop" tabindex="0" role="button" aria-label="Subir mi CV">' +
      '<div class="upload-icon" aria-hidden="true">' + iconSvg('upload') + '</div>' +
      '<h2>Sube tu CV y te damos un diagnóstico</h2>' +
      '<p>PDF, DOCX o TXT · máximo 15 MB. Se lee <strong>en tu navegador</strong>: no se envía a ningún servidor.</p>' +
      '<span class="btn btn-primary">Elegir archivo</span>' +
      '<p class="upload-alt">o arrastra el archivo aquí</p>' +
      '</div>' +
      '<div class="upload-example"><span>¿Aún no tienes CV?</span><button type="button" class="btn btn-soft btn-sm" data-action="cv-sample">Probar con un CV de ejemplo</button></div>' +
      '</section>' +
      '<section class="card prose-card">' +
      '<h3>Qué vas a recibir</h3>' +
      '<div class="mini-grid">' +
      '<div><h4>Puntos fuertes</h4><p>Lo que ya juega a tu favor, explicado para que lo aproveches.</p></div>' +
      '<div><h4>Lo que falta y lo que sobra</h4><p>Carencias ordenadas por prioridad y frases que restan, con alternativa.</p></div>' +
      '<div><h4>Orientación a un puesto</h4><p>Qué perfil junior encaja con tu CV y a qué puestos aplicar.</p></div>' +
      '<div><h4>Versión mejorada</h4><p>Un borrador de perfil y ejemplos de redacción para alguien sin experiencia.</p></div>' +
      '</div></section>';
  }

  function cvReportHtml(cv) {
    const a = cv.analysis;
    const aiActive = PC.ai.isActive(st.state.settings);
    const tracks = a.tracks || [];
    const priorityClass = { alta: 'prio-alta', media: 'prio-media', baja: 'prio-baja' };
    const groups = { web: 'Desarrollo', qa: 'QA', support: 'Soporte', data: 'Datos', ops: 'DevOps', security: 'Seguridad', erp: 'ERP', soft: 'Competencias' };

    let h = '';
    h += '<section class="cv-top card">' +
      ringHtml(a.score) +
      '<div class="cv-top-main">' +
      '<div class="cv-file-row"><h2>' + esc(cv.fileName) + '</h2><span class="badge badge-soft">Diagnóstico local</span></div>' +
      '<p class="cv-score-label">' + esc(a.scoreLabel) + ' · ' + a.words + ' palabras · ' + (a.sections.length || 0) + ' secciones detectadas</p>' +
      '<p class="muted">Perfil que mejor encaja: <strong>' + esc(a.topTrack.name) + '</strong>' + (a.profileClear ? ' · ' + esc(a.topTrack.role) : ' · aún con poca señal') + '</p>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-ghost btn-sm" data-action="cv-change">Cambiar CV</button>' +
      (aiActive
        ? '<button type="button" class="btn btn-primary btn-sm" data-action="cv-ai"' + (ui.cvAiBusy ? ' disabled' : '') + '>' + (ui.cvAiBusy ? 'Analizando con IA…' : (cv.aiFeedback ? 'Regenerar análisis con IA' : 'Análisis experto con IA')) + '</button>'
        : '<a class="btn btn-soft btn-sm" href="#app/ajustes">Activar IA para un análisis más profundo</a>') +
      '<button type="button" class="btn btn-soft btn-sm" data-action="cv-ask">Preguntar al asistente</button>' +
      '<button type="button" class="btn btn-ghost btn-sm btn-danger-text" data-action="cv-remove">Quitar CV</button>' +
      '</div></div></section>';

    if (ui.cvAiError) h += '<div class="alert alert-error" role="alert"><strong>No se pudo completar el análisis con IA.</strong> ' + esc(ui.cvAiError) + ' El diagnóstico local sigue disponible.</div>';
    if (ui.cvAiBusy) h += '<div class="alert alert-info"><span class="spinner" aria-hidden="true"></span> Analizando tu CV con IA… puede tardar unos segundos.</div>';
    if (cv.aiFeedback && !ui.cvAiBusy) {
      h += '<section class="card ai-card"><div class="card-head"><h3>Análisis con IA</h3><span class="badge badge-ai">' + esc((PC.ai.PROVIDERS[cv.aiFeedback.provider] || {}).short || cv.aiFeedback.provider) + ' · ' + esc(cv.aiFeedback.model) + '</span></div>' +
        '<div class="md">' + PC.markdown.render(cv.aiFeedback.text) + '</div>' + copyBtn(cv.aiFeedback.text, 'Copiar análisis', 'btn btn-ghost btn-sm') + '</section>';
    }

    // Puntos fuertes y carencias
    h += '<div class="report-grid">';
    h += '<section class="card"><h3 class="card-title good">Puntos fuertes</h3><ul class="check-list">' +
      a.strengths.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></section>';
    h += '<section class="card"><h3 class="card-title warn">Lo que falta</h3><ul class="gap-list">' +
      a.gaps.map(function (g) {
        return '<li><span class="prio ' + (priorityClass[g.priority] || '') + '">' + esc(g.priority) + '</span><div><strong>' + esc(g.title) + '</strong><p>' + esc(g.detail) + '</p></div></li>';
      }).join('') + '</ul></section>';
    h += '</div>';

    h += '<section class="card"><h3 class="card-title bad">Lo que sobra o resta</h3><ul class="minus-list">' +
      a.remove.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></section>';

    // Orientación
    h += '<section class="card"><h3>Orientación a un puesto concreto</h3>';
    if (!a.profileClear) h += '<p class="muted">Tu CV aún no muestra un perfil claro. Estas son las opciones que más se acercan a lo que aparece; añade habilidades y proyectos concretos para afinar.</p>';
    else h += '<p class="muted">Estos perfiles junior encajan con las habilidades y palabras que aparecen en tu CV. Cuanto más alto, más señales hay.</p>';
    h += '<div class="track-list">' + tracks.map(function (t, i) {
      return '<div class="track' + (i === 0 && a.profileClear ? ' track-top' : '') + '">' +
        '<div class="track-head"><strong>' + esc(t.name) + '</strong><span class="track-conf">' + (t.confidence || 0) + '%</span></div>' +
        barHtml(t.confidence || 0, 'Confianza en ' + t.name) +
        '<p class="small muted">' + esc(t.desc) + '</p>' +
        (t.matched.length ? '<p class="small"><span class="muted">Señales en tu CV:</span> ' + esc(t.matched.slice(0, 8).join(', ')) + '</p>' : '<p class="small muted">Sin señales claras todavía.</p>') +
        '<p class="small"><span class="muted">Puestos a buscar:</span> ' + esc(t.roles.slice(0, 3).join(' · ')) + '</p>' +
        '</div>';
    }).join('') + '</div>';
    h += '<div class="btn-row"><button type="button" class="btn btn-soft btn-sm" data-action="cv-ask-projects">¿Qué proyectos hago para este perfil?</button></div></section>';

    // Versión mejorada
    h += '<section class="card"><h3>Versión mejorada</h3>' +
      '<h4 class="sub">Borrador de perfil profesional</h4>' +
      '<p class="muted small">Sustituye tu actual «Sobre mí» por algo parecido a esto. Usa solo datos que sean verdad.</p>' +
      '<blockquote class="draft">' + esc(a.improved.profile) + '</blockquote>' +
      '<div class="btn-row">' + copyBtn(a.improved.profile, 'Copiar borrador') + '</div>' +
      '<h4 class="sub">Cómo describir tus proyectos</h4>' +
      a.improved.bullets.map(function (b) {
        return '<div class="bullet-draft"><strong>' + esc(b.title) + '</strong><p>' + esc(b.text) + '</p></div>';
      }).join('') +
      '<h4 class="sub">Consejos de redacción</h4>' +
      '<div class="tips">' + a.tips.map(function (t) {
        return '<details class="tip"><summary>' + esc(t.title) + '</summary>' +
          '<div class="tip-body"><p><span class="tag tag-before">Antes</span> ' + esc(t.before) + '</p>' +
          '<p><span class="tag tag-after">Después</span> ' + esc(t.after) + '</p>' +
          '<p class="muted small">' + esc(t.why) + '</p></div></details>';
      }).join('') + '</div></section>';

    // Desglose
    h += '<section class="card"><h3>De dónde sale tu puntuación</h3><div class="breakdown">' +
      a.breakdown.map(function (b) {
        return '<div class="break-row"><span>' + esc(b.label) + '</span>' + barHtml(Math.round((b.points / b.max) * 100), b.label) + '<span class="break-num">' + b.points + '/' + b.max + '</span></div>';
      }).join('') + '</div>' +
      '<p class="small muted">La puntuación es una guía para priorizar mejoras, no una nota oficial. Un CV de una página, claro y con proyectos visibles ya está por encima de la media de muchos juniors.</p></section>';

    return h;
  }

  function renderCvTab() {
    const host = $('#cvContent');
    if (ui.cvBusy) {
      host.innerHTML = '<section class="card processing"><span class="spinner" aria-hidden="true"></span><div><h2>Leyendo tu CV…</h2><p id="cvProgress">' + esc(ui.cvProgress || 'Preparando el archivo') + '</p></div></section>';
      return;
    }
    let h = '';
    if (ui.cvError) h += '<div class="alert alert-error" role="alert"><strong>No se pudo leer el CV.</strong> ' + esc(ui.cvError) + '</div>';
    const cv = st.state.cv;
    if (!cv) { host.innerHTML = h + cvUploadCardHtml(); return; }

    h += '<div class="subtabs" role="tablist" aria-label="Vistas del CV">' +
      '<button type="button" role="tab" aria-selected="' + (ui.cvView === 'report') + '" class="subtab' + (ui.cvView === 'report' ? ' active' : '') + '" data-cv-view="report">Diagnóstico</button>' +
      '<button type="button" role="tab" aria-selected="' + (ui.cvView === 'text') + '" class="subtab' + (ui.cvView === 'text' ? ' active' : '') + '" data-cv-view="text">Texto extraído</button>' +
      '</div>';
    if (ui.cvView === 'text') {
      h += '<section class="card"><h3>Texto extraído de tu CV</h3>' +
        '<p class="muted small">Si el PDF se ha leído regular (columnas, tablas, iconos), corrige aquí el texto y pulsa «Guardar y reanalizar». También puedes pegar tu CV escrito a mano.</p>' +
        '<textarea id="cvTextArea" class="textarea mono" rows="16" spellcheck="false" aria-label="Texto del CV">' + esc(cv.text) + '</textarea>' +
        '<div class="btn-row"><button type="button" class="btn btn-primary" data-action="cv-reanalyze">Guardar y reanalizar</button>' +
        '<button type="button" class="btn btn-ghost" data-action="cv-view-report">Ver diagnóstico</button></div></section>';
    } else {
      h += cvReportHtml(cv);
    }
    host.innerHTML = h;
  }

  async function analyzeCvText(text) {
    if (!text || text.replace(/\s/g, '').length < 40) {
      ui.cvError = 'El texto del CV es demasiado corto. Revisa que hayas copiado o subido el contenido completo.';
      renderCvTab(); return;
    }
    const analysis = PC.cv.analyze(text);
    st.setCv({ fileName: st.state.cv ? st.state.cv.fileName : 'cv.txt', text: text, analysis: analysis, uploadedAt: new Date().toISOString(), aiFeedback: null });
    ui.cvAiError = null; ui.cvView = 'report'; renderCvTab();
  }

  async function handleCvFile(file) {
    if (!file || ui.cvBusy) return;
    ui.cvError = null;
    const kind = PC.files.fileKind(file);
    if (kind === 'image') { ui.cvError = 'Para el CV sube un PDF, DOCX o TXT. Las imágenes (fotos de ofertas) van en la pestaña Ofertas o en el chat.'; renderCvTab(); return; }
    if (kind === 'unknown' || kind === 'doc') { ui.cvError = kind === 'doc' ? 'El formato .doc antiguo no se puede leer. Guárdalo como .docx o PDF.' : 'Formato no admitido. Usa PDF, DOCX o TXT.'; renderCvTab(); return; }
    if (file.size > 15 * 1024 * 1024) { ui.cvError = 'El archivo es demasiado grande (máximo 15 MB).'; renderCvTab(); return; }
    ui.cvBusy = true; ui.cvProgress = 'Abriendo ' + file.name + '…'; renderCvTab();
    try {
      const res = await PC.files.extract(file, function (p) {
        const el = $('#cvProgress');
        if (el) el.textContent = p.text + (p.percent != null ? ' ' + p.percent + '%' : '');
      });
      const analysis = PC.cv.analyze(res.text);
      st.setCv({ fileName: file.name, text: res.text, analysis: analysis, uploadedAt: new Date().toISOString(), aiFeedback: null });
      ui.cvBusy = false; ui.cvAiError = null; ui.cvView = 'report';
      renderCvTab(); updateModePill();
      toast('CV analizado. Revisa el diagnóstico y las mejoras propuestas.');
    } catch (e) {
      ui.cvBusy = false;
      ui.cvError = (e && e.userMessage) || 'No se pudo leer el archivo. Prueba con otro PDF, DOCX o TXT.';
      renderCvTab();
    }
  }

  function loadSampleCv() {
    ui.cvError = null; ui.cvBusy = false;
    st.setCv({ fileName: 'cv-ejemplo.txt', text: D.SAMPLE_CV, analysis: PC.cv.analyze(D.SAMPLE_CV), uploadedAt: new Date().toISOString(), source: 'sample', aiFeedback: null });
    ui.cvView = 'report'; ui.cvAiError = null;
    renderCvTab(); updateModePill();
    toast('CV de ejemplo cargado. Así se ve un diagnóstico.');
  }

  async function runCvAi() {
    if (ui.cvAiBusy || !st.state.cv) return;
    const settings = st.state.settings;
    if (!PC.ai.isActive(settings)) { toast('Activa primero la IA en Ajustes.', 'error'); return; }
    ui.cvAiBusy = true; ui.cvAiError = null; renderCvTab();
    try {
      const text = await PC.ai.analyzeCv({ settings: settings, cv: st.state.cv });
      const cv = Object.assign({}, st.state.cv, { aiFeedback: { text: text, provider: settings.provider, model: settings.model, at: new Date().toISOString() } });
      ui.cvAiBusy = false; st.setCv(cv); renderCvTab();
      toast('Análisis con IA añadido a tu diagnóstico.');
    } catch (e) {
      ui.cvAiBusy = false;
      ui.cvAiError = (e && e.userMessage) || PC.ai.friendlyError(e);
      renderCvTab();
    }
  }

  async function askAssistant(text, tab) {
    goApp('chat');
    setTimeout(function () { sendChatText(text); }, 30);
  }

  /* ------------------------------------------------------------------ *
   * OFERTAS                                                             *
   * ------------------------------------------------------------------ */
  function offerHeaderChips(o) {
    const chips = [];
    if (o.company) chips.push(o.company);
    if (o.modality && o.modality !== 'No indicada') chips.push(o.modality);
    if (o.contract && o.contract !== 'No indicado') chips.push(o.contract);
    chips.push(o.experience);
    return chips.map(function (c) { return '<span class="badge badge-soft">' + esc(c) + '</span>'; }).join('');
  }

  function matchSummaryHtml(o) {
    const m = o.match;
    if (!m.hasCv) {
      return '<p class="muted">Aún no has subido tu CV, así que no puedo calcular el encaje real. Mientras tanto, esto es lo que pide la oferta:</p>' +
        (m.required.length ? '<div class="chips">' + m.required.map(function (r) { return '<span class="skill-chip">' + esc(r) + '</span>'; }).join('') + '</div>' : '<p class="muted small">No se han identificado requisitos técnicos concretos.</p>') +
        '<div class="btn-row"><a class="btn btn-primary btn-sm" href="#app/cv">Subir mi CV</a></div>';
    }
    let h = '<div class="match-top">' + ringHtml(m.score) +
      '<div><div class="badge badge-' + m.tone + '">' + esc(m.verdict) + '</div><p>' + esc(m.verdictText) + '</p></div></div>';
    if (m.matched.length) {
      h += '<h4 class="sub">Coincide con tu CV</h4><div class="chips">' + m.matched.map(function (s) { return '<span class="skill-chip chip-good">' + esc(s) + '</span>'; }).join('') + '</div>';
    }
    if (m.missing.length) {
      h += '<h4 class="sub">No aparece en tu CV</h4><div class="chips">' + m.missing.map(function (s) { return '<span class="skill-chip chip-bad">' + esc(s) + '</span>'; }).join('') + '</div>' +
        '<p class="small muted">No hace falta tenerlo todo. Si algo lo has tocado aunque sea en un curso, añádelo al CV con honestidad; si no, muestra tu plan para aprenderlo.</p>';
    }
    if (m.nice && m.nice.length) {
      h += '<h4 class="sub">Deseable</h4><div class="chips">' + m.nice.map(function (s) {
        const has = m.niceMatched && m.niceMatched.indexOf(s) !== -1;
        return '<span class="skill-chip' + (has ? ' chip-good' : '') + '">' + esc(s) + (has ? ' ✓' : '') + '</span>';
      }).join('') + '</div>';
    }
    if (!m.required.length) h += '<p class="small muted">No se han identificado requisitos técnicos concretos; el encaje se estima por el tipo de perfil.</p>';
    if (m.notes && m.notes.length) {
      h += '<ul class="plain-list">' + m.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>';
    }
    return h;
  }

  function offerResultHtml(o) {
    const m = o.match;
    let h = '<section class="card offer-head"><div class="offer-title-row"><h2>' + esc(o.title || 'Oferta sin título') + '</h2><span class="badge badge-soft">' + esc(o.track ? o.track.name : 'Perfil no identificado') + '</span></div>' +
      '<div class="chips">' + offerHeaderChips(o) + '</div>' +
      '<p class="small muted">' + (offerState.source === 'image' ? 'Texto leído de la imagen «' + esc(offerState.fileName || 'imagen') + '» con OCR en tu navegador. Si hay errores, corrige el texto abajo y vuelve a analizar.' : 'Análisis generado en tu navegador a partir del texto de la oferta.') + '</p></section>';

    h += '<section class="card"><h3>Encaje con tu CV</h3>' + matchSummaryHtml(o) + '</section>';

    h += '<div class="report-grid">';
    h += '<section class="card"><h3>Qué destacar en tu candidatura</h3>';
    if (m.hasCv && m.evidence && m.evidence.length) {
      h += '<ul class="check-list">' + m.evidence.map(function (e) {
        return '<li><strong>' + esc(e.skill) + ':</strong> ' + (e.line ? 'ya lo mencionas en «' + esc(e.line) + '». <span class="muted">Ponlo también en las dos primeras líneas de tu perfil y en la carta.</span>' : 'aparece en tu CV. <span class="muted">Asegúrate de que se vea en el perfil o en un proyecto.</span>') + '</li>';
      }).join('') + '</ul>';
      if (m.extras && m.extras.length) h += '<p class="small"><span class="muted">Otros puntos que puedes mencionar si vienen al caso:</span> ' + esc(m.extras.slice(0, 5).join(', ')) + '.</p>';
    } else if (m.hasCv) {
      h += '<p class="muted">No se han identificado coincidencias técnicas claras. Destaca tu formación, tus proyectos y tu motivación real por el puesto.</p>';
    } else {
      h += '<p class="muted">Sube tu CV y te digo exactamente qué líneas destacar para esta oferta.</p>';
    }
    h += '</section>';

    h += '<section class="card"><h3>Puntos a aclarar</h3><ul class="plain-list">' + (o.watchouts || []).map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></section>';
    h += '</div>';

    h += '<section class="card"><div class="card-head"><h3>Preguntas para el reclutador</h3>' + copyBtn(o.questions.map(function (q) { return '- ' + q; }).join('\n'), 'Copiar preguntas') + '</div>' +
      '<ol class="plain-list">' + (o.questions || []).map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol></section>';

    h += '<section class="card"><h3>Tus borradores</h3>' +
      (m.hasCv ? '' : '<p class="alert alert-info small">Estos textos son genéricos porque no tienes CV cargado. Sube tu CV y vuelve a analizar la oferta para personalizarlos con tus habilidades reales.</p>') +
      '<div class="draft-block"><div class="card-head"><h4 class="sub">Mensaje breve al reclutador</h4>' + copyBtn(o.drafts.recruiterMessage, 'Copiar mensaje') + '</div>' +
      '<pre class="draft-pre">' + esc(o.drafts.recruiterMessage) + '</pre></div>' +
      '<div class="draft-block"><div class="card-head"><h4 class="sub">Carta breve</h4>' + copyBtn(o.drafts.coverLetter, 'Copiar carta') + '</div>' +
      '<pre class="draft-pre">' + esc(o.drafts.coverLetter) + '</pre></div>' +
      '<p class="small muted">Rellena los corchetes con datos reales y cambia lo que no encaje con tu situación. No inventes experiencia ni tecnologías.</p>' +
      '<div class="btn-row"><button type="button" class="btn btn-soft btn-sm" data-action="offer-to-chat">Comentar esta oferta con el asistente</button>' +
      (PC.ai.isActive(st.state.settings)
        ? '<button type="button" class="btn btn-primary btn-sm" data-action="offer-ai"' + (offerState.aiBusy ? ' disabled' : '') + '>' + (offerState.aiBusy ? 'Analizando con IA…' : (offerState.aiText ? 'Regenerar análisis con IA' : 'Análisis experto con IA')) + '</button>'
        : '<a class="btn btn-soft btn-sm" href="#app/ajustes">Activar IA para un análisis más profundo</a>') +
      '</div></section>';

    if (offerState.aiError) h += '<div class="alert alert-error" role="alert"><strong>No se pudo completar el análisis con IA.</strong> ' + esc(offerState.aiError) + '</div>';
    if (offerState.aiBusy) h += '<div class="alert alert-info"><span class="spinner" aria-hidden="true"></span> Analizando la oferta con IA…</div>';
    if (offerState.aiText && !offerState.aiBusy) {
      const s = st.state.settings;
      h += '<section class="card ai-card"><div class="card-head"><h3>Análisis con IA</h3><span class="badge badge-ai">' + esc((PC.ai.PROVIDERS[s.provider] || {}).short || s.provider) + ' · ' + esc(s.model) + '</span></div><div class="md">' + PC.markdown.render(offerState.aiText) + '</div>' + copyBtn(offerState.aiText, 'Copiar análisis', 'btn btn-ghost btn-sm') + '</section>';
    }
    return h;
  }

  function renderOfertasTab() {
    const host = $('#offersContent');
    const cv = st.state.cv;
    let h = '';
    if (offerState.error) h += '<div class="alert alert-error" role="alert"><strong>No se pudo procesar.</strong> ' + esc(offerState.error) + '</div>';
    if (!cv) {
      h += '<div class="alert alert-info">Aún no tienes CV cargado. Puedes analizar la oferta igualmente, pero para calcular el <strong>encaje real</strong> necesitas subir tu CV. <a href="#app/cv">Subir mi CV</a></div>';
    }
    h += '<section class="card offer-input-card">' +
      '<div class="offer-input-grid">' +
      '<div><div class="upload-drop upload-drop-sm" id="offerDrop" tabindex="0" role="button" aria-label="Subir imagen de una oferta">' +
      '<div class="upload-icon" aria-hidden="true">' + iconSvg('camera') + '</div>' +
      '<h3>Sube una foto o captura de la oferta</h3>' +
      '<p>JPG, PNG, WEBP · máximo 12 MB. Se lee con OCR <strong>en tu navegador</strong>.</p>' +
      '<span class="btn btn-primary btn-sm">Elegir imagen</span>' +
      '<p class="upload-alt">o arrástrala aquí</p></div>' +
      (offerState.imageUrl ? '<div class="offer-preview"><img src="' + offerState.imageUrl + '" alt="Vista previa de la oferta subida"><span class="small muted">' + esc(offerState.fileName || 'imagen') + '</span></div>' : '') +
      '</div>' +
      '<div class="offer-paste"><label for="offerTextInput"><strong>…o pega aquí el texto de la oferta</strong></label>' +
      '<textarea id="offerTextInput" class="textarea" rows="7" placeholder="Pega el texto de la oferta, el mensaje de un reclutador o una descripción del puesto…" aria-label="Texto de la oferta">' + esc(offerState.textDraft || '') + '</textarea>' +
      '<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-action="offer-analyze-text">Analizar texto</button>' +
      '<button type="button" class="btn btn-soft btn-sm" data-action="offer-sample">Probar con una oferta de ejemplo</button></div></div>' +
      '</div></section>';

    if (offerState.busy) {
      const p = offerState.progress || { text: 'Procesando…', percent: null };
      h += '<section class="card processing"><span class="spinner" aria-hidden="true"></span><div><h2>Leyendo la oferta</h2><p id="offerProgress">' + esc(p.text || 'Procesando…') + (p.percent != null ? ' ' + p.percent + '%' : '') + '</p>' + (p.percent != null ? barHtml(p.percent, 'Progreso') : '') + '</div></section>';
    }

    if (offerState.ocrText) {
      h += '<details class="card text-extra" ' + (offerState.result ? '' : 'open') + '><summary>Texto leído de la oferta (editable)</summary>' +
        '<p class="small muted">El OCR no es perfecto. Corrige lo que haga falta (puesto, tecnologías, condiciones) y vuelve a analizar.</p>' +
        '<textarea id="offerOcrText" class="textarea mono" rows="10" aria-label="Texto leído de la oferta">' + esc(offerState.ocrText) + '</textarea>' +
        '<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-action="offer-reanalyze">Volver a analizar</button></div></details>';
    }

    if (offerState.result) h += '<div id="offerResult">' + offerResultHtml(offerState.result) + '</div>';

    if (!offerState.result && !offerState.busy) {
      h += '<section class="card prose-card"><h3>Qué puedes subir aquí</h3><div class="mini-grid">' +
        '<div><h4>Ofertas de empleo</h4><p>De un portal, LinkedIn, un correo o una captura del móvil. Te digo si encaja con tu CV.</p></div>' +
        '<div><h4>Mensajes de reclutadores</h4><p>Un chat de LinkedIn o un email. Te ayudo a responder.</p></div>' +
        '<div><h4>Descripciones de puesto</h4><p>Qué destacar, qué preguntar y qué te falta.</p></div>' +
        '<div><h4>Y si el OCR falla</h4><p>Pega el texto a mano en el cuadro de arriba. El análisis funciona igual.</p></div>' +
        '</div></section>';
    }
    host.innerHTML = h;
  }

  function renderOfferResultOnly() {
    // Re-render completo de la pestaña es sencillo y mantiene los textos editables sincronizados
    renderOfertasTab();
  }

  async function handleOfferImage(file) {
    if (!file || offerState.busy) return;
    offerState.error = null;
    if (!PC.files.isImage(file)) { offerState.error = 'Para ofertas en imagen usa JPG, PNG, WEBP, BMP o GIF. Para PDF, DOCX o TXT pega el texto en el cuadro.'; renderOfertasTab(); return; }
    if (file.size > 12 * 1024 * 1024) { offerState.error = 'La imagen es demasiado grande (máximo 12 MB).'; renderOfertasTab(); return; }
    if (offerState.imageUrl) { try { URL.revokeObjectURL(offerState.imageUrl); } catch (e) { /* nada */ } }
    offerState.imageUrl = URL.createObjectURL(file);
    offerState.fileName = file.name;
    offerState.busy = true; offerState.progress = { text: 'Preparando la imagen…', percent: null };
    offerState.result = null; offerState.aiText = null; offerState.aiError = null;
    renderOfertasTab();
    try {
      const res = await PC.files.extract(file, function (p) {
        offerState.progress = p;
        const el = $('#offerProgress');
        if (el) el.textContent = (p.text || 'Procesando…') + (p.percent != null ? ' ' + p.percent + '%' : '');
      });
      if (res.text.replace(/\s/g, '').length < 20) {
        const e = new Error('short'); e.userMessage = 'No se ha podido leer texto suficiente de la imagen. Prueba con una captura más nítida y recta, o pega el texto a mano.'; throw e;
      }
      offerState.busy = false; offerState.ocrText = res.text; offerState.source = 'image'; offerState.textDraft = '';
      offerState.result = PC.offer.analyze(res.text, cvCtx());
      renderOfertasTab(); updateModePill();
      const el = $('#offerResult'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
      offerState.busy = false;
      offerState.error = (e && e.userMessage) || 'No se pudo leer la imagen.';
      renderOfertasTab();
    }
  }

  function runOfferTextAnalysis() {
    const ta = $('#offerOcrText') || $('#offerTextInput');
    const text = ta ? ta.value.trim() : (offerState.ocrText || '').trim();
    offerState.error = null;
    if (text.length < 30) { offerState.error = 'El texto de la oferta es demasiado corto. Pega la oferta completa o al menos el puesto y los requisitos.'; renderOfertasTab(); return; }
    offerState.ocrText = text; offerState.source = 'text'; offerState.result = PC.offer.analyze(text, cvCtx());
    offerState.aiText = null; offerState.aiError = null;
    renderOfertasTab(); updateModePill();
    const el = $('#offerResult'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function loadSampleOffer() {
    offerState.textDraft = '';
    offerState.error = null; offerState.busy = false; offerState.ocrText = '';
    offerState.source = 'text'; offerState.fileName = 'oferta-ejemplo.txt';
    if (offerState.imageUrl) { try { URL.revokeObjectURL(offerState.imageUrl); } catch (e) { /* nada */ } offerState.imageUrl = null; }
    offerState.result = PC.offer.analyze(D.SAMPLE_OFFER, cvCtx());
    offerState.aiText = null; offerState.aiError = null;
    renderOfertasTab();
    const el = $('#offerResult'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('Oferta de ejemplo analizada.');
  }

  async function runOfferAi() {
    if (offerState.aiBusy || !offerState.result) return;
    const settings = st.state.settings;
    if (!PC.ai.isActive(settings)) { toast('Activa primero la IA en Ajustes.', 'error'); return; }
    offerState.aiBusy = true; offerState.aiError = null; renderOfertasTab();
    try {
      const text = await PC.ai.analyzeOffer({ settings: settings, offer: offerState.result, cv: st.state.cv });
      offerState.aiBusy = false; offerState.aiText = text; renderOfertasTab();
    } catch (e) {
      offerState.aiBusy = false;
      offerState.aiError = (e && e.userMessage) || PC.ai.friendlyError(e);
      renderOfertasTab();
    }
  }

  async function offerToChat() {
    if (!offerState.result) return;
    goApp('chat');
    setTimeout(async function () {
      const chat = ensureChat();
      const o = offerState.result;
      st.updateChatContext(chat.id, { offer: o });
      const label = 'Quiero comentar esta oferta: ' + (o.title || 'oferta') + (o.company ? ' (' + o.company + ')' : '');
      st.addMessage(chat.id, { role: 'user', content: label });
      renderChatTab();
      await respondInChat(label + '. ¿Qué me recomiendas?');
    }, 30);
  }

  /* ------------------------------------------------------------------ *
   * ITINERARIO                                                          *
   * ------------------------------------------------------------------ */
  function itinerarySummaryHtml() {
    const p = st.checklistProgress();
    let msg;
    if (p.done === 0) msg = 'Empieza por la primera etapa. Marca solo lo que ya tengas hecho: ver tu progreso avanza también motiva.';
    else if (p.percent < 35) msg = 'Buen arranque. Las etapas de CV y portfolio son las que más peso tienen cuando no hay experiencia.';
    else if (p.percent < 70) msg = 'Vas muy bien. Ahora importa la constancia: aplicar con método y preparar entrevistas.';
    else if (p.percent < 100) msg = 'Ya casi estás. Repasa lo que falta y no dejes de aplicar mientras tanto.';
    else msg = 'Itinerario completo. Sigue aplicando y pidiendo feedback: el primer «sí» suele llegar después de varios «no».';
    return '<div class="iti-progress card">' +
      '<div class="iti-progress-top"><div><h2>Tu itinerario para el primer empleo</h2><p class="muted">' + esc(msg) + '</p></div>' +
      '<div class="iti-num"><strong>' + p.done + '</strong><span>de ' + p.total + ' pasos</span></div></div>' +
      barHtml(p.percent, 'Progreso del itinerario') +
      '<p class="small muted">Se guarda automáticamente en este navegador. ' + p.percent + '% completado.</p></div>';
  }

  function renderItinerary() {
    const host = $('#itineraryContent');
    const p = st.checklistProgress();
    let h = itinerarySummaryHtml();
    D.ITINERARY.forEach(function (stage, i) {
      const s = p.byStage[stage.id];
      const complete = s.done === s.total;
      h += '<section class="card iti-stage' + (complete ? ' iti-done' : '') + '" data-stage="' + esc(stage.id) + '">' +
        '<div class="iti-stage-head"><span class="iti-step">' + (complete ? '✓' : (i + 1)) + '</span>' +
        '<div><h3>' + esc(stage.title) + '</h3><p class="muted small">' + esc(stage.subtitle) + '</p></div>' +
        '<span class="iti-count" data-stage-count="' + esc(stage.id) + '">' + s.done + '/' + s.total + '</span></div>' +
        '<ul class="iti-list">' + stage.items.map(function (item) {
          const on = !!st.state.checklist[item.id];
          return '<li><label class="iti-item' + (on ? ' done' : '') + '"><input type="checkbox" data-task="' + esc(item.id) + '"' + (on ? ' checked' : '') + '><span class="iti-box" aria-hidden="true"></span><span class="iti-text">' + esc(item.text) + '</span></label></li>';
        }).join('') + '</ul></section>';
    });
    h += '<div class="btn-row"><button type="button" class="btn btn-ghost btn-danger-text" data-action="itinerary-reset">Reiniciar itinerario</button></div>';
    host.innerHTML = h;
  }

  function updateItineraryAfterToggle(taskId) {
    const p = st.checklistProgress();
    const stageOf = function (id) { return D.ITINERARY.find(function (s) { return s.items.some(function (it) { return it.id === id; }); }); };
    const stage = stageOf(taskId);
    if (stage) {
      const s = p.byStage[stage.id];
      const card = $('.iti-stage[data-stage="' + stage.id + '"]');
      if (card) {
        card.classList.toggle('iti-done', s.done === s.total);
        const step = $('.iti-step', card);
        if (step) step.textContent = s.done === s.total ? '✓' : String(D.ITINERARY.indexOf(stage) + 1);
        const cnt = $('[data-stage-count="' + stage.id + '"]', card);
        if (cnt) cnt.textContent = s.done + '/' + s.total;
      }
    }
    const progressHost = $('#itineraryContent .iti-progress');
    if (progressHost) {
      const tmp = document.createElement('div');
      tmp.innerHTML = itinerarySummaryHtml();
      progressHost.replaceWith(tmp.firstElementChild);
    }
  }

  /* ------------------------------------------------------------------ *
   * AJUSTES                                                             *
   * ------------------------------------------------------------------ */
  function renderSettings() {
    const host = $('#settingsContent');
    const s = st.state.settings;
    const active = PC.ai.isActive(s);
    const prov = PC.ai.PROVIDERS[s.provider] || PC.ai.PROVIDERS.openai;
    const stats = st.stats();

    let h = '';
    h += '<section class="card"><h2>Motor de respuestas</h2>' +
      '<p class="muted">PrimerCurro funciona siempre en <strong>modo demo</strong>, sin clave y sin coste: el diagnóstico del CV, el análisis de ofertas y el chat usan el motor local de este navegador. Si quieres respuestas abiertas generadas por un modelo, conecta tu propia clave de IA.</p>' +
      '<div class="mode-choice" role="radiogroup" aria-label="Motor de respuestas">' +
      '<label class="mode-option' + (!s.aiEnabled ? ' selected' : '') + '"><input type="radio" name="aiMode" value="demo"' + (!s.aiEnabled ? ' checked' : '') + '><span><strong>Modo demo</strong><small>Gratis, sin clave. Respuestas con guiones expertos adaptadas a tu CV y a tus ofertas.</small></span></label>' +
      '<label class="mode-option' + (s.aiEnabled ? ' selected' : '') + '"><input type="radio" name="aiMode" value="ai"' + (s.aiEnabled ? ' checked' : '') + '><span><strong>Usar mi clave de IA</strong><small>Respuestas generadas por un modelo. Necesitas clave y modelo. Puede tener coste según tu proveedor.</small></span></label>' +
      '</div>';

    if (s.aiEnabled) {
      h += '<div class="ai-form">' +
        '<div class="field"><label for="setProvider">Proveedor</label><select id="setProvider">' +
        Object.keys(PC.ai.PROVIDERS).map(function (k) { return '<option value="' + k + '"' + (s.provider === k ? ' selected' : '') + '>' + esc(PC.ai.PROVIDERS[k].name) + '</option>'; }).join('') +
        '</select><p class="field-help">' + esc(prov.help) + '</p></div>' +
        '<div class="field"><label for="setApiKey">Clave de API</label>' +
        '<div class="key-row"><input id="setApiKey" type="password" autocomplete="off" spellcheck="false" placeholder="' + esc(prov.keyHint) + '" value="' + esc(s.apiKey || '') + '">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="toggle-key">Mostrar</button></div>' +
        '<p class="field-help">Se guarda solo en el almacenamiento de este navegador. No se envía a PrimerCurro (no hay servidor) ni a terceros: solo a la API del proveedor que elijas. No uses equipos compartidos.</p></div>' +
        (s.provider === 'openai' ? '<div class="field"><label for="setBaseUrl">URL base (compatible con OpenAI)</label><input id="setBaseUrl" type="url" spellcheck="false" placeholder="https://api.openai.com/v1" value="' + esc(s.baseUrl || PC.ai.defaultBaseUrl('openai')) + '"><p class="field-help">Cámbiala si usas OpenRouter, Groq, Together, un servidor local (Ollama) u otro proveedor compatible.</p></div>' : '') +
        '<div class="field"><label for="setModel">Modelo</label><input id="setModel" type="text" spellcheck="false" placeholder="' + esc(PC.ai.defaultModel(s.provider)) + '" value="' + esc(s.model || '') + '"><p class="field-help">Escribe el identificador exacto del modelo. Por ejemplo: <code>' + esc(PC.ai.defaultModel(s.provider)) + '</code>. Si tu proveedor cambia los nombres, consulta su documentación.</p></div>' +
        '<div class="btn-row"><button type="button" class="btn btn-primary" data-action="save-settings">Guardar ajustes</button>' +
        '<button type="button" class="btn btn-soft" data-action="test-ai"' + (ui.settingsBusy ? ' disabled' : '') + '>' + (ui.settingsBusy ? 'Probando…' : 'Probar conexión') + '</button>' +
        '<button type="button" class="btn btn-ghost" data-action="demo-mode">Volver a modo demo</button></div>' +
        '<p class="small muted">Algunos proveedores no permiten llamadas directas desde el navegador (CORS). Si la conexión falla, revisa su documentación o usa un proveedor compatible que sí lo permita.</p>' +
        '</div>';
    } else {
      h += '<div class="btn-row"><button type="button" class="btn btn-soft" data-action="enable-ai">Configurar IA</button></div>';
    }
    h += '<div id="settingsMsg" class="settings-msg" role="status" aria-live="polite">' + (ui.settingsMsg ? '<div class="alert alert-' + (ui.settingsMsg.type === 'error' ? 'error' : 'success') + '">' + esc(ui.settingsMsg.text) + '</div>' : '') + '</div>' +
      '<p class="small muted">Estado actual: ' + (active ? '<strong>IA activada</strong> con ' + esc(prov.short) + ' · ' + esc(s.model) : '<strong>Modo demo</strong> (sin IA generativa)') + '.</p></section>';

    h += '<section class="card"><h2>Tus datos y privacidad</h2>' +
      '<p class="muted">Todo lo que haces en PrimerCurro se guarda <strong>en este navegador</strong> (localStorage): tu CV, las conversaciones, el progreso del itinerario y, si la activas, tu clave de IA. No hay servidor de PrimerCurro que reciba tus datos.</p>' +
      '<ul class="data-list"><li><span>CV guardado</span><strong>' + (stats.hasCv ? esc(st.state.cv.fileName) : 'ninguno') + '</strong></li>' +
      '<li><span>Conversaciones</span><strong>' + stats.chats + ' (' + stats.messages + ' mensajes)</strong></li>' +
      '<li><span>Itinerario</span><strong>' + stats.checklist + ' pasos hechos</strong></li>' +
      '<li><span>Almacenamiento local</span><strong>' + (stats.storageOk ? 'disponible' : 'no disponible o lleno') + '</strong></li></ul>' +
      (!stats.storageOk ? '<p class="small muted">Tu navegador no permite guardar datos ahora mismo (modo privado, cuota llena o file:// restringido). La app funciona, pero el historial y el progreso no se conservarán al cerrar.</p>' : '') +
      '<div class="btn-row"><button type="button" class="btn btn-ghost" data-action="clear-chats">Borrar conversaciones</button>' +
      '<button type="button" class="btn btn-danger" data-action="clear-all">Borrar todos mis datos</button></div></section>';

    h += '<section class="card"><h2>Acerca de PrimerCurro</h2>' +
      '<p class="muted">PrimerCurro es un asistente para conseguir tu <strong>primer empleo en el sector IT</strong>, pensado para quien nunca ha trabajado o tiene muy poca experiencia. Te orienta sobre perfiles, revisa tu CV, analiza ofertas (también por foto), redacta mensajes y te acompaña con un itinerario por etapas.</p>' +
      '<p class="small muted"><strong>Aviso:</strong> da orientación general y no sustituye el asesoramiento de un profesional ni la información oficial. No inventa datos del usuario, ni cifras de sueldo, ni plazos legales. Comprueba siempre el convenio colectivo, el contrato y las fuentes oficiales.</p>' +
      '<p class="small muted">Librerías: PDF.js (Apache-2.0), Mammoth.js (BSD-2-Clause), Tesseract.js (Apache-2.0) y modelo de español de tessdata_fast (Apache-2.0). Fuentes: Fraunces y Manrope (SIL OFL 1.1).</p>' +
      '<p class="small"><a href="https://github.com/deadbytex/primer-curro" target="_blank" rel="noopener noreferrer">Código en GitHub</a> · Versión 1.0</p></section>';

    host.innerHTML = h;
  }

  function setSettingsMsg(text, type) {
    ui.settingsMsg = { text: text, type: type };
    const el = $('#settingsMsg');
    if (el) el.innerHTML = '<div class="alert alert-' + (type === 'error' ? 'error' : 'success') + '">' + esc(text) + '</div>';
  }

  function readSettingsForm() {
    const patch = {};
    const key = $('#setApiKey'); const model = $('#setModel'); const base = $('#setBaseUrl');
    if (key) patch.apiKey = key.value.trim();
    if (model) patch.model = model.value.trim();
    if (base) patch.baseUrl = base.value.trim();
    return patch;
  }

  async function testAiConnection() {
    if (ui.settingsBusy) return;
    const s = st.state.settings;
    if (!s.apiKey || !s.model) { setSettingsMsg('Escribe la clave y el modelo antes de probar la conexión.', 'error'); return; }
    ui.settingsBusy = true; renderSettings();
    try {
      const reply = await PC.ai.test(s);
      ui.settingsBusy = false; renderSettings();
      setSettingsMsg('Conexión correcta. El modelo respondió: «' + U.truncate(reply.replace(/\s+/g, ' '), 60) + '».', 'ok');
    } catch (e) {
      ui.settingsBusy = false; renderSettings();
      setSettingsMsg((e && e.userMessage) || PC.ai.friendlyError(e), 'error');
    }
  }

  /* ------------------------------------------------------------------ *
   * Eventos                                                             *
   * ------------------------------------------------------------------ */
  function bindEvents() {
    window.addEventListener('hashchange', function () { applyRoute(); });
    window.addEventListener('online', function () { updateModePill(); toast('Conexión recuperada.'); });
    window.addEventListener('offline', function () { updateModePill(); toast('Sin conexión: sigues en modo demo.', 'error'); });

    // Delegación global de clics
    document.addEventListener('click', function (ev) {
      const el = ev.target.closest ? ev.target.closest('[data-copy],[data-action],[data-open-chat],[data-del-chat],[data-suggestion],[data-cv-view],[data-task]') : null;
      // Copiar
      const copyEl = ev.target.closest ? ev.target.closest('[data-copy]') : null;
      if (copyEl) {
        const text = copyRegistry[copyEl.dataset.copy] || '';
        copyText(text).then(function (ok) { toast(ok ? 'Copiado al portapapeles.' : 'No se pudo copiar. Selecciona el texto y cópialo a mano.', ok ? '' : 'error'); });
        return;
      }
      if (!el) return;

      if (el.dataset.openChat) { st.setActiveChat(el.dataset.openChat); renderChatTab(); return; }
      if (el.dataset.delChat) {
        ev.stopPropagation();
        const id = el.dataset.delChat;
        confirmDialog({ title: '¿Borrar esta conversación?', text: 'Se eliminará de este navegador y no se puede recuperar.', confirmText: 'Borrar', danger: true, onConfirm: function () { st.deleteChat(id); renderChatTab(); toast('Conversación borrada.'); } });
        return;
      }
      if (el.dataset.suggestion) { sendChatText(el.dataset.suggestion); return; }
      if (el.dataset.cvView) { ui.cvView = el.dataset.cvView; renderCvTab(); return; }

      const action = el.dataset.action;
      if (!action) return;
      handleAction(action, el, ev);
    });

    document.addEventListener('input', function (ev) {
      const t = ev.target;
      if (t.id === 'offerTextInput') offerState.textDraft = t.value;
      if (t.id === 'offerOcrText') offerState.ocrText = t.value;
      // Ajustes: guardado inmediato mientras se escribe
      if (t.id === 'setApiKey' || t.id === 'setModel' || t.id === 'setBaseUrl') {
        const patch = {}; patch[t.id === 'setApiKey' ? 'apiKey' : t.id === 'setModel' ? 'model' : 'baseUrl'] = t.value.trim();
        st.saveSettings(patch); updateModePill();
      }
    });

    document.addEventListener('change', function (ev) {
      const t = ev.target;
      if (t.matches && t.matches('input[name="aiMode"]')) {
        st.saveSettings({ aiEnabled: t.value === 'ai' });
        ui.settingsMsg = null; renderSettings(); updateModePill();
        return;
      }
      if (t.id === 'setProvider') {
        const provider = t.value;
        const prevDefault = PC.ai.defaultModel(st.state.settings.provider);
        const patch = { provider: provider, model: '', baseUrl: PC.ai.defaultBaseUrl(provider) };
        // si el modelo era el de por defecto (o está vacío), ponemos el del nuevo proveedor
        if (!st.state.settings.model || st.state.settings.model === prevDefault) patch.model = PC.ai.defaultModel(provider);
        st.saveSettings(patch); ui.settingsMsg = null; renderSettings(); updateModePill();
        return;
      }
      if (t.matches && t.matches('input[data-task]')) {
        st.toggleTask(t.dataset.task);
        const label = t.closest('.iti-item');
        if (label) label.classList.toggle('done', t.checked);
        updateItineraryAfterToggle(t.dataset.task);
        return;
      }
      if (t.id === 'cvFileInput' && t.files && t.files[0]) { handleCvFile(t.files[0]); t.value = ''; return; }
      if (t.id === 'offerFileInput' && t.files && t.files[0]) { handleOfferImage(t.files[0]); t.value = ''; return; }
      if (t.id === 'chatImageInput' && t.files && t.files[0]) { handleChatImage(t.files[0]); t.value = ''; return; }
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !$('#modal').hidden) closeModal();
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target && ev.target.matches && ev.target.matches('#cvDrop, #offerDrop')) { ev.preventDefault(); openPicker(ev.target.id === 'cvDrop' ? '#cvFileInput' : '#offerFileInput'); }
    });

    // Modal
    $('#modal').addEventListener('click', function (ev) {
      if (ev.target.closest('[data-modal-close]')) { closeModal(); return; }
      const b = ev.target.closest('[data-modal-action]');
      if (b) { const a = modalActions[Number(b.dataset.modalAction)]; if (a && a.onClick) a.onClick(); }
    });

    // Chat: formulario y botones
    $('#chatForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      const input = $('#chatInput');
      const text = input.value.trim();
      if (!text || ui.chatBusy) return;
      input.value = ''; autoGrow(input);
      sendChatText(text);
    });
    $('#chatInput').addEventListener('input', function (ev) { autoGrow(ev.target); });
    $('#chatInput').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        $('#chatForm').requestSubmit();
      }
    });
    $('#btnNewChat').addEventListener('click', function () {
      if (ui.chatBusy) { toast('Espera a que termine la respuesta actual.'); return; }
      st.newChat(); renderChatTab();
      $('#chatInput').focus();
    });
    $('#btnClearChats').addEventListener('click', function () {
      if (!st.state.chats.length) { toast('No hay conversaciones que borrar.'); return; }
      confirmDialog({ title: '¿Borrar todo el historial?', text: 'Se borrarán todas las conversaciones de este navegador. Tu CV y tu itinerario se conservan.', confirmText: 'Borrar historial', danger: true, onConfirm: function () { st.clearChats(); ui.chatBusy = false; renderChatTab(); toast('Historial borrado.'); } });
    });
    $('#btnChatAttach').addEventListener('click', function () { openPicker('#chatImageInput'); });
    $('#btnHistory').addEventListener('click', function () { $('#chatSidebar').classList.add('open'); });
    $('#sidebarBackdrop').addEventListener('click', function () { $('#chatSidebar').classList.remove('open'); });

    // Zonas de subida con clic y arrastrar/soltar
    ['#cvContent', '#tab-cv', '#offersContent', '#tab-ofertas'].forEach(function (sel) {
      const node = $(sel);
      if (!node) return;
      node.addEventListener('dragover', function (ev) {
        if (ev.target.closest && ev.target.closest('#cvDrop, #offerDrop, .upload-drop')) { ev.preventDefault(); ev.dataTransfer.dropEffect = 'copy'; }
      });
      node.addEventListener('drop', function (ev) {
        const drop = ev.target.closest ? ev.target.closest('#cvDrop, #offerDrop') : null;
        if (!drop) return;
        ev.preventDefault();
        const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
        if (!f) return;
        if (drop.id === 'cvDrop') {
          if (currentView === 'app' && parseHash().tab === 'cv') { if (!st.state.cv) handleCvFile(f); else ui.cvError = 'Pulsa «Cambiar CV» para sustituir el actual.' , renderCvTab(); }
        } else handleOfferImage(f);
      });
    });
    $('#cvContent').addEventListener('click', function (ev) {
      if (ev.target.closest('#cvDrop')) openPicker('#cvFileInput');
    });
    $('#offersContent').addEventListener('click', function (ev) {
      if (ev.target.closest('#offerDrop')) openPicker('#offerFileInput');
    });
  }

  function openPicker(sel) {
    const el = $(sel);
    if (el) el.click();
  }
  function autoGrow(ta) {
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(160, Math.max(44, ta.scrollHeight)) + 'px';
  }

  function handleAction(action, el, ev) {
    switch (action) {
      // ---- CV
      case 'cv-sample': loadSampleCv(); break;
      case 'cv-change': openPicker('#cvFileInput'); break;
      case 'cv-remove':
        confirmDialog({ title: '¿Quitar el CV?', text: 'Se borrarán el diagnóstico y el texto de tu CV de este navegador.', confirmText: 'Quitar CV', danger: true, onConfirm: function () { st.clearCv(); ui.cvError = null; ui.cvAiError = null; renderCvTab(); updateModePill(); toast('CV eliminado.'); } });
        break;
      case 'cv-ai': runCvAi(); break;
      case 'cv-ask': askAssistant('¿Cómo puedo mejorar mi CV?'); break;
      case 'cv-ask-projects': askAssistant('¿Qué proyectos hago para mi perfil?'); break;
      case 'cv-reanalyze':
        if ($('#cvTextArea') && st.state.cv) { const text = $('#cvTextArea').value; st.setCv(Object.assign({}, st.state.cv, { text: text })); analyzeCvText(text); toast('CV actualizado y analizado.'); }
        break;
      case 'cv-view-report': ui.cvView = 'report'; renderCvTab(); break;
      // ---- Ofertas
      case 'offer-analyze-text': runOfferTextAnalysis(); break;
      case 'offer-reanalyze': runOfferTextAnalysis(); break;
      case 'offer-sample': loadSampleOffer(); break;
      case 'offer-ai': runOfferAi(); break;
      case 'offer-to-chat': offerToChat(); break;
      // ---- Itinerario
      case 'itinerary-reset':
        confirmDialog({ title: '¿Reiniciar el itinerario?', text: 'Se desmarcarán todos los pasos. Puedes volver a marcarlos cuando quieras.', confirmText: 'Reiniciar', danger: true, onConfirm: function () { st.resetChecklist(); renderItinerary(); toast('Itinerario reiniciado.'); } });
        break;
      // ---- Ajustes
      case 'enable-ai': st.saveSettings({ aiEnabled: true, model: st.state.settings.model || PC.ai.defaultModel(st.state.settings.provider), baseUrl: st.state.settings.baseUrl || PC.ai.defaultBaseUrl(st.state.settings.provider) }); ui.settingsMsg = null; renderSettings(); updateModePill(); break;
      case 'demo-mode': st.saveSettings({ aiEnabled: false }); ui.settingsMsg = { text: 'Has vuelto al modo demo. Tu clave sigue guardada por si quieres reactivarla.', type: 'ok' }; renderSettings(); updateModePill(); break;
      case 'save-settings': {
        const patch = readSettingsForm(); st.saveSettings(patch);
        const s = st.state.settings;
        if (s.aiEnabled) {
          if (!s.apiKey) { setSettingsMsg('Falta la clave de API. Sin clave no se puede usar la IA; mientras tanto respondo en modo demo.', 'error'); updateModePill(); break; }
          if (!s.model) { setSettingsMsg('Falta el nombre del modelo (por ejemplo, ' + PC.ai.defaultModel(s.provider) + ').', 'error'); updateModePill(); break; }
          setSettingsMsg('Ajustes guardados. La IA está activa: escribe en el chat para probarla.', 'ok');
        } else setSettingsMsg('Ajustes guardados. Estás en modo demo.', 'ok');
        updateModePill();
        break;
      }
      case 'test-ai': { const patch = readSettingsForm(); st.saveSettings(patch); testAiConnection(); break; }
      case 'toggle-key': {
        const input = $('#setApiKey');
        if (input) { const show = input.type === 'password'; input.type = show ? 'text' : 'password'; el.textContent = show ? 'Ocultar' : 'Mostrar'; }
        break;
      }
      case 'clear-chats':
        confirmDialog({ title: '¿Borrar todas las conversaciones?', text: 'Se borrará el historial del chat de este navegador. Tu CV y tu itinerario se conservan.', confirmText: 'Borrar conversaciones', danger: true, onConfirm: function () { st.clearChats(); renderSettings(); toast('Conversaciones borradas.'); } });
        break;
      case 'clear-all':
        confirmDialog({ title: '¿Borrar todos tus datos?', text: 'Se borrarán el CV, las conversaciones, el itinerario y la clave de IA guardada en este navegador. No se puede deshacer.', confirmText: 'Borrar todo', danger: true, onConfirm: function () {
          st.resetAll(false);
          ui.cvBusy = false; ui.cvError = null; ui.cvAiBusy = false; ui.cvAiError = null; ui.cvView = 'report'; ui.chatBusy = false; ui.settingsMsg = null;
          offerState.busy = false; offerState.error = null; offerState.ocrText = ''; offerState.result = null; offerState.source = null; offerState.fileName = null; offerState.textDraft = ''; offerState.aiBusy = false; offerState.aiError = null; offerState.aiText = null;
          if (offerState.imageUrl) { try { URL.revokeObjectURL(offerState.imageUrl); } catch (e) { /* nada */ } offerState.imageUrl = null; }
          renderSettings(); updateModePill(); toast('Todos los datos se han borrado de este navegador.');
        } });
        break;
      default: break;
    }
  }

  /* ------------------------------------------------------------------ *
   * Iconos y logo                                                       *
   * ------------------------------------------------------------------ */
  function logoSvg(size) {
    const s = size || 28;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect width="32" height="32" rx="9" fill="currentColor"/><path d="M9 22V10h6.2c3 0 5 1.8 5 4.6 0 2.8-2 4.6-5 4.6H12.6V22H9zm3.6-6h2.3c1.2 0 2-.7 2-1.4 0-.8-.8-1.5-2-1.5h-2.3V16z" fill="#fff"/><circle cx="24.5" cy="9.5" r="2.5" fill="#F4A340"/></svg>';
  }
  function iconSvg(name) {
    if (name === 'upload') return '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>';
    if (name === 'camera') return '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/></svg>';
    return '';
  }

  /* ------------------------------------------------------------------ *
   * Inicio                                                              *
   * ------------------------------------------------------------------ */
  function init() {
    // Año del pie
    $$('.js-year').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
    const hash = parseHash();
    if (hash.view === 'app') st.setTab(hash.tab);
    bindEvents();
    updateModePill();
    applyRoute(false);
    if (hash.view === 'app' && hash.tab === 'chat') { /* deja que applyRoute renderice */ }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
