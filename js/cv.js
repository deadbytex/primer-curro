/* PrimerCurro · análisis local de currículums (sin IA, sin servidores) */
(function () {
  'use strict';
  window.PC = window.PC || {};
  const U = PC.utils;
  const D = PC.data;

  const CITIES = ['madrid', 'barcelona', 'valencia', 'sevilla', 'bilbao', 'malaga', 'málaga', 'zaragoza', 'murcia', 'palma', 'las palmas', 'alicante', 'granada', 'vigo', 'gijon', 'gijón', 'a coruna', 'a coruña', 'valladolid', 'cordoba', 'córdoba', 'santander', 'pamplona', 'san sebastian', 'donostia', 'salamanca', 'toledo', 'oviedo', 'remote', 'remoto', 'espana', 'españa'];

  const SECTION_PATTERNS = {
    profile: /^(sobre mi|perfil( profesional)?|resumen( profesional)?|objetivo( profesional)?|acerca de( mi)?|presentacion|quien soy)\b/i,
    experience: /^(experiencia( laboral| profesional| relevante)?|practicas( profesionales| curriculares)?|trayectoria( profesional)?|empleos?)\b/i,
    education: /^(formacion( academica| reglada)?|educacion|estudios|titulacion(es)?|academica)\b/i,
    projects: /^(proyectos?( personales| destacados| propios)?|portfolio|portafolio)\b/i,
    skills: /^(habilidades( tecnicas| profesionales)?|conocimientos( tecnicos)?|competencias|tecnologias|stack( tecnologico)?|aptitudes|herramientas)\b/i,
    languages: /^(idiomas?|lenguas)\b/i,
    certs: /^(certificaciones|certificados|cursos( y certificaciones)?|formacion complementaria)\b/i,
    extras: /^(otros datos|informacion adicional|otros|intereses|voluntariado|referencias|publicaciones)\b/i
  };

  const EDU_PATTERNS = [
    /grado superior[^\n]{0,80}/i, /grado medio[^\n]{0,80}/i,
    /(grado|licenciatura|diplomatura) en [^\n]{2,60}/i,
    /ingenier[ií]a[^\n]{0,60}/i, /m[aá]ster[^\n]{0,60}/i,
    /bootcamp[^\n]{0,60}/i, /ciclo formativo[^\n]{0,60}/i,
    /\b(DAM|DAW|ASIR|SMR)\b[^\n]{0,50}/, /bachillerato[^\n]{0,40}/i
  ];

  const IT_EDU = /(inform[aá]tica|desarrollo de aplicaciones|daw|dam|asir|smr|programaci[oó]n|software|sistemas|telecomunicaci|datos|inteligencia artificial|ciencia de datos|rob[oó]tica|videojuegos|dise[nñ]o web|sistemas microinform)/i;

  const CLICHES = [
    'persona proactiva', 'proactivo', 'proactiva', 'proactividad', 'ganas de aprender', 'muchas ganas',
    'amplios conocimientos', 'altos conocimientos', 'alto nivel', 'polivalente', 'versatil', 'versátil',
    'dinamico', 'dinámico', 'dinamica', 'dinámica', 'puntual', 'serio y responsable', 'comprometido',
    'trabajo en equipo', 'capacidad de liderazgo', 'socio de confianza', 'etc.', 'etc'
  ];

  const ACTION_VERBS = /(desarroll[eé]|dise[nñ][eé]|implement[eé]|cre[eé]|constru[ií]|program[eé]|automatiz[eé]|document[eé]|analic[eé]|resolv[ií]|migr[eé]|configur[eé]|publiqu[eé]|prob[eé]|coordin[eé]|organic[eé]|gestion[eé]|reduje|mejor[eé]|lider[eé]|ense[nñ][eé]|mont[eé]|desplegu[eé]|optimiz[eé]|diseñ[eé])/gi;

  function findSection(text) {
    const lines = text.split('\n');
    const found = {};
    lines.forEach(function (line, idx) {
      const clean = line.replace(/^[\s\-•*#|]+/, '').replace(/[:.]+$/, '').trim();
      if (!clean || clean.length > 48) return;
      const upperRatio = (clean.replace(/[^A-ZÁÉÍÓÚÑ]/g, '').length / Math.max(1, clean.replace(/\s/g, '').length));
      const looksHeading = upperRatio > 0.7 || idx === 0 || /^[A-ZÁÉÍÓÚ][a-záéíóúñ\s]+$/.test(clean);
      if (!looksHeading && clean.split(' ').length > 5) return;
      const n = U.norm(clean);
      Object.keys(SECTION_PATTERNS).forEach(function (key) {
        if (!found[key] && SECTION_PATTERNS[key].test(n)) found[key] = idx;
      });
    });
    // contenido aproximado de cada sección (para saber si tiene texto de verdad)
    const starts = Object.keys(found).map(function (k) { return { key: k, idx: found[k] }; }).sort(function (a, b) { return a.idx - b.idx; });
    const sections = {};
    starts.forEach(function (s, i) {
      const end = i + 1 < starts.length ? starts[i + 1].idx : lines.length;
      const body = lines.slice(s.idx + 1, end).join(' ').trim();
      sections[s.key] = { line: s.idx, words: U.countWords(body), text: body };
    });
    return { sections: sections, lines: lines };
  }

  function findEmail(text) {
    const m = String(text || '').match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    return m ? m[0] : null;
  }

  function findPhone(text) {
    const matches = String(text || '').match(/(\+?\d[\d\s().-]{7,}\d)/g) || [];
    for (let i = 0; i < matches.length; i++) {
      const digits = matches[i].replace(/\D/g, '');
      if (digits.length >= 9 && digits.length <= 15) return matches[i].trim();
    }
    return null;
  }

  function findUrl(text, re) {
    const m = String(text || '').match(re);
    return m ? m[0].replace(/[).,;]+$/, '') : null;
  }

  function findEnglish(n) {
    let m = n.match(/ingles[^.\n]{0,30}\b(a1|a2|b1|b2|c1|c2)\b/);
    if (!m) m = n.match(/\b(a1|a2|b1|b2|c1|c2)\b[^.\n]{0,20}ingles/);
    if (m) return m[1].toUpperCase();
    if (/\b(ingles|english)\b[^.\n]{0,25}(nativo|bilingue)/.test(n)) return 'bilingüe';
    if (/\b(ingles|english)\b/.test(n)) return 'sin nivel indicado';
    return null;
  }

  function findYearsExperience(n) {
    let years = 0;
    const re = /(\d+(?:[.,]\d+)?)\s*(?:\+)?\s*anos?\s*(?:de\s+)?(?:experiencia|trabajando|en el sector)/g;
    let m;
    while ((m = re.exec(n))) {
      years = Math.max(years, parseFloat(m[1].replace(',', '.')));
    }
    return years;
  }

  function detectEducation(text) {
    let line = null;
    for (let i = 0; i < EDU_PATTERNS.length; i++) {
      const m = text.match(EDU_PATTERNS[i]);
      if (m) { line = m[0].trim(); break; }
    }
    return { line: line, isIT: line ? IT_EDU.test(line) : false };
  }

  function topCounts(list, max) {
    return list.slice(0, max);
  }

  function analyze(rawText) {
    const text = String(rawText || '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').trim();
    const n = U.norm(text);
    const words = U.countWords(text);
    const lines = text.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);

    const contact = {
      email: findEmail(text),
      phone: findPhone(text),
      linkedin: findUrl(text, /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[^\s,;]+/i),
      github: findUrl(text, /(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s,;]+/i),
      location: (function () {
        const firstLines = n.split('\n').slice(0, 8).join(' ');
        for (let i = 0; i < CITIES.length; i++) {
          if (U.hasTerm(firstLines, CITIES[i])) return U.capitalize(CITIES[i]);
        }
        const m = text.match(/ubicaci[oó]n\s*[:\-]\s*([^\n·|,]+)/i);
        return m ? m[1].trim() : null;
      })()
    };

    const sec = findSection(text);
    const S = sec.sections;
    const skills = D.detectSkills(text);
    const techSkills = skills.filter(function (s) { return !s.soft; });
    const softSkills = skills.filter(function (s) { return s.soft; });
    // Para hablar de «stack» o «tecnologías» evitamos etiquetas genéricas de área
    const GENERIC = ['Soporte IT', 'Incidencias', 'Sistemas', 'QA', 'Testing', 'Análisis de datos', 'Ciberseguridad', 'ERP', 'CRM', 'Automatización', 'Regresión', 'Pruebas manuales', 'Casos de prueba', 'Hardware', 'Accesibilidad web'];
    const stackSkills = techSkills.filter(function (s) { return GENERIC.indexOf(s.label) === -1; });
    const stackList = stackSkills.length ? stackSkills : techSkills;
    const english = findEnglish(n);
    const yearsExp = findYearsExperience(n);
    const edu = detectEducation(text);

    const has = {
      profile: !!(S.profile && S.profile.words >= 8),
      experience: !!(S.experience && S.experience.words >= 10),
      practices: /\b(practicas|becario|becaria|formacion dual|dual)\b/.test(n) && (S.experience || text.length > 0),
      education: !!(S.education && S.education.words >= 3) || !!edu.line,
      projects: !!(S.projects && S.projects.words >= 6) || /github\.com\/[^\s]+/i.test(text),
      skills: (S.skills && S.skills.words >= 3) || techSkills.length >= 4,
      languages: !!(S.languages && S.languages.words >= 3) || !!english,
      certs: !!(S.certs && S.certs.words >= 3) || /(certificaci[oó]n|certificado|curso de|bootcamp|m[aá]ster|mooc)/i.test(text),
      extras: !!(S.extras && S.extras.words >= 3)
    };
    has.experience = has.experience || has.practices;

    // Frases que restan
    const clichesFound = CLICHES.filter(function (c) {
      return U.hasTerm(n, c);
    });
    const firstPersonMatches = (text.match(/\b(soy|me considero|me gusta|me encanta|busco|poseo|me defino|tengo experiencia)\b/gi) || []);
    const hasFirstPerson = firstPersonMatches.length > 0;
    const personalData = [];
    if (/\b(dni|nif|nie)\b\s*[:\-]?\s*[0-9a-z]/i.test(text)) personalData.push('DNI/NIF');
    if (/(fecha de nacimiento|nacid[oa] el)\b/i.test(text)) personalData.push('fecha de nacimiento');
    if (/(estado civil|casado|casada|soltero|soltera)\b/i.test(n)) personalData.push('estado civil');
    if (/referencias disponibles/i.test(n)) personalData.push('«Referencias disponibles a petición»');
    if (/(objetivo|busco)[^.\n]{0,70}(aprender|crecer|desarrollarme|formarme)/i.test(n)) personalData.push('objetivo demasiado vago («aprender», «crecer»…)');
    const hasImpact = /\b\d+[ \t]*(%|usuarios|usuarias|personas|horas|minutos|proyectos|tareas|clientes|registros|pantallas|vistas|endpoints|tests|pruebas|errores|bugs|puntos|productos|pedidos)\b/.test(text) || /\b\d+[,.]\d+\b/.test(text);
    const etcFound = /\betc\.?\b/i.test(text);
    const actionVerbCount = (text.match(ACTION_VERBS) || []).length;

    // Perfiles: puntuación por términos presentes
    const tracks = D.TRACKS.map(function (t) {
      const matched = [];
      t.terms.forEach(function (label) {
        if (D.hasSkill(n, label) && matched.indexOf(label) === -1) matched.push(label);
      });
      const coreMatched = t.core.filter(function (label) { return D.hasSkill(n, label); });
      const raw = coreMatched.length * 2 + matched.length;
      return { id: t.id, name: t.name, short: t.short, desc: t.desc, roles: t.roles, matched: matched, coreMatched: coreMatched, raw: raw, projects: t.projects, defaultStack: t.defaultStack };
    }).sort(function (a, b) { return b.raw - a.raw || b.matched.length - a.matched.length; });

    // Orden de prioridad: alta, media, baja (estable dentro de cada grupo)
    const PRIO = { alta: 0, media: 1, baja: 2 };

    const maxRaw = tracks[0].raw;
    tracks.forEach(function (t) {
      t.confidence = maxRaw === 0 ? 0 : Math.min(97, Math.round((t.raw / Math.max(maxRaw, 6)) * 90) + (t.raw >= 6 ? 5 : 0));
    });
    const topTrack = tracks[0];
    const profileClear = topTrack.raw >= 3;
    const suggestedTracks = profileClear ? tracks.slice(0, 3) : [tracks[0], tracks[1], tracks[2]];

    /* ---------------- Puntuación ---------------- */
    let score = 0;
    const breakdown = [];
    function add(points, max, label) { score += points; breakdown.push({ label: label, points: points, max: max }); }

    const contactPts = (contact.email ? 6 : 0) + (contact.phone ? 3 : 0) + (contact.location ? 2 : 0) + (contact.linkedin ? 3 : 0) + (contact.github ? 4 : 0);
    add(contactPts, 18, 'Datos de contacto y enlaces');
    const secPts = (has.profile ? 6 : 0) + (has.education ? 12 : 0) + (has.projects ? 12 : 0) + (has.skills ? 10 : 0) + (has.languages ? 6 : 0) + (has.experience ? 8 : 0) + (has.certs ? 4 : 0);
    add(secPts, 58, 'Secciones del CV');
    let lengthPts = 0;
    if (words >= 160 && words <= 900) lengthPts = 6;
    else if (words >= 100 && words <= 1100) lengthPts = 3;
    const qualityPts = lengthPts + (hasFirstPerson ? 0 : 4) + (clichesFound.length === 0 ? 5 : Math.max(0, 5 - clichesFound.length * 2)) + (personalData.length === 0 ? 4 : 1) + (hasImpact ? 5 : actionVerbCount >= 3 ? 2 : 0);
    add(qualityPts, 24, 'Redacción y evidencia');
    score = Math.max(0, Math.min(100, Math.round(score)));
    let scoreLabel;
    if (score >= 85) scoreLabel = 'CV sólido para junior';
    else if (score >= 70) scoreLabel = 'Buen CV: pule detalles';
    else if (score >= 50) scoreLabel = 'Base decente, hay margen';
    else scoreLabel = 'Necesita una buena vuelta';

    /* ---------------- Puntos fuertes ---------------- */
    const strengths = [];
    if (contact.email && contact.phone) strengths.push('Incluye email y teléfono: es fácil contactar contigo.');
    if (contact.github) strengths.push('Aportas tu GitHub. En IT es la prueba más directa de lo que sabes hacer.');
    if (contact.linkedin) strengths.push('Tienes LinkedIn en el CV: el reclutador puede ver tu recorrido y tu red.');
    if (has.education && edu.line) {
      strengths.push(edu.isIT
        ? 'Formación relacionada con IT: «' + U.truncate(edu.line, 90) + '».'
        : 'Incluyes formación («' + U.truncate(edu.line, 90) + '»). Si no es de IT, acompaña cada estudio con lo que sabes hacer gracias a él.');
    }
    if (has.projects) strengths.push('Muestras proyectos personales' + (stackList.length ? ' con tecnologías y herramientas concretas (' + topCounts(stackList.map(function (s) { return s.label; }), 6).join(', ') + ').' : '.') + ' Cuando no hay experiencia, los proyectos son tu mejor aval.');
    if (has.practices) strengths.push('Mencionas prácticas o formación dual: es experiencia real aunque sea de formación.');
    if (stackList.length >= 3) strengths.push('Tu stack técnico (' + topCounts(stackList.map(function (s) { return s.label; }), 8).join(', ') + ') encaja con el perfil de ' + topTrack.short.toLowerCase() + '.');
    if (english && english !== 'sin nivel indicado') strengths.push('Indicas tu nivel de inglés (' + english + '), un filtro habitual en las ofertas.');
    if (techSkills.length < 3) strengths.push('Ya tienes un CV escrito y una base sobre la que trabajar: el siguiente paso es concretar habilidades y proyectos.');
    if (softSkills.length && strengths.length < 3) strengths.push('Mencionas competencias como ' + topCounts(softSkills.map(function (s) { return s.label.toLowerCase(); }), 3).join(', ') + '.');
    if (Object.keys(S).length >= 4) strengths.push('La estructura se entiende bien: se distinguen ' + Object.keys(S).length + ' secciones (' + Object.keys(S).map(function (k) { return ({ profile: 'perfil', experience: 'experiencia', education: 'formación', projects: 'proyectos', skills: 'habilidades', languages: 'idiomas', certs: 'cursos', extras: 'otros' })[k]; }).join(', ') + ').');

    /* ---------------- Lo que falta ---------------- */
    const gaps = [];
    function gap(priority, title, detail) { gaps.push({ priority: priority, title: title, detail: detail }); }

    if (!contact.email) gap('alta', 'Falta un email profesional', 'Sin email no pueden escribirte. Usa uno serio (nombre.apellido@…) y escríbelo en la cabecera.');
    if (!contact.phone) gap('alta', 'Falta un teléfono de contacto', 'Añade un número con prefijo y revisa que sea el que contestas.');
    if (!has.experience && !has.projects) gap('alta', 'No hay experiencia ni proyectos', 'Cuando no has trabajado, los proyectos personales, las prácticas o los trabajos de clase bien explicados son tu experiencia. Añade 2 o 3.');
    if (!has.profile) gap('alta', 'Falta un perfil profesional', 'Añade 2 o 3 líneas bajo el título con quién eres, qué sabes hacer y qué puesto buscas. Sin frases genéricas.');
    if (!has.education) gap('alta', 'No se encuentra tu formación', 'Añade un bloque de formación con estudios, centro y fechas, aunque sigas estudiando.');
    if (!has.skills) gap('alta', 'Falta un bloque de habilidades', 'Agrupa tus habilidades por tipo (lenguajes, herramientas, bases de datos, otras) y pon primero las que pide la oferta.');
    if (!has.languages && !english) gap('media', 'No indicas idiomas', 'Añade al menos tu idioma nativo y tu nivel de inglés (A2, B1, B2…). Si aún no tienes título, pon el nivel real y honesto.');
    if (!contact.github) gap(has.projects ? 'media' : 'alta', 'Falta tu GitHub', 'En IT, un enlace a GitHub con proyectos y README vale más que muchos adjetivos. Si aún no lo tienes, créalo esta semana.');
    if (!contact.linkedin) gap('media', 'Falta tu LinkedIn', 'Crea un perfil con titular, formación, proyectos y un enlace al CV. Es donde te buscarán los reclutadores.');
    if (!hasExperienceSectionForNoExp(has)) gap('baja', 'No hay prácticas ni trabajos previos', 'Si no tienes experiencia laboral, no dejes un hueco vacío: sustituye «Experiencia» por «Prácticas y proyectos» y explica qué hiciste.');
    if (!has.certs) gap('baja', 'No hay cursos ni certificaciones', 'Si has hecho cursos (aunque sean gratuitos), añádelos con nombre, entidad y año. Si no, no pasa nada: prioriza proyectos.');
    if (!hasImpact) gap('media', 'Tus logros no muestran resultados', 'Añade datos concretos y honestos: cuántas personas usan tu proyecto, cuántas tareas automatizaste, cuántas pantallas o endpoints tiene. Sin inventar nada.');
    if (words < 160) gap('media', 'El CV es demasiado corto', 'Con ' + words + ' palabras no da tiempo a ver qué sabes hacer. Desarrolla cada proyecto en 2 o 3 líneas y añade habilidades y formación.');
    if (words > 900) gap('baja', 'El CV es demasiado largo', 'Para un perfil junior, una página (dos como máximo) es lo ideal. Quita lo que no aporte al puesto al que aspiras y deja más aire.');

    gaps.sort(function (x, y) { return (PRIO[x.priority] || 0) - (PRIO[y.priority] || 0); });

    /* ---------------- Lo que sobra o resta ---------------- */
    const remove = [];
    if (clichesFound.length) {
      remove.push('Clichés sin prueba: ' + clichesFound.slice(0, 8).map(function (c) { return '«' + c + '»'; }).join(', ') + '. Cámbialos por hechos: qué hiciste, cómo y con qué resultado.');
    }
    if (hasFirstPerson) remove.push('Primera persona («soy», «me gusta», «busco»…). En un CV se lleva mejor la tercera persona implícita: «Desarrollé…», «Formación en…».');
    personalData.forEach(function (d) {
      if (d.indexOf('objetivo') === 0) remove.push('Objetivo vago: «' + d + '». Di qué puesto buscas y qué puedes aportar desde el primer día.');
      else remove.push('Dato que sobra o resta privacidad: ' + d + '. Quítalo salvo que la oferta lo pida expresamente.');
    });
    if (etcFound) remove.push('«Etc.»: mejor termina la lista o di «entre otras». Deja solo lo que dominas y puedas defender en una entrevista.');
    if (/\b(cv|curriculum vitae|currículum vítae)\b/i.test(lines[0] || '')) remove.push('El título «Curriculum Vitae» en la cabecera: ya se sabe que es un CV. Usa ese espacio para tu titular y tu perfil.');
    if (!remove.length) remove.push('No se ven clichés ni datos que sobren. Aun así, revisa que cada línea aporte algo al puesto al que aplicas.');

    /* ---------------- Consejos de redacción ---------------- */
    const tips = [];
    const stackForTip = techSkills.length ? topCounts(techSkills.map(function (s) { return s.label; }), 3).join(', ') : '[tus tecnologías]';
    const projectNameSample = has.projects ? 'el proyecto que más te guste' : '[nombre del proyecto]';
    tips.push({
      title: 'Fórmula para describir un proyecto',
      before: '«Hice una aplicación con React.»',
      after: '«Desarrollé una aplicación de gestión de tareas con React, con filtros y guardado local. El código y la demo están en GitHub.»',
      why: 'Verbo de acción + qué hiciste + tecnologías + resultado o enlace. Si no hay enlace, dilo: «código disponible bajo petición».'
    });
    tips.push({
      title: 'Cómo escribir tu perfil profesional',
      before: '«Soy una persona proactiva con ganas de aprender.»',
      after: '«Con formación en ' + (edu.line ? U.truncate(edu.line, 45) : '[tu formación]') + ' y experiencia práctica en ' + stackForTip + ' a través de proyectos propios. Busco mi primer empleo como ' + topTrack.roles[0] + '.»',
      why: 'Di formación, tecnologías y puesto objetivo. Son datos que el reclutador puede comprobar.'
    });
    tips.push({
      title: 'Usa verbos de acción y evita la primera persona',
      before: '«Soy responsable de organizar las tareas del equipo.»',
      after: '«Organicé las tareas de un equipo de 4 personas y coordiné las entregas semanales durante el proyecto de clase.»',
      why: 'Cambia «soy responsable de» por «organicé», «coordiné», «desarrollé», «resolví». Suena más profesional y ocupa menos.'
    });
    tips.push({
      title: 'Adáptalo a cada oferta',
      before: 'Un único CV que envías a todo.',
      after: 'El mismo CV, cambiando el perfil y las 3 primeras habilidades para que coincidan con las palabras clave de la oferta.',
      why: 'Los filtros y los reclutadores buscan palabras concretas: tecnologías, metodología, idioma. Copia solo las que de verdad tengas.'
    });
    if (has.projects) {
      tips.push({
        title: 'Da más peso a ' + projectNameSample,
        before: 'Una línea con el nombre del proyecto.',
        after: 'Dos o tres líneas: qué problema resuelve, qué tecnologías usaste y qué enlace lo demuestra (demo, repositorio o capturas).',
        why: 'Los reclutadores dedican segundos. Lo que se puede ver, cuenta.'
      });
    }
    if (!hasImpact) {
      tips.push({
        title: 'Añade números reales, no inventados',
        before: '«Aplicación web para gestionar tareas.»',
        after: '«Aplicación web de gestión de tareas para equipos de clase: 3 pantallas, filtros por estado y datos guardados en el navegador.»',
        why: 'Un número pequeño y verdadero da más credibilidad que un adjetivo grande. Si no tienes métricas, cuenta alcance (pantallas, endpoints, tests).'
      });
    }
    tips.push({
      title: 'Nombre de archivo y formato',
      before: 'cv_final_v3(2).pdf',
      after: 'Nombre_Apellido_CV.pdf en PDF, texto seleccionable y una sola columna.',
      why: 'Muchas empresas filtran CV con programas automáticos. Un PDF de una columna se lee bien; las tablas y columnas complicadas, no.'
    });

    /* ---------------- Versión mejorada: borrador ---------------- */
    const role = topTrack.roles[0];
    const eduText = edu.line ? U.truncate(edu.line, 80) : '[tu formación o estudios en curso]';
    const skillText = techSkills.length ? topCounts(techSkills.map(function (s) { return s.label; }), 4).join(', ') : '[2 o 3 tecnologías que domines]';
    const projectsSentence = has.projects
      ? 'He puesto en práctica lo aprendido en proyectos propios, como se puede ver en mi GitHub.'
      : 'Estoy construyendo mis primeros proyectos personales para demostrar lo que sé hacer.';
    const improvedProfile = 'Con formación en ' + eduText + ' y experiencia práctica en ' + skillText + '. ' +
      projectsSentence + ' Busco mi primer empleo como ' + role + ' donde pueda aportar desde el primer día y seguir formándome.';

    const improvedBullets = [
      {
        title: 'Proyecto (sustituye el tuyo por el ejemplo)',
        text: 'Desarrollé [nombre del proyecto], una aplicación que [qué problema resuelve] usando ' + (techSkills.length ? stackForTip : '[tecnologías]') + '. Incluye [2 o 3 funciones concretas] y está publicado en [enlace a demo o repositorio].'
      },
      {
        title: 'Prácticas o proyecto de clase',
        text: 'Colaboré en [nombre del proyecto o práctica] con un equipo de [número] personas. Me encargué de [tu tarea concreta] y conseguí [resultado honesto: entrega a tiempo, reducción de errores, reconocimiento…].'
      }
    ];

    /* ---------------- Texto para el chat / IA ---------------- */
    const analysis = {
      analyzedAt: new Date().toISOString(),
      score: score,
      scoreLabel: scoreLabel,
      words: words,
      breakdown: breakdown,
      contact: contact,
      sections: Object.keys(S),
      has: has,
      skills: { tech: techSkills, soft: softSkills },
      english: english,
      yearsExp: yearsExp,
      education: edu,
      cliches: clichesFound,
      firstPerson: firstPersonMatches,
      tracks: suggestedTracks,
      topTrack: { id: topTrack.id, name: topTrack.name, short: topTrack.short, role: role, roles: topTrack.roles, confidence: topTrack.confidence, matched: topTrack.matched, desc: topTrack.desc, projects: topTrack.projects, defaultStack: topTrack.defaultStack },
      profileClear: profileClear,
      strengths: strengths,
      gaps: gaps,
      remove: remove,
      tips: tips,
      improved: { profile: improvedProfile, bullets: improvedBullets }
    };
    return analysis;
  }

  function hasExperienceSectionForNoExp(has) {
    return has.experience || has.practices;
  }

  /* Resumen corto en texto para incluirlo en el contexto del asistente. */
  function summaryText(analysis, fileName) {
    if (!analysis) return '';
    const tech = analysis.skills.tech.map(function (s) { return s.label; });
    const lines = [];
    lines.push('CV: ' + (fileName || 'sin nombre') + ' | puntuación ' + analysis.score + '/100 (' + analysis.scoreLabel + ')');
    lines.push('Perfil detectado: ' + analysis.topTrack.name + ' (' + analysis.topTrack.role + ')');
    if (tech.length) lines.push('Habilidades técnicas: ' + tech.join(', '));
    lines.push('Inglés: ' + (analysis.english || 'no indicado') + ' | Formación: ' + (analysis.education.line || 'no detectada'));
    lines.push('Secciones: ' + (analysis.sections.join(', ') || 'ninguna detectada'));
    lines.push('Puntos fuertes: ' + analysis.strengths.join(' '));
    lines.push('Carencias: ' + analysis.gaps.map(function (g) { return g.title + ' (' + g.priority + ')'; }).join('; '));
    lines.push('A mejorar: ' + analysis.remove.join(' '));
    return lines.join('\n');
  }

  PC.cv = { analyze: analyze, summaryText: summaryText };
})();
