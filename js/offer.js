/* PrimerCurro · análisis local de ofertas y borradores de mensajes */
(function () {
  'use strict';
  window.PC = window.PC || {};
  const U = PC.utils;
  const D = PC.data;

  const ROLE_WORDS = /(desarrollador|desarrolladora|programador|programadora|t[eé]cnico|t[eé]cnica|analista|tester|qa\b|soporte|helpdesk|data|devops|cloud|consultor|consultora|becari|pr[aá]cticas|junior|full.?stack|front.?end|back.?end|sysadmin|sistemas|administrador|administradora|dise[nñ]ador|dise[nñ]adora|cient[ií]fico|cient[ií]fica)/i;

  function firstLine(text) {
    const lines = String(text || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    return lines;
  }

  function findTitle(text, lines) {
    const candidates = lines.slice(0, 8);
    for (let i = 0; i < candidates.length; i++) {
      const l = candidates[i];
      if (l.length < 6 || l.length > 110) continue;
      if (/^(requisitos|ofrecemos|funciones|descripci[oó]n|buscamos|empresa|sobre nosotros|se ofrece|qu[eé] ofrecemos)\b/i.test(l)) continue;
      if (/[:;]$/.test(l)) continue;
      if (!ROLE_WORDS.test(l)) continue;
      if (/[.!?]$/.test(l) && l.split(' ').length > 14) continue;
      return l.replace(/^[\-•*\d.\s]+/, '').replace(/\s+/g, ' ').trim();
    }
    let m = text.match(/(?:puesto|vacante|oferta|rol)\s*(?:de|:)\s*([^\n.;]{3,70})/i);
    if (m) return U.capitalize(m[1].trim());
    return null;
  }

  function findCompany(text) {
    const m = text.match(/(?:^|\n)\s*empresa\s*[:\-]\s*([^\n]{2,60})/i);
    if (m) return m[1].trim().replace(/[.;]+$/, '');
    return null;
  }

  function splitClauses(text) {
    return String(text || '')
      .split(/\n|[.;•·]|\s\|\s|\s-\s/)
      .map(function (c) { return c.trim(); })
      .filter(function (c) { return c.length > 2; });
  }

  function analyze(rawText, cvCtx) {
    const text = String(rawText || '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').trim();
    const n = U.norm(text);
    const lines = firstLine(text);
    const cvAnalysis = cvCtx && cvCtx.analysis ? cvCtx.analysis : null;
    const cvText = cvCtx && cvCtx.text ? cvCtx.text : '';
    const cvName = (function () {
      if (!cvText) return null;
      const first = firstLine(cvText)[0] || '';
      if (first.length >= 3 && first.length <= 55 && !/@|\d|http|www\.|curriculum|cv\b/i.test(first)) return first;
      return null;
    })();

    // Habilidades del catálogo presentes en la oferta, separando requisitos de "deseable".
    // Se tiene en cuenta la sección: lo que va después de «Deseable:» es deseable
    // hasta que empieza otra sección («Ofrecemos:», «Funciones:», «Requisitos:»…).
    const required = [];
    const nice = [];
    let niceMode = false;
    const NICE_HEAD = /^(deseable|valorable|plus\b|se valorara|extras\b|nos gustaria|seria un plus|puntuara|se valora|no es imprescindible)/;
    const REQ_HEAD = /^(requisitos|imprescindible|necesario|que buscamos|que necesitas|funciones|responsabilidades|tus funciones|ofrecemos|que ofrecemos|beneficios|condiciones|sobre nosotros|sobre la empresa|sobre ti|perfil|ofrecemos|lo que ofrecemos|incorporacion|proceso)/;
    lines.forEach(function (rawLine) {
      const line = rawLine.trim();
      if (!line) return;
      const ln = U.norm(line).replace(/[:\-–]+$/, '').trim();
      if (NICE_HEAD.test(ln) && ln.split(' ').length <= 4) niceMode = true;
      else if (REQ_HEAD.test(ln) && ln.split(' ').length <= 4) niceMode = false;
      line.split(/[.;•·|]/).forEach(function (clause) {
        const cn = U.norm(clause);
        if (cn.length < 2) return;
        let isNice = niceMode;
        if (NICE_HEAD.test(cn.replace(/^[\-•*\s]+/, ''))) isNice = true;
        const found = D.detectSkills(clause).filter(function (s) { return !s.soft; });
        found.forEach(function (s) {
          if (isNice) {
            if (nice.indexOf(s.label) === -1 && required.indexOf(s.label) === -1) nice.push(s.label);
          } else if (required.indexOf(s.label) === -1) {
            required.push(s.label);
            const idx = nice.indexOf(s.label);
            if (idx !== -1) nice.splice(idx, 1);
          }
        });
      });
    });
    // Lo que está en "deseable" y también en requisitos se queda como requisito
    for (let i = nice.length - 1; i >= 0; i--) {
      if (required.indexOf(nice[i]) !== -1) nice.splice(i, 1);
    }

    // Inglés pedido
    let englishReq = null;
    const enM = n.match(/(?:ingles|english)[^.\n]{0,25}\b(a1|a2|b1|b2|c1|c2)\b/) || n.match(/\b(a1|a2|b1|b2|c1|c2)\b[^.\n]{0,20}(?:ingles|english)/);
    if (enM) {
      englishReq = 'Inglés ' + enM[1].toUpperCase();
      if (required.indexOf(englishReq) === -1) required.push(englishReq);
    } else if (/(?:ingles|english)/.test(n) && /(fluido|alto|avanzado|b2|c1)/.test(n) && !required.some(function (r) { return r.indexOf('Inglés') === 0; })) {
      // sin nivel concreto: no lo tratamos como requisito duro
      englishReq = 'Inglés (nivel no indicado)';
    }

    // Perfil de la oferta
    const tracks = D.TRACKS.map(function (t) {
      let hits = 0;
      t.core.forEach(function (label) { if (D.hasSkill(n, label)) hits += 2; });
      t.terms.forEach(function (label) { if (D.hasSkill(n, label)) hits += 1; });
      return { id: t.id, name: t.name, short: t.short, roles: t.roles, hits: hits };
    }).sort(function (a, b) { return b.hits - a.hits; });
    const offerTrack = tracks[0].hits > 0 ? tracks[0] : null;

    const title = findTitle(text, lines) || (offerTrack ? offerTrack.roles[0] + ' (según el contenido de la oferta)' : null);
    const company = findCompany(text);

    const modality = [];
    if (/(hibrido|híbrido|teletrabajo parcial|dias? en remoto|días? en remoto)/.test(n)) modality.push('Híbrido');
    if (/(100% remoto|teletrabajo|en remoto|remoto|remote|desde casa)/.test(n) && modality.indexOf('Híbrido') === -1) modality.push('Remoto');
    if (/(presencial|oficina)/.test(n) && modality.indexOf('Híbrido') === -1 && modality.indexOf('Remoto') === -1) modality.push('Presencial');

    const contractParts = [];
    if (/(contrato de practicas|convenio de practicas|practicas|formacion dual|formacion en alternancia)/.test(n)) contractParts.push('Prácticas / formación');
    if (/(indefinido|fijo)\b/.test(n)) contractParts.push('Indefinido');
    if (/(temporal|obra y servicio|sustitucion)/.test(n)) contractParts.push('Temporal');
    if (/\bbeca\b/.test(n)) contractParts.push('Beca');
    if (/(freelance|autonomo)/.test(n)) contractParts.push('Freelance');
    if (/(jornada completa|40 horas|tiempo completo)/.test(n)) contractParts.push('Jornada completa');
    if (/(media jornada|25 horas|20 horas|tiempo parcial)/.test(n)) contractParts.push('Media jornada');
    const contract = contractParts.length ? contractParts.join(' · ') : 'No indicado';

    // Experiencia que pide
    let expYears = null;
    const expM = n.match(/experiencia\s+(?:minima|previa|profesional\s+)?(?:de\s+)?(\d+(?:[.,]\d+)?)\s*\+?\s*anos?/) || n.match(/(\d+(?:[.,]\d+)?)\s*\+?\s*anos?\s+de\s+experiencia/);
    if (expM) expYears = parseFloat(expM[1].replace(',', '.'));
    let experience;
    if (expYears !== null) {
      experience = expYears <= 1 ? 'Pide hasta 1 año de experiencia' : 'Pide ' + (Number.isInteger(expYears) ? expYears : expYears.toFixed(1)) + ' años de experiencia';
    } else if (/(sin experiencia|no se requiere experiencia|no es necesaria experiencia|no necesitas experiencia|primer empleo|no requiere experiencia)/.test(n)) {
      experience = 'Sin experiencia previa';
    } else if (contractParts.indexOf('Prácticas / formación') !== -1) {
      experience = 'Prácticas / sin experiencia';
    } else if (/\bjunior\b/.test(n)) {
      experience = 'Perfil junior (experiencia no concretada)';
    } else {
      experience = 'No se especifica';
    }

    // Puntos a aclarar
    const watchouts = [];
    if (/(salario\s+(segun|a)\s+(valia|convenir)|salario competitivo|salario a convenir|remuneracion a convenir|salario no especificado)/.test(n) || !/(\d[\d.]*\s*(euros|€|eur|brutos|al ano|anuales)|\d{2}[.,]\d{3}\s*(euros|€))/i.test(text)) {
      watchouts.push('La oferta no indica una cifra de salario clara. Pídela antes de avanzar y compárala con tu convenio colectivo.');
    }
    if (/(no remuneradas?|sin remunerar|sin remuneracion|no remunerado|beca no remunerada)/.test(n)) {
      watchouts.push('Habla de prácticas o beca sin remuneración. Aclara por escrito las condiciones y si cuenta como formación de tu plan de estudios.');
    }
    if (expYears !== null && expYears >= 2 && (!cvAnalysis || (cvAnalysis.yearsExp || 0) < 1)) {
      watchouts.push('Pide ' + (Number.isInteger(expYears) ? expYears : expYears.toFixed(1)) + ' años de experiencia. Aun así, si cumples el resto, muchas empresas entrevistan a juniors con buenos proyectos.');
    }
    if (/(incorporacion inmediata|disponibilidad inmediata)/.test(n)) watchouts.push('Pide incorporación o disponibilidad inmediata: confirma que puedes cumplirlo antes de aplicar.');
    if (/(24\/7|turnos rotativos|guardias|nocturno)/.test(n)) watchouts.push('Menciona turnos, guardias o disponibilidad 24/7. Pregunta cómo se organizan y cómo se compensan.');
    if (/(prueba tecnica no remunerada|reto tecnico no remunerado|proyecto de prueba no remunerado)/.test(n)) watchouts.push('Hay una prueba técnica no remunerada. Una prueba razonable suele ser corta y acotada; pregunta cuánto tiempo llevará.');
    if (!watchouts.length) watchouts.push('No se ven señales de alerta evidentes. Aun así, confirma por escrito jornada, salario y tipo de contrato antes de firmar.');

    /* ---------------- Encaje con el CV ---------------- */
    let match = null;
    if (cvAnalysis) {
      const cvTech = cvAnalysis.skills.tech.map(function (s) { return s.label; });
      const requiredTech = required.filter(function (r) { return r.indexOf('Inglés') !== 0; });
      const matched = requiredTech.filter(function (r) { return cvTech.indexOf(r) !== -1; });
      const missing = requiredTech.filter(function (r) { return cvTech.indexOf(r) === -1; });
      let niceMatched = nice.filter(function (r) { return cvTech.indexOf(r) !== -1; });
      const extras = cvTech.filter(function (s) { return requiredTech.indexOf(s) === -1 && nice.indexOf(s) === -1; });

      let score;
      if (requiredTech.length > 0) {
        score = Math.round((matched.length / requiredTech.length) * 92);
        score = Math.min(96, score + Math.min(8, niceMatched.length * 2));
      } else {
        // Sin requisitos técnicos reconocibles: orientamos por perfil
        const sameTrack = offerTrack && cvAnalysis.topTrack && offerTrack.id === cvAnalysis.topTrack.id;
        score = sameTrack ? 58 : 38;
      }
      const notes = [];
      if (expYears !== null && expYears >= 2 && (cvAnalysis.yearsExp || 0) < 1) {
        score = Math.max(5, score - 12);
        notes.push('La oferta pide ' + (Number.isInteger(expYears) ? expYears : expYears.toFixed(1)) + ' años de experiencia y tu CV no llega. No es un no automático, pero tendrás que compensarlo con proyectos.');
      }
      if (englishReq && englishReq !== 'Inglés (nivel no indicado)') {
        const wanted = englishReq.split(' ')[1];
        const have = (cvAnalysis.english || '').toUpperCase();
        const order = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 };
        if (order[have] && order[wanted] && order[have] < order[wanted]) {
          score = Math.max(5, score - 8);
          notes.push('La oferta pide ' + englishReq + ' y tu CV indica ' + cvAnalysis.english + '. Indica tu nivel real y, si puedes, acredítalo.');
        } else if (order[have] && order[wanted] && order[have] >= order[wanted]) {
          notes.push('Tu nivel de inglés (' + cvAnalysis.english + ') cumple lo que pide la oferta (' + englishReq + ').');
        } else if (!have) {
          notes.push('La oferta pide ' + englishReq + ' y tu CV no indica nivel de inglés.');
        }
      }
      score = Math.max(0, Math.min(100, score));
      let verdict, verdictTone, verdictText;
      if (score >= 70) {
        verdict = 'Buen encaje'; verdictTone = 'good';
        verdictText = 'Tu CV encaja con lo que pide la oferta. Aplica cuanto antes y adapta el perfil y las palabras clave.';
      } else if (score >= 45) {
        verdict = 'Encaje parcial'; verdictTone = 'mid';
        verdictText = 'Te falta parte de lo que piden, pero tienes base suficiente para aplicar. Refuerza en el CV lo que sí coincide y sé honesto con lo que no.';
      } else {
        verdict = 'Encaje bajo'; verdictTone = 'low';
        verdictText = 'La oferta pide bastante más de lo que muestra tu CV ahora mismo. Puedes aplicar si te interesa el aprendizaje, pero prioriza ofertas con más coincidencias y refuerza las carencias.';
      }

      // Evidencias: líneas del CV donde aparecen las habilidades que sí tienes
      const evidence = [];
      const cvLines = String(cvText || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
      const PROJECT_HINT = /(proyecto|aplicaci|\bapi\b|\bapp\b|\bweb\b|gestor|sistema|herramienta|demo|pr[aá]ctica|desarroll|dise[nñ]|cre[eé]|implement|automatiz)/i;
      const EDU_HINT = /^(curso|formaci[oó]n|grado|m[aá]ster|master|bootcamp|certific|educaci[oó]n|estudios|idiomas)/i;
      matched.forEach(function (label) {
        const terms = D.skillTerms(label);
        const cands = cvLines.filter(function (l) {
          const ln = U.norm(l);
          return l.length >= 8 && terms.some(function (t) { return U.hasTerm(ln, t); });
        });
        let best = null, bestScore = -99;
        cands.forEach(function (l, idx) {
          if (/^[A-ZÁÉÍÓÚÑ\s·|]{4,}$/.test(l)) return; // cabeceras en mayúsculas
          let sc = 0;
          if (PROJECT_HINT.test(l)) sc += 3;
          if (/^[-•*]/.test(l)) sc += 2;
          if (EDU_HINT.test(l)) sc -= 2;
          if ((l.match(/,/g) || []).length >= 4) sc -= 3; // lista de habilidades suelta
          if (l.length < 25) sc -= 1;
          sc -= idx * 0.05;
          if (sc > bestScore) { bestScore = sc; best = l; }
        });
        evidence.push({ skill: label, line: best ? U.truncate(best.replace(/^[\-•*]\s*/, ''), 120) : null });
      });

      match = {
        score: score, verdict: verdict, tone: verdictTone, verdictText: verdictText,
        required: requiredTech, nice: nice, matched: matched, missing: missing,
        niceMatched: niceMatched, extras: extras, notes: notes, evidence: evidence,
        hasCv: true
      };
    } else {
      match = {
        hasCv: false, required: required.filter(function (r) { return r.indexOf('Inglés') !== 0; }), nice: nice,
        matched: [], missing: [], niceMatched: [], extras: [], notes: [], evidence: [], score: null, verdict: null, tone: 'none',
        verdictText: 'Sube tu CV en la pestaña «Mi CV» para calcular el encaje real con esta oferta.'
      };
    }

    const offer = {
      analyzedAt: new Date().toISOString(),
      title: title, company: company, modality: modality.length ? modality.join(' / ') : 'No indicada',
      contract: contract, experience: experience, expYears: expYears, englishReq: englishReq,
      required: match.required, nice: nice, track: offerTrack ? { id: offerTrack.id, name: offerTrack.name, roles: offerTrack.roles } : null,
      match: match, watchouts: watchouts,
      cvName: cvName, cv: cvAnalysis ? {
        topTrack: cvAnalysis.topTrack.name, skills: cvAnalysis.skills.tech.map(function (s) { return s.label; }),
        matched: match.matched, missing: match.missing, name: cvName,
        education: cvAnalysis.education && cvAnalysis.education.line ? cvAnalysis.education.line : null,
        english: cvAnalysis.english || null, contact: cvAnalysis.contact || null
      } : null,
      rawExcerpt: U.truncate(text, 1600)
    };
    offer.questions = buildQuestions(offer);
    offer.drafts = buildDrafts(offer);
    return offer;
  }

  function buildQuestions(o) {
    const q = [];
    const m = o.match;
    if (!m.hasCv) q.push('¿Cuál es el rango salarial bruto anual y qué incluye?');
    if (m.missing && m.missing.length) {
      q.push('¿Qué peso tiene ' + m.missing[0] + ' en el día a día y hay tiempo o formación para aprenderlo?');
    }
    q.push('¿Cómo es el proceso de selección y cuántas fases tiene?');
    q.push('¿Qué tipo de contrato y jornada tiene el puesto? ¿Qué convenio colectivo se aplica?');
    if (o.contract.indexOf('No indicado') !== -1 || /segun valia|a convenir|competitivo/i.test(o.rawExcerpt || '')) {
      q.push('¿Podéis darme la banda salarial y las condiciones antes de continuar?');
    }
    q.push('¿Con quién trabajaría y qué mentoría o plan de formación hay para alguien que empieza?');
    q.push('¿Qué tareas concretas haría en los primeros tres o seis meses?');
    if (o.modality.indexOf('Híbrido') !== -1) q.push('¿Cuántos días son presenciales y en qué horario?');
    if (o.modality.indexOf('Remoto') !== -1) q.push('¿Cómo se organiza el trabajo en remoto y qué herramientas usáis?');
    if (o.track) q.push('¿Qué tecnologías usáis y cuánto peso tiene el mantenimiento frente al desarrollo nuevo?');
    return U.unique(q).slice(0, 6);
  }

  function lecturerGreeting() { return 'Hola, [nombre del reclutador]:'; }

  function buildDrafts(o) {
    const m = o.match || {};
    const title = o.title || 'el puesto';
    const companyPart = o.company ? ' en ' + o.company : '';
    const cv = o.cv;
    const name = (cv && cv.name) || '[Tu nombre]';
    const matched = m.matched || [];
    const matchedTxt = matched.slice(0, 4).join(', ');
    const otherSkills = cv && cv.skills ? cv.skills.filter(function (s) { return matched.indexOf(s) === -1; }).slice(0, 3) : [];
    const missing = m.missing || [];
    const role = o.track ? o.track.roles[0] : 'el puesto';
    const skillsTxt = cv && cv.skills && cv.skills.length ? cv.skills.slice(0, 5).join(', ') : '[tus tecnologías]';
    const contactLine = cv && cv.contact
      ? [cv.contact.phone, cv.contact.email, cv.contact.github, cv.contact.linkedin].filter(Boolean).join(' · ') || '[teléfono] · [email] · [GitHub / LinkedIn]'
      : '[teléfono] · [email] · [GitHub / LinkedIn]';

    /* --------- Mensaje al reclutador (breve) --------- */
    let msg = lecturerGreeting() + '\n\n';
    msg += 'Me llamo ' + name + ' y te escribo por la oferta de ' + title + companyPart + '. ';
    if (matched.length) {
      msg += 'He visto que pedís ' + matchedTxt + ', justo lo que he trabajado en mis proyectos';
      if (cv && cv.skills && cv.skills.length) msg += ' (' + skillsTxt + ')';
      msg += '. ';
    } else if (cv) {
      msg += 'Me interesa empezar mi carrera como ' + role + ' y lo que he aprendido con ' + skillsTxt + ' encaja con las ganas de aportar desde el primer día. ';
    } else {
      msg += 'Me interesa mucho la oferta y quiero empezar mi carrera en ' + (o.track ? o.track.name : 'el sector IT') + '. ';
    }
    if (missing.length) msg += 'Me gustaría seguir formándome en ' + missing[0] + '. ';
    if (cv) msg += 'Puedes ver algunos de mis proyectos en ' + ((cv.contact && cv.contact.github) ? cv.contact.github : '[enlace a tu GitHub o portfolio]') + '. ';
    msg += 'Tengo disponibilidad [indica tu disponibilidad real, por ejemplo: para incorporarme en dos semanas]. ';
    msg += '¿Te encaja que te envíe mi CV y hablamos?\n\nGracias y un saludo,\n' + name;

    /* --------- Carta breve --------- */
    let letter = 'Asunto: Candidatura a ' + title + ' — ' + name + '\n\n';
    letter += (o.company ? 'Hola, equipo de selección de ' + o.company + ':' : 'Hola, equipo de selección:') + '\n\n';
    letter += 'Me dirijo a vosotros para presentar mi candidatura a la oferta de ' + title + companyPart + '. ';
    letter += 'Quiero empezar mi carrera como ' + role + ' y este puesto ';
    if (matched.length) letter += 'encaja con lo que he estado practicando con ' + matchedTxt + '. ';
    else letter += 'me llama la atención por las tareas y la oportunidad de aprender con un equipo. ';
    letter += '\n\n';
    if (cv) {
      letter += (cv.education ? 'Tengo formación en ' + cv.education + '. ' : '');
      letter += matched.length
        ? 'En mis proyectos he utilizado ' + matchedTxt + (otherSkills.length ? ' y también ' + otherSkills.join(', ') : '') + '. '
        : 'En mis proyectos he trabajado con ' + skillsTxt + '. ';
      letter += 'Aunque estoy empezando, me tomo el trabajo en serio: [menciona un logro concreto y verdadero de un proyecto o práctica]. ';
    } else {
      letter += 'Tengo formación en [tu formación] y he practicado con ' + '[tus tecnologías]' + ' en proyectos personales. ';
    }
    if (missing.length) {
      letter += 'Sé que la oferta valora ' + missing.slice(0, 2).join(' y ') + '; [di si ya tienes una base o cuál es tu plan para formarte en ello]. ';
    }
    letter += '\n\n';
    letter += 'Me encantaría contaros más sobre mi trabajo en una entrevista y conocer mejor ';
    letter += (o.company ? 'el equipo y cómo acompañáis a los perfiles junior.' : 'el puesto, el equipo y cómo acompañáis a los perfiles junior.');
    letter += ' Estoy disponible para [tu disponibilidad y modalidad].\n\n';
    letter += 'Gracias por tu tiempo y por considerar mi candidatura.\n\nUn saludo,\n' + name + '\n' + contactLine;

    return { recruiterMessage: msg, coverLetter: letter };
  }

  /* ¿El texto pegado parece una oferta de empleo? */
  function looksLikeOffer(text) {
    const t = String(text || '');
    if (t.length < 80) return false;
    const n = U.norm(t);
    const hits = ['buscamos', 'requisitos', 'ofrecemos', 'funciones', 'descripcion del puesto', 'incorporacion', 'contrato', 'jornada', 'salario', 'experiencia', 'candidat', 'postulate', 'envia tu cv', 'envianos tu cv', 'seleccionamos', 'oferta de empleo', 'vacante', 'practicas'].filter(function (k) { return n.indexOf(k) !== -1; });
    return hits.length >= 2;
  }

  PC.offer = { analyze: analyze, looksLikeOffer: looksLikeOffer };
})();
