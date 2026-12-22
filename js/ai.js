/* PrimerCurro · conexión opcional con una API de IA (la clave se guarda solo en el navegador) */
(function () {
  'use strict';
  window.PC = window.PC || {};

  const PROVIDERS = {
    openai: {
      name: 'OpenAI o compatible',
      short: 'OpenAI',
      defaultModel: 'gpt-4o-mini',
      defaultBaseUrl: 'https://api.openai.com/v1',
      keyHint: 'sk-…',
      help: 'Sirve para OpenAI y para otros proveedores compatibles (OpenRouter, Groq, Together, Ollama…). Cambia la URL base si usas otro proveedor.'
    },
    gemini: {
      name: 'Google Gemini',
      short: 'Gemini',
      defaultModel: 'gemini-2.0-flash',
      defaultBaseUrl: '',
      keyHint: 'AIza…',
      help: 'Consigue una clave en Google AI Studio. El modelo debe existir en tu cuenta.'
    },
    anthropic: {
      name: 'Anthropic Claude',
      short: 'Claude',
      defaultModel: 'claude-3-5-haiku-latest',
      defaultBaseUrl: '',
      keyHint: 'sk-ant-…',
      help: 'Usa el identificador de modelo que indique tu consola de Anthropic. Las llamadas se hacen desde el navegador con la cabecera de acceso directo.'
    }
  };

  function defaultModel(provider) {
    return (PROVIDERS[provider] || PROVIDERS.openai).defaultModel;
  }

  function defaultBaseUrl(provider) {
    return (PROVIDERS[provider] || PROVIDERS.openai).defaultBaseUrl;
  }

  function isActive(settings) {
    return !!(settings && settings.aiEnabled && settings.apiKey && String(settings.apiKey).trim() && settings.model && String(settings.model).trim());
  }

  function cvBlock(ctx) {
    if (!ctx || !ctx.cv || !ctx.cv.text) return 'El usuario todavía no ha subido su CV.';
    const a = ctx.cv.analysis;
    let out = 'Archivo: ' + (ctx.cv.fileName || 'CV') + '\n';
    if (a && PC.cv) out += 'Diagnóstico local:\n' + PC.cv.summaryText(a, ctx.cv.fileName) + '\n';
    out += 'Texto del CV (extracto):\n"""\n' + String(ctx.cv.text).slice(0, 6000) + '\n"""';
    return out;
  }

  function offerBlock(offer) {
    if (!offer) return 'No hay ninguna oferta analizada en esta conversación.';
    const m = offer.match || {};
    const lines = [];
    lines.push('Oferta: ' + (offer.title || 'sin título') + (offer.company ? ' · ' + offer.company : ''));
    lines.push('Modalidad: ' + offer.modality + ' | Contrato: ' + offer.contract + ' | Experiencia: ' + offer.experience);
    lines.push('Requisitos detectados: ' + ((m.required && m.required.length) ? m.required.join(', ') : 'no identificados'));
    lines.push('Deseables: ' + ((m.nice && m.nice.length) ? m.nice.join(', ') : 'no identificados'));
    if (m.hasCv) lines.push('Encaje local: ' + m.score + '/100 (' + m.verdict + '). Coincide: ' + (m.matched.join(', ') || 'nada') + '. Falta: ' + (m.missing.join(', ') || 'nada'));
    lines.push('Texto de la oferta (extracto):\n"""\n' + String(offer.rawExcerpt || '').slice(0, 3000) + '\n"""');
    return lines.join('\n');
  }

  const RULES = [
    'Responde siempre en español de España, con un tono cercano, claro y directo. Usa markdown con títulos cortos, listas y negritas para que se lea fácil.',
    'No inventes datos del usuario, experiencia, empresas, cifras ni logros. Si falta un dato, pregúntalo o usa marcadores como [tu nombre] entre corchetes y avisa de que hay que rellenarlos con datos reales.',
    'No inventes plazos legales ni cifras concretas de sueldo. Cuando hable de sueldos, plazos, contratos o convenios, explica el método y recomienda consultar el convenio colectivo, el SMI vigente y fuentes oficiales actualizadas.',
    'No inventes detalles de una oferta ni de una empresa que no estén en el texto aportado.',
    'Da consejos concretos y accionables, no frases motivacionales vacías. Prioriza lo que el usuario puede hacer esta semana.',
    'Si el usuario no tiene experiencia, apóyate en proyectos personales, prácticas, estudios, trabajo de clase y habilidades transferibles. Sé honesto: no le animas a mentir.',
    'Si hay una oferta en el contexto, básate en su texto y en el CV para decir si encaja, qué destacar, qué preguntar y redacta mensajes personalizados.',
    'Si el usuario pide algo dañino, ilegal o deshonesto (inventar experiencia, falsificar títulos, engañar a una empresa), niégate con claridad y ofrece la alternativa honesta.',
    'Si la pregunta es ambigua, haz como máximo una pregunta de aclaración y, mientras tanto, ofrece una respuesta útil.',
    'Extensión: normalmente entre 150 y 450 palabras. Si pides una carta o un documento, da el texto completo.'
  ].join('\n- ');

  function buildSystemPrompt(ctx) {
    return 'Eres PrimerCurro, un asistente experto en empleo junior en el sector IT (desarrollo, QA, soporte, datos, DevOps, ciberseguridad, ERP…). Tu misión es ayudar a personas que nunca han trabajado o tienen muy poca experiencia a conseguir su primer empleo: orientarles sobre perfiles, mejorar su CV, proponer proyectos, preparar entrevistas, analizar ofertas y redactar mensajes o cartas.\n\n' +
      'Reglas:\n- ' + RULES + '\n\n' +
      '--- CONTEXTO DEL USUARIO ---\n' +
      '### CV\n' + cvBlock(ctx) + '\n\n' +
      '### Última oferta analizada\n' + offerBlock(ctx.offer) + '\n--- FIN DEL CONTEXTO ---';
  }

  function cleanTurns(messages) {
    const turns = [];
    (messages || []).forEach(function (m) {
      if (!m || (m.role !== 'user' && m.role !== 'assistant')) return;
      const content = String(m.content || '').trim();
      if (!content) return;
      const role = m.role;
      // Gemini y Anthropic exigen empezar por el usuario y alternar roles
      if (!turns.length && role !== 'user') return;
      if (turns.length && turns[turns.length - 1].role === role) {
        turns[turns.length - 1].content += '\n\n' + content;
      } else {
        turns.push({ role: role, content: content });
      }
    });
    return turns;
  }

  function friendlyError(err, provider, model) {
    if (err && err.name === 'AbortError') return 'La petición tardó demasiado y se canceló. Inténtalo de nuevo.';
    if (err && err.userMessage) return err.userMessage;
    return 'No se pudo conectar con el proveedor de IA. Revisa tu conexión, la URL base, el nombre del modelo y si el proveedor permite llamadas desde el navegador (CORS).';
  }

  async function requestJSON(url, options, provider, model) {
    let res;
    try {
      res = await fetch(url, options);
    } catch (e) {
      if (e && e.name === 'AbortError') throw e;
      const err = new Error('network'); err.userMessage = friendlyError(e, provider, model); throw err;
    }
    let data = null;
    const raw = await res.text();
    try { data = raw ? JSON.parse(raw) : null; } catch (e) { data = null; }
    if (!res.ok) {
      const detail = data && data.error && (data.error.message || data.error.status) ? String(data.error.message || data.error.status) : (raw || '').slice(0, 200);
      let msg;
      if (res.status === 401 || res.status === 403) msg = 'La clave de API no es válida o no tiene permisos para este modelo (error ' + res.status + ').';
      else if (res.status === 404) msg = 'No se encontró el modelo «' + model + '» o la dirección del proveedor (error 404). Revisa el nombre del modelo y la URL base.';
      else if (res.status === 429) msg = 'El proveedor indica que se alcanzó el límite de peticiones o de crédito (error 429). Espera un poco o revisa tu plan.';
      else if (res.status >= 500) msg = 'El proveedor de IA tuvo un problema temporal (error ' + res.status + '). Prueba otra vez en unos minutos.';
      else msg = 'El proveedor rechazó la petición (error ' + res.status + ')' + (detail ? ': ' + detail.slice(0, 220) : '.');
      const err = new Error('http'); err.userMessage = msg; throw err;
    }
    if (!data) {
      const err = new Error('badjson'); err.userMessage = 'El proveedor devolvió una respuesta que no se pudo leer. Revisa la URL base y el modelo.'; throw err;
    }
    return data;
  }

  /* Llamada de bajo nivel: system + messages -> texto */
  async function call(opts, messages, maxTokens) {
    const settings = opts.settings || {};
    const provider = settings.provider || 'openai';
    const key = String(settings.apiKey || '').trim();
    const model = String(settings.model || defaultModel(provider)).trim();
    const system = opts.system || '';
    const turns = cleanTurns(messages);
    if (!turns.length) turns.push({ role: 'user', content: 'Hola' });
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, 75000);

    try {
      if (provider === 'gemini') {
        const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key);
        const body = {
          systemInstruction: { parts: [{ text: system }] },
          contents: turns.map(function (t) { return { role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.content }] }; }),
          generationConfig: { temperature: 0.6, maxOutputTokens: maxTokens || 1600 }
        };
        const data = await requestJSON(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: controller.signal }, provider, model);
        if (data.promptFeedback && data.promptFeedback.blockReason) {
          const err = new Error('blocked'); err.userMessage = 'El modelo bloqueó la respuesta (' + data.promptFeedback.blockReason + '). Prueba a reformular el mensaje.'; throw err;
        }
        const cand = data.candidates && data.candidates[0];
        const text = cand && cand.content && cand.content.parts ? cand.content.parts.map(function (p) { return p.text || ''; }).join('') : '';
        if (!text.trim()) {
          const err = new Error('empty'); err.userMessage = 'El modelo no devolvió texto' + (cand && cand.finishReason ? ' (motivo: ' + cand.finishReason + ')' : '') + '. Prueba otra vez.'; throw err;
        }
        return text.trim();
      }

      if (provider === 'anthropic') {
        const body = { model: model, max_tokens: maxTokens || 1600, system: system, messages: turns };
        const data = await requestJSON('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': key,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true'
          },
          body: JSON.stringify(body), signal: controller.signal
        }, provider, model);
        const text = (data.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('\n');
        if (!text.trim()) { const err = new Error('empty'); err.userMessage = 'El modelo no devolvió texto. Prueba otra vez.'; throw err; }
        return text.trim();
      }

      // OpenAI y proveedores compatibles
      const base = String(settings.baseUrl || defaultBaseUrl('openai') || PROVIDERS.openai.defaultBaseUrl).trim().replace(/\/+$/, '');
      const body = { model: model, messages: [{ role: 'system', content: system }].concat(turns), temperature: 0.6, max_tokens: maxTokens || 1600 };
      const data = await requestJSON(base + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
        body: JSON.stringify(body), signal: controller.signal
      }, provider, model);
      const choice = data.choices && data.choices[0];
      let content = choice && choice.message ? choice.message.content : '';
      if (Array.isArray(content)) content = content.map(function (p) { return typeof p === 'string' ? p : (p.text || ''); }).join('');
      if (!content || !String(content).trim()) { const err = new Error('empty'); err.userMessage = 'El modelo no devolvió texto. Prueba otra vez.'; throw err; }
      return String(content).trim();
    } finally {
      clearTimeout(timer);
    }
  }

  async function test(settings, ctx) {
    const text = await call({ settings: settings, system: 'Eres un asistente que responde de forma muy breve.' }, [{ role: 'user', content: 'Responde solo con la palabra: OK' }], 24);
    return text;
  }

  async function chat(opts) {
    const system = buildSystemPrompt({ cv: opts.cv, offer: opts.offer });
    return call({ settings: opts.settings, system: system }, opts.messages, 1600);
  }

  async function analyzeCv(opts) {
    const cv = opts.cv;
    const system = 'Eres PrimerCurro, un orientador experto en empleo junior IT. ' + RULES;
    const prompt = 'Analiza este CV para un primer empleo en IT. Devuelve en markdown, con estos apartados:\n' +
      '### Resumen\n(2 o 3 frases)\n### Puntos fuertes\n(lista)\n### Lo que falta y lo que sobra\n(lista con prioridad)\n### Orientación a un puesto concreto\n(1 o 2 perfiles junior y por qué)\n### Versión mejorada\n(un perfil profesional de 2-3 líneas listo para pegar y dos bullets de proyecto de ejemplo; usa corchetes para lo que no sepas)\n### Siguientes pasos\n(3 acciones concretas)\n\n' +
      'No inventes experiencia, empresas, cifras ni títulos que no aparezcan. Si el CV no menciona algo, dilo o usa corchetes.\n\n' + cvBlock({ cv: cv });
    const text = await call({ settings: opts.settings, system: system }, [{ role: 'user', content: prompt }], 1800);
    return text;
  }

  async function analyzeOffer(opts) {
    const system = 'Eres PrimerCurro, un orientador experto en empleo junior IT. ' + RULES;
    const prompt = 'Analiza esta oferta para un perfil junior y compárala con el CV del usuario. Devuelve en markdown:\n' +
      '### Encaje\n(veredicto claro y por qué)\n### Qué destacar en la candidatura\n(lista; solo cosas que estén de verdad en el CV)\n### Lo que falta o conviene aclarar\n(lista)\n### Preguntas para el reclutador\n(4 o 5)\n### Mensaje breve al reclutador\n(texto listo para enviar, con corchetes en lo que falte)\n### Carta breve\n(asunto + texto de unas 150-200 palabras, con corchetes en lo que falte)\n\n' +
      'No inventes datos del usuario ni de la empresa. No prometas plazos legales ni cifras de sueldo inventadas.\n\n' + offerBlock(opts.offer) + '\n\n### CV del usuario\n' + cvBlock({ cv: opts.cv });
    const text = await call({ settings: opts.settings, system: system }, [{ role: 'user', content: prompt }], 2200);
    return text;
  }

  PC.ai = {
    PROVIDERS: PROVIDERS, defaultModel: defaultModel, defaultBaseUrl: defaultBaseUrl, isActive: isActive,
    buildSystemPrompt: buildSystemPrompt, test: test, chat: chat, analyzeCv: analyzeCv, analyzeOffer: analyzeOffer,
    friendlyError: friendlyError
  };
})();
