/* PrimerCurro · motor local de orientación (modo demo, sin IA de pago) */
(function () {
  'use strict';
  window.PC = window.PC || {};
  const U = PC.utils;
  const D = PC.data;
  const FENCE = String.fromCharCode(96).repeat(3);

  /* ------------------------------------------------------------------ *
   * Intenciones: patrones ponderados sobre el texto normalizado         *
   * ------------------------------------------------------------------ */
  const INTENTS = [
    { id: 'entrevista', patterns: [[/entrevista/, 6], [/prueba tecnica/, 6], [/simulacro/, 5], [/star\b/, 5], [/entrevistador/, 3], [/preguntas (que|me|tipicas|de|en una)/, 3], [/que (le |les )?(pregunto|respondo)/, 3], [/como (me preparo|preparar|preparo)/, 2]] },
    { id: 'sueldo', patterns: [[/sueldo/, 6], [/salario/, 6], [/cuanto (pedir|pido|cobrar|deberia|pagar|vale)/, 6], [/remuneracion/, 5], [/negociar/, 4], [/convenio/, 3], [/cuanto cuesta/, 3]] },
    { id: 'proyectos', patterns: [[/proyecto/, 5], [/portfolio|portafolio/, 5], [/github/, 3], [/que hago para demostrar/, 4], [/que puedo (hacer|construir|programar)/, 4], [/practicar/, 2]] },
    { id: 'cv', patterns: [[/curriculum/, 6], [/\bcv\b/, 6], [/hoja de vida/, 6], [/diagnostico/, 4], [/mi (perfil|curriculum|cv)/, 4], [/perfil profesional/, 3], [/mejorar mi/, 2], [/revisar mi/, 3]] },
    { id: 'mensaje', patterns: [[/mensaje/, 3], [/carta/, 5], [/redacta/, 4], [/escribe(me)? (un|una|el|la)/, 4], [/contestar a/, 3], [/responder a (la |una |esta )?(oferta|reclutador)/, 5], [/reclutador/, 3]] },
    { id: 'encaje', patterns: [[/encaja/, 5], [/encaje/, 4], [/sirvo para/, 5], [/valgo para/, 5], [/deberia aplicar/, 5], [/me merece la pena/, 4], [/aplico a/, 3], [/soy (apto|apta)/, 4]] },
    { id: 'oferta', patterns: [[/oferta/, 3], [/vacante/, 4], [/candidatura/, 4], [/postular/, 4], [/postulacion/, 4], [/aplicar/, 4], [/apuntarme/, 3], [/inscribirme/, 3]] },
    { id: 'seguimiento', patterns: [[/seguimiento/, 6], [/no me (contestan|responden|han llamado|han respondido)/, 6], [/sin respuesta/, 5], [/despues de la entrevista/, 4], [/insistir/, 4], [/seguir (insistiendo|escribiendo)/, 4]] },
    { id: 'miedo', patterns: [[/miedo/, 5], [/impostor/, 6], [/no valgo/, 5], [/no soy (suficientemente )?buen[oa]?/, 5], [/frustrad/, 5], [/desmotivad/, 5], [/desanimad/, 5], [/ansiedad/, 4], [/muchas negativas/, 4], [/me han rechazado/, 4], [/rechazo/, 3], [/no encuentro trabajo/, 4]] },
    { id: 'sinExperiencia', patterns: [[/sin experiencia/, 6], [/nunca he trabajado/, 6], [/no tengo experiencia/, 6], [/no he trabajado/, 6], [/primer empleo/, 4], [/no tengo proyectos/, 5], [/que pongo en (la )?experiencia/, 5], [/como consigo (mi )?primer/, 3], [/no tengo nada/, 4]] },
    { id: 'buscar', patterns: [[/donde (busco|buscar|puedo buscar|encontrar|consigo|mirar|hay ofertas|hay trabajo)/, 7], [/busco ofertas|buscar ofertas|encontrar ofertas|conseguir ofertas|ofertas donde/, 5], [/portales/, 5], [/paginas/, 3], [/bolsa de empleo/, 5], [/infojobs/, 5], [/tecnoempleo/, 5], [/que (empresas|paginas|portales)/, 4], [/buscar (ofertas|trabajo|empleo)/, 4], [/encontrar (ofertas|trabajo|empleo)/, 4]] },
    { id: 'estudios', patterns: [[/estudiar/, 5], [/bootcamp/, 5], [/formacion/, 3], [/\bfp\b/, 5], [/grado (superior|medio|universitario)/, 5], [/carrera/, 4], [/master/, 4], [/certificacion/, 4], [/que estudios/, 5], [/universidad/, 3]] },
    { id: 'ingles', patterns: [[/\bingles\b/, 6], [/\benglish\b/, 6], [/idiomas?/, 4]] },
    { id: 'linkedin', patterns: [[/linkedin/, 6], [/perfil (de|en) (la red|internet)/, 3]] },
    { id: 'perfiles', patterns: [[/perfiles?/, 4], [/que (puestos|trabajos|roles|salidas) (hay|existen|puedo)/, 6], [/que trabajo puedo/, 5], [/que rol/, 4], [/especialidad/, 4], [/rama/, 3], [/que es (qa|soporte|devops|full stack|frontend|backend|data)/, 5], [/cual (elijo|elegir)/, 4], [/no se que (hacer|estudiar|elegir)/, 4], [/\b(qa|soporte|devops|full ?stack|frontend|backend|ciberseguridad|analista de datos)\b/, 2]] },
    { id: 'empezar', patterns: [[/por donde/, 6], [/empezar/, 4], [/empiezo/, 4], [/comenzar/, 4], [/primeros pasos/, 6], [/que hago (ahora|primero|para conseguir)/, 5], [/plan de accion/, 5], [/como (consigo|empiezo|arranco)/, 4], [/que pasos/, 4], [/\bguia\b/, 3], [/por donde voy/, 5]] },
    { id: 'ayuda', patterns: [[/que puedes hacer/, 6], [/que sabes hacer/, 6], [/como funcionas/, 5], [/^ayuda\b/, 5], [/\bopciones\b/, 4], [/\bmenu\b/, 4]] },
    { id: 'agradecer', patterns: [[/^(muchas )?gracias\b/, 3], [/^(genial|perfecto|estupendo|muy bien|buenisimo)\b/, 2]] },
    { id: 'despedida', patterns: [[/^(adios|hasta luego|chao|nos vemos|bye|hasta pronto)\b/, 6]] },
    { id: 'saludo', patterns: [[/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|que tal)\b/, 2]] }
  ];

  function detectIntent(text) {
    const n = U.norm(text);
    const words = n.split(/\s+/).filter(Boolean).length;
    const scores = {};
    INTENTS.forEach(function (intent) {
      let score = 0;
      intent.patterns.forEach(function (p) {
        if (p[0].test(n)) score += p[1];
      });
      if (score > 0) scores[intent.id] = score;
    });
    // Saludos y agradecimientos solo cuentan si el mensaje es corto
    if (words > 8) { delete scores.saludo; delete scores.agradecer; }
    let best = null, bestScore = 0;
    INTENTS.forEach(function (intent) {
      if ((scores[intent.id] || 0) > bestScore) { best = intent.id; bestScore = scores[intent.id]; }
    });
    return { id: best, score: bestScore, scores: scores, normalized: n, words: words };
  }

  /* ------------------------------------------------------------------ *
   * Utilidades de contexto                                              *
   * ------------------------------------------------------------------ */
  function stackOf(ctx) {
    const a = ctx.analysis;
    if (a && a.skills.tech.length) return a.skills.tech.slice(0, 4).map(function (s) { return s.label; }).join(', ');
    return 'las tecnologías que estés aprendiendo';
  }

  function projectStack(ctx, track) {
    const a = ctx.analysis;
    if (a && a.skills.tech.length && a.topTrack.id === track.id) return a.skills.tech.slice(0, 4).map(function (s) { return s.label; }).join(', ');
    return track.defaultStack;
  }

  function quickSuggestions(ctx) {
    if (ctx.analysis) return ['¿Por dónde empiezo?', 'Mejora mi CV', '¿Qué proyectos hago?', 'Preparar una entrevista', '¿Cuánto pido de sueldo?'];
    return ['¿Por dónde empiezo?', '¿Qué perfiles junior existen?', '¿Qué proyectos hago?', '¿Cuánto pido de sueldo?', '¿Cómo empiezo sin experiencia?'];
  }

  function suggestionsFor(topic, ctx) {
    const map = {
      empezar: ['¿Qué perfiles junior existen?', 'Mejora mi CV', '¿Qué proyectos hago?'],
      perfiles: ['¿Qué proyectos hago?', '¿Por dónde empiezo?', '¿Necesito estudiar algo más?'],
      cv: ['¿Qué proyectos hago?', 'Preparar una entrevista', '¿Por dónde empiezo?'],
      proyectos: ['Mejora mi CV', 'Preparar una entrevista', '¿Dónde busco ofertas?'],
      entrevista: ['¿Cuánto pido de sueldo?', '¿Qué proyectos hago?', '¿Cómo hago seguimiento?'],
      sueldo: ['Preparar una entrevista', '¿Dónde busco ofertas?', '¿Por dónde empiezo?'],
      oferta: ['¿Encaja esta oferta conmigo?', 'Redacta un mensaje al reclutador', 'Preparar una entrevista'],
      encaje: ['Redacta un mensaje al reclutador', 'Redacta una carta breve', 'Preparar una entrevista'],
      mensaje: ['¿Encaja esta oferta conmigo?', 'Preparar una entrevista', '¿Cómo hago seguimiento?'],
      sinExperiencia: ['¿Qué proyectos hago?', 'Mejora mi CV', '¿Dónde busco ofertas?'],
      buscar: ['¿Cómo aplico a una oferta?', 'Mejora mi CV', '¿Por dónde empiezo?'],
      estudios: ['¿Qué perfiles junior existen?', '¿Qué proyectos hago?', 'Mejora mi CV'],
      ingles: ['Mejora mi CV', 'Preparar una entrevista', '¿Qué perfiles junior existen?'],
      linkedin: ['Mejora mi CV', '¿Dónde busco ofertas?', '¿Por dónde empiezo?'],
      miedo: ['¿Por dónde empiezo?', '¿Cómo hago seguimiento?', 'Preparar una entrevista'],
      seguimiento: ['Preparar una entrevista', '¿Cómo aplico a una oferta?', '¿Por dónde empiezo?'],
      ayuda: quickSuggestions(ctx),
      agradecer: quickSuggestions(ctx),
      saludo: quickSuggestions(ctx)
    };
    return map[topic] || quickSuggestions(ctx);
  }

  /* ------------------------------------------------------------------ *
   * Bienvenida                                                          *
   * ------------------------------------------------------------------ */
  function welcome(ctx) {
    if (ctx && ctx.cv && ctx.cv.analysis) {
      const a = ctx.cv.analysis;
      return '¡Hola! Soy tu asistente de PrimerCurro, tu entrenador para conseguir tu primer empleo en IT.\n\n' +
        'He leído tu CV **«' + ctx.cv.fileName + '»**: tiene **' + a.score + '/100** (' + a.scoreLabel.toLowerCase() + '). ' +
        'Tu perfil encaja sobre todo con **' + a.topTrack.name + '**' + (a.profileClear ? ' (' + a.topTrack.role + ')' : ' (aún con poca señal: añade más habilidades y proyectos)') + '.\n\n' +
        'Puedes preguntarme lo que quieras, subir una **foto de una oferta** o de un mensaje de reclutador, o pedirme que te ayude con tu CV. ¿Por dónde empezamos?';
    }
    return '¡Hola! Soy tu asistente de PrimerCurro, tu entrenador para conseguir tu **primer empleo en IT**.\n\n' +
      'Puedo ayudarte a:\n' +
      '- elegir un perfil junior (desarrollo, QA, soporte, datos…),\n' +
      '- mejorar tu CV paso a paso,\n' +
      '- decidir qué proyectos hacer,\n' +
      '- preparar entrevistas y pruebas técnicas,\n' +
      '- analizar ofertas (también si me subes una foto) y redactar mensajes o cartas,\n' +
      '- saber qué pedir de sueldo cuando no tienes experiencia.\n\n' +
      'Si subes tu CV en la pestaña **Mi CV**, adapto los consejos a tu perfil. ¿Por dónde empezamos?';
  }

  /* ------------------------------------------------------------------ *
   * Respuestas por tema                                                 *
   * ------------------------------------------------------------------ */
  function tEmpezar(ctx) {
    const a = ctx.analysis;
    let s = '### Tu plan para el primer empleo en IT\n\nNo hace falta hacerlo todo a la vez. Este orden funciona cuando empiezas:\n\n';
    s += '1. **Elige un objetivo.** ' + (a ? 'Con tu CV, el perfil que mejor encaja es **' + a.topTrack.name + '** (' + a.topTrack.role + ').' : 'No busques «cualquier cosa de informática»: elige uno o dos perfiles junior. Pregúntame por los perfiles y te ayudo a elegir.') + '\n';
    s += '2. **Ten un CV de una página que se entienda en 20 segundos.** ' + (a ? 'El tuyo tiene ' + a.score + '/100. Lo más urgente: ' + (a.gaps[0] ? a.gaps[0].title.toLowerCase() : 'pulir la redacción') + '. En la pestaña **Mi CV** tienes el diagnóstico completo.' : 'Puedes subirlo en la pestaña **Mi CV** y te doy un diagnóstico con puntos fuertes, carencias y una versión mejorada.') + '\n';
    s += '3. **Haz 2 o 3 proyectos pequeños y termínalos.** No diez a medias. Que se puedan ver: demo publicada o repositorio con README y capturas.\n';
    s += '4. **Publica tu trabajo.** GitHub con README claros, LinkedIn con titular y proyectos, y si puedes un portfolio sencillo.\n';
    s += '5. **Busca ofertas junior de verdad.** Filtros como «junior», «sin experiencia», «prácticas» o «formación dual». Si piden 3 años, no es tu objetivo principal.\n';
    s += '6. **Aplica con método.** Adapta el CV y el mensaje a cada oferta, y apunta cada candidatura. Calidad por encima de cantidad.\n';
    s += '7. **Practica las entrevistas en voz alta.** Presentación de 90 segundos, 3 historias con el método STAR y 3 preguntas para el entrevistador.\n\n';
    s += '**Esta semana haz solo esto:**\n';
    s += '- [ ] ' + (a ? 'Corregir lo más urgente de tu CV' : 'Subir tu CV a PrimerCurro y apuntar 3 mejoras') + '.\n';
    s += '- [ ] Elegir un proyecto y dedicarle 3 sesiones de trabajo.\n';
    s += '- [ ] Abrir o actualizar tu GitHub y tu LinkedIn.\n\n';
    s += 'En la pestaña **Itinerario** tienes la lista completa por etapas y puedes marcar tu progreso.\n\n';
    s += (a ? '¿Quieres que empecemos por tu CV, por elegir perfil o por el proyecto?' : '¿Me subes tu CV o prefieres que te cuente primero qué perfiles existen?');
    return s;
  }

  function tPerfiles(ctx) {
    const a = ctx.analysis;
    let s = '### Perfiles junior en IT y qué pide cada uno\n\n';
    D.TRACKS.forEach(function (t) {
      s += '- **' + t.name + '.** ' + t.desc + ' Puestos típicos: ' + t.roles.slice(0, 2).join(', ') + '.\n';
    });
    s += '\n**¿Cómo elegir?** Piensa en qué te ves haciendo cada día:\n';
    s += '- Te gusta ver resultados visuales y construir pantallas → **desarrollo web**.\n';
    s += '- Te gusta ordenar, probar y encontrar fallos → **QA / testing**.\n';
    s += '- Te gusta explicar y ayudar a la gente con su ordenador → **soporte IT**.\n';
    s += '- Te gustan los números y los gráficos → **datos / BI**.\n';
    s += '- Te gusta montar servidores, automatizar y la nube → **DevOps / cloud**.\n';
    s += '- Te atrae la seguridad → **ciberseguridad** (empieza por redes y Linux).\n';
    s += '- Te gustan los procesos de empresa y las herramientas de gestión → **ERP / CRM**.\n\n';
    if (a) {
      s += '**Lo que dice tu CV:** ';
      if (a.profileClear) {
        s += 'tu perfil más claro es **' + a.topTrack.name + '** (confianza ' + a.topTrack.confidence + '%). Señales: ' + a.topTrack.matched.slice(0, 6).join(', ') + '.\n';
        s += 'Puestos a los que aplicar: ' + a.topTrack.roles.join(', ') + '.\n\n';
        const second = a.tracks[1];
        if (second && second.raw > 0) s += 'Como alternativa, tu CV también toca algo de **' + second.short + '** (' + second.matched.slice(0, 4).join(', ') + ').\n\n';
      } else {
        s += 'aún no hay suficientes habilidades o proyectos para un perfil claro. Añade lenguajes, herramientas o proyectos concretos y vuelve a analizarlo.\n\n';
      }
    } else {
      s += 'Sube tu CV y te digo a qué perfil apunta y qué le falta para cada uno.\n\n';
    }
    s += 'Un consejo: no hace falta casarse con un perfil para siempre. Elige uno para empezar, haz 2 o 3 proyectos de ese perfil y, si no te gusta, cambia.';
    return s;
  }

  function tCv(ctx) {
    const a = ctx.analysis;
    if (!a) {
      return '### Tu CV: lo primero que mira un reclutador\n\nTodavía no tengo tu CV. Súbelo en la pestaña **Mi CV** (PDF, DOCX o TXT). Se lee en tu navegador: no se envía a ningún servidor. En unos segundos te doy:\n\n' +
        '- una puntuación y **puntos fuertes**,\n' +
        '- **lo que falta y lo que sobra**,\n' +
        '- una **orientación a un puesto concreto**,\n' +
        '- consejos de redacción y un **borrador de perfil profesional**.\n\n' +
        'Si aún no tienes CV, puedes pulsar **«Probar con un CV de ejemplo»** para ver cómo funciona.\n\n' +
        'Mientras tanto, un buen CV junior tiene: una página, titular claro, perfil de 2 o 3 líneas, formación, proyectos o prácticas con resultados, habilidades agrupadas, idiomas y enlace a GitHub o LinkedIn.';
    }
    let s = '### Diagnóstico rápido de tu CV\n\n';
    s += '**Puntuación: ' + a.score + '/100** · ' + a.scoreLabel + '. ' + 'Perfil detectado: **' + a.topTrack.name + '**.\n\n';
    s += '**Lo que ya haces bien**\n';
    a.strengths.slice(0, 2).forEach(function (x) { s += '- ' + x + '\n'; });
    s += '\n**Lo que más te conviene cambiar ahora**\n';
    const priority = a.gaps.slice(0, 3);
    priority.forEach(function (g, i) { s += (i + 1) + '. **' + g.title + '.** ' + g.detail + '\n'; });
    s += '\n**Un detalle de redacción que resta**\n';
    s += '- ' + a.remove[0] + '\n\n';
    s += '**Borrador de perfil profesional** (adáptalo con tus datos reales):\n';
    s += '> ' + a.improved.profile + '\n\n';
    s += 'En la pestaña **Mi CV** tienes el diagnóstico completo: puntos fuertes, carencias ordenadas por prioridad, lo que sobra, orientación a puestos y ejemplos de redacción antes/después.\n\n';
    s += '¿Quieres que te ayude a reescribir tu perfil o alguna línea de proyectos?';
    return s;
  }

  function tCvRewrite(ctx) {
    const a = ctx.analysis;
    if (!a) return tCv(ctx);
    let s = '### Reescribir tu CV con lo que ya tienes\n\n';
    s += '**1. Perfil profesional (sustituye el tuyo por este borrador):**\n';
    s += '> ' + a.improved.profile + '\n\n';
    s += '**2. Cómo describir un proyecto (rellena los corchetes):**\n';
    a.improved.bullets.forEach(function (b) {
      s += '- *' + b.title + '*\n  > ' + b.text + '\n';
    });
    s += '\n**3. Cambios rápidos en lo que ya tienes:**\n';
    a.tips.slice(0, 3).forEach(function (t) {
      s += '- **' + t.title + '.** ' + t.why + '\n';
    });
    s += '\nRecuerda: solo debes poner lo que sea verdad. Si un dato no lo tienes, déjalo como «en curso» o cámbialo por otro real.\n\n';
    s += 'Cuando lo cambies en tu CV, vuelve a subirlo a **Mi CV** y mira cómo sube la puntuación.';
    return s;
  }

  function tProyectos(ctx) {
    const a = ctx.analysis;
    let s = '### Proyectos para demostrar lo que sabes\n\n';
    s += 'Sin experiencia laboral, los proyectos son tu experiencia. No buscan que sean grandes: buscan que funcionen, que se entiendan y que puedas explicar cómo los hiciste.\n\n';
    if (a && a.profileClear) {
      const t = a.topTrack;
      s += 'Según tu CV, tu perfil es **' + t.name + '**. Estos tres encajan:\n\n';
      t.projects.forEach(function (p, i) {
        s += '**' + (i + 1) + '. ' + p.title + '**\n' + p.desc.replace(/\{stack\}/g, projectStack(ctx, t)) + ' *(' + p.why + ')*\n\n';
      });
    } else {
      s += 'Según el perfil que elijas, empieza por uno de estos:\n\n';
      const picks = [D.TRACKS[0], D.TRACKS[1], D.TRACKS[2], D.TRACKS[3]];
      picks.forEach(function (t, i) {
        const p = { web: 'Una app sencilla con CRUD (tareas, gastos, reservas) publicada con demo.', qa: 'Un plan de pruebas de una app real con casos y errores documentados.', support: 'Un manual de 10 incidencias frecuentes con síntomas y solución.', data: 'Un análisis de datos públicos con 3 conclusiones y gráficos.' }[t.id];
        s += (i + 1) + '. **' + t.short + ':** ' + p + '\n';
      });
      s += '\nSube tu CV o dime tu perfil y te propongo tres proyectos concretos con tecnologías.\n\n';
    }
    s += '**Qué hace bueno a un proyecto junior**\n';
    s += '- Resuelve algo claro y se entiende para qué sirve.\n';
    s += '- Tiene un **README** con qué es, capturas, cómo se ejecuta y qué aprendiste.\n';
    s += '- Se puede **ver funcionando** (demo publicada) o al menos ver el código ordenado.\n';
    s += '- Puedes explicar cada parte: qué hiciste tú, qué buscaste, qué falló y cómo lo resolviste.\n\n';
    s += '**Cómo lo llevas al CV:** en el apartado «Proyectos», 2 o 3 líneas por proyecto: qué es, con qué lo hiciste y el enlace. Con eso ya cubres la experiencia que aún no tienes.';
    return s;
  }

  function tEntrevista(ctx) {
    const a = ctx.analysis;
    let s = '### Preparar una entrevista para tu primer empleo IT\n\n';
    s += '**Antes de la entrevista**\n';
    s += '- Investiga la empresa: qué hace, a quién vende, qué tecnologías usa y alguna noticia reciente. Con 15 minutos bien empleados basta.\n';
    s += '- Repasa tu CV y tus proyectos: te preguntarán por ellos.\n';
    s += '- Prepara tu presentación de 60 a 90 segundos: quién eres, qué has estudiado, qué sabes hacer y qué buscas.\n';
    s += '- Practica en voz alta, mejor con alguien o grabándote.\n\n';
    s += '**Las preguntas que más caen**\n';
    s += '1. **«Háblame de ti».** Formación + tecnologías + un proyecto + qué puesto buscas. No cuentes tu vida entera.\n';
    s += '2. **«¿Por qué IT / por qué este puesto?».** Conecta algo real tuyo (te gusta resolver problemas, construir cosas, entender sistemas) con las tareas del puesto.\n';
    s += '3. **«Cuéntame un proyecto».** Problema que resolvía, qué hiciste tú, tecnologías, resultado y qué aprendiste.\n';
    s += '4. **«Un reto o un error».** Usa el método STAR: Situación, Tarea, Acción, Resultado. Sin experiencia vale un proyecto o un trabajo de clase.\n';
    s += '5. **«Fortalezas y debilidades».** Fortaleza con un ejemplo real; debilidad verdadera y qué estás haciendo para mejorarla.\n';
    s += '6. **«¿Dónde te ves en 3 años?».** Aprender, asumir más responsabilidad y aportar al equipo. No hace falta prometer que serás jefe.\n\n';
    s += '**Si hay prueba técnica**\n';
    s += '- Piensa en voz alta y pregunta las dudas: quieren ver cómo razonas.\n';
    s += '- Empieza por una solución simple que funcione y mejórala después.\n';
    s += '- Aunque no termines, explica tu enfoque y qué habrías hecho con más tiempo.\n';
    s += '- Si es un reto de muchas horas y no remunerado, pregunta cuánto tiempo se espera y para qué se usará.\n\n';
    s += '**Preguntas para ellos** (elige 3): ¿qué tareas haría en los primeros meses?, ¿con quién trabajaría y qué mentoría hay?, ¿cómo es el proceso de selección?, ¿qué tecnologías usáis?, ¿cómo se organiza el equipo?\n\n';
    s += '**Al día siguiente** manda un mensaje breve de agradecimiento y, si no responden, haz un seguimiento educado pasado un tiempo razonable (unas 5-7 laborables).\n\n';
    if (a) {
      s += '**Para tu presentación:** empieza por «' + (a.education.line ? 'Tengo formación en ' + U.truncate(a.education.line, 70) : 'Estoy formándome en IT') + '» y sigue con ' + stackOf(ctx) + ' y uno de tus proyectos. Cierra diciendo que buscas tu primer empleo como ' + a.topTrack.role + '.\n\n';
    }
    s += '¿Quieres que practiquemos? Cuéntame una oferta o un puesto y te hago preguntas como si fuera el entrevistador.';
    return s;
  }

  function tSueldo() {
    return '### ¿Cuánto pedir en tu primer empleo?\n\n' +
      'Prefiero no darte una cifra concreta de memoria: cambia según ciudad, empresa, convenio y año, y un número inventado te puede dejar mal. Te doy el método, que vale más:\n\n' +
      '1. **Mira el convenio colectivo** que se aplica a la empresa o al sector (suele estar en la oferta o puedes preguntarlo). Ahí están las tablas salariales mínimas por categoría.\n' +
      '2. **Compara 3 o 4 ofertas parecidas** en portales de empleo y estudios salariales actualizados. Apunta el rango que se repite.\n' +
      '3. **Separa bruto de neto** y mira si es por 12 o 14 pagas. Pregunta siempre el salario bruto anual.\n' +
      '4. **Súmale lo que no es dinero:** formación, mentoría, teletrabajo, proyectos interesantes. En el primer empleo, aprender vale mucho.\n\n' +
      '**Si te preguntan «¿cuánto quieres cobrar?» y no tienes experiencia**, puedes responder así:\n\n' +
      '> «Al ser mi primer empleo, me gustaría conocer la banda que tenéis prevista para el puesto. Me interesa el proyecto y quiero asegurarme de que está alineada con el convenio y con el mercado.»\n\n' +
      '**Si insisten** en que des una cifra, da un **rango amplio** basado en tu investigación y di que es negociable. No des una cifra suelta sin contexto.\n\n' +
      '**Ojo con:**\n' +
      '- Ofertas de «salario según valía» sin cifra: pídela antes de hacer la prueba técnica.\n' +
      '- Prácticas o becas: aclara si están remuneradas, cuánto y qué tipo de acuerdo tienen.\n' +
      '- Nunca pagues tú por trabajar: si te piden dinero por formación, material o «gestión», desconfía.\n\n' +
      'Para cifras actualizadas, consulta el SMI vigente, tu convenio y fuentes como el INE o portales salariales. ¿Quieres que te ayude a preparar la respuesta para una entrevista concreta?';
  }

  function tSinExperiencia(ctx) {
    const a = ctx.analysis;
    let s = '### Cómo compensar la falta de experiencia\n\n';
    s += 'No tienes experiencia laboral, pero sí cosas que enseñar. Lo que mira un reclutador junior es: **formación, proyectos, actitud y capacidad de aprender**.\n\n';
    s += '1. **Proyectos personales.** Dos o tres bien terminados y explicados valen más que diez a medias. ' + (a ? 'Con tu perfil (' + a.topTrack.short + '), empieza por: ' + a.topTrack.projects[0].title.toLowerCase() + '.' : 'Pregúntame por proyectos y te propongo tres.') + '\n';
    s += '2. **Prácticas, formación dual o proyectos de clase.** Si estudias FP o universidad, pregunta por convenios de prácticas y formación dual. ' + (a && a.has.practices ? 'Ya mencionas prácticas: descríbelas con tareas concretas.' : 'Aunque sean pocas horas, cuentan como experiencia real.') + '\n';
    s += '3. **Trabajos de clase bien contados.** Un proyecto en equipo es experiencia: reparto de tareas, plazos, conflictos y resultado.\n';
    s += '4. **Habilidades que ya tienes de otros sitios.** Atención al cliente, organizar, explicar, resolver imprevistos, trabajar en equipo. Si has dado clases particulares, atendido en una tienda o ayudado en casa con gestiones, hay competencias transferibles.\n';
    s += '5. **Aprendizaje visible.** Cursos, certificados y, sobre todo, lo que has construido con ellos.\n\n';
    s += '**Lo que no debes hacer:** inventar experiencia, rellenar el CV con «Experiencia: ninguna» o enviar el mismo CV a todo.\n\n';
    s += '**Cómo se escribe en el CV:** cambia «Experiencia laboral» por «Prácticas y proyectos» (o «Proyectos»), y en cada uno pon qué hiciste, con qué herramientas y el enlace. En «Formación» incluye prácticas, trabajos fin de módulo y cursos relevantes.\n\n';
    s += 'Si quieres, súbeme tu CV y te digo exactamente qué apartados reforzar.';
    return s;
  }

  function tBuscar(ctx) {
    const a = ctx.analysis;
    let s = '### Dónde buscar tu primer empleo IT\n\n';
    s += '**Portales de empleo**\n';
    s += '- Generales: InfoJobs, LinkedIn Empleo, Indeed, Infoempleo.\n';
    s += '- Específicos de tecnología: Tecnoempleo y los portales de las propias empresas y consultoras IT.\n';
    s += '- Bolsas de tu centro: instituto, FP, universidad, antiguos alumnos. Muchas ofertas junior se mueven ahí antes de publicarse.\n';
    s += '- Empleo público y programas de empleo juvenil de tu comunidad autónoma o del SEPE.\n\n';
    s += '**Empresas donde mirar**\n';
    s += '- Consultoras IT y empresas de software: suelen contratar juniors por lotes y ofrecen formación.\n';
    s += '- Departamentos de informática de empresas que no son tecnológicas (banca, seguros, sanidad, industria, retail).\n';
    s += '- Startups y pymes: menos estructura, más aprendizaje si tienes un buen mentor.\n\n';
    s += '**Cómo buscar mejor**\n';
    s += '- Usa filtros como «junior», «sin experiencia», «prácticas», «formación dual», «primer empleo».\n';
    s += '- Activa alertas diarias con esas palabras.\n';
    s += '- Cuida LinkedIn: titular claro y «Abierto a oportunidades».\n';
    s += '- Pide a profesores, exalumnos y conocidos que sepan que buscas. La mayoría de los primerizos entran por alguien que les avisa.\n\n';
    s += '**Prioriza** las ofertas que piden lo que tienes y sé selectivo con las que piden 3 años o experiencia no remunerada. Aplicar a todo sin filtro desgasta y casi nunca funciona.\n\n';
    if (a) s += 'Con tu perfil (**' + a.topTrack.name + '**), busca sobre todo: ' + a.topTrack.roles.join(', ') + '.\n\n';
    s += 'Cuando tengas una oferta que te interese, **súbeme una foto o el texto** y te digo si encaja contigo y qué destacar.';
    return s;
  }

  function tEstudios() {
    return '### ¿Necesito estudiar algo más para mi primer empleo IT?\n\n' +
      'No hay un único camino. Lo que de verdad importa es que puedas **demostrar** que sabes hacer algo. Dicho esto:\n\n' +
      '- **FP (DAM, DAW, ASIR, SMR y similares):** muy práctico y bien valorado para desarrollo, sistemas y soporte. Muchos centros tienen convenios de prácticas, que son tu mejor puerta de entrada.\n' +
      '- **Grado universitario:** útil a medio plazo y para algunas empresas grandes, pero no es obligatorio para empezar ni para todos los puestos.\n' +
      '- **Bootcamps:** pueden funcionar si el programa es serio, tiene proyectos reales y te ayuda con la empleabilidad. Desconfía de promesas de trabajo garantizado y de precios altos sin información clara.\n' +
      '- **Autoformación + proyectos:** es la vía más barata y demuestra iniciativa, pero exige disciplina y un portfolio muy cuidado.\n\n' +
      '**Mi consejo:** si ya estás estudiando o acabas de terminar, aprovéchalo al máximo (prácticas, proyectos, contactos) en lugar de acumular títulos. Si vienes de otro sector, empieza por una base sólida y proyectos; añade formación reglada si el mercado al que quieres entrar te lo pide.\n\n' +
      'Cuidado con cursos caros que prometen trabajo: pregunta por tasas reales de empleo, pide hablar con exalumnos y empieza por opciones gratuitas o baratas antes de pagar.';
  }

  function tIngles() {
    return '### Inglés en tu primer empleo IT\n\n' +
      'El inglés no es obligatorio para todos los puestos, pero aparece en muchísimas ofertas: documentación, herramientas, clientes internacionales y equipos repartidos.\n\n' +
      '- **En el CV:** pon tu nivel real (A2, B1, B2…) aunque no tengas título. Si tienes certificado, añádelo. No infles el nivel: te lo pueden comprobar en la entrevista.\n' +
      '- **Si tu nivel es bajo:** no te bloquees. Puedes trabajar en IT con un B1 leyendo documentación técnica con ayuda. Dedica 15 minutos al día a leer README y documentación técnica, ver vídeos y practicar con herramientas reales.\n' +
      '- **En la entrevista:** si te preguntan, sé honesto: «Leo documentación técnica con apoyo y estoy mejorando mi expresión oral». Añade lo que estás haciendo para mejorar.\n' +
      '- **Prioriza:** inglés técnico de tu perfil (nombres de tecnologías, mensajes de error, documentación) antes que gramática avanzada.\n\n' +
      'No dejes de aplicar a ofertas por el inglés si el resto encaja: muchas empresas lo piden como «deseable» o lo compensan con otras cosas.';
  }

  function tLinkedin(ctx) {
    const a = ctx.analysis;
    let s = '### Tu LinkedIn para buscar tu primer empleo\n\n';
    s += 'Un perfil sencillo y completo marca la diferencia. Revisa estos puntos:\n\n';
    s += '- **Titular:** qué eres y qué buscas. Ejemplo: «Desarrolladora web junior | React · JavaScript | Buscando primer empleo». ' + (a ? 'Para ti: «' + a.topTrack.role + ' | ' + a.topTrack.matched.slice(0, 3).join(' · ') + '».' : '') + '\n';
    s += '- **Acerca de:** 4 o 5 líneas: formación, tecnologías, proyectos y qué puesto buscas. Primera persona, sin cursilerías.\n';
    s += '- **Destacados:** enlaces a tus proyectos de GitHub, demos o portfolio.\n';
    s += '- **Experiencia:** si no tienes, deja prácticas, proyectos o colaboraciones; no hace falta inventar nada.\n';
    s += '- **Formación y cursos:** con centro, fechas y lo relevante.\n';
    s += '- **Habilidades:** las de tu perfil y las que piden las ofertas que sigues.\n';
    s += '- **Foto y fondo:** foto correcta y fondo neutro o de tu ciudad; nada de fotos de fiesta.\n';
    s += '- **URL personalizada:** linkedin.com/in/tu-nombre.\n';
    s += '- **Red:** conecta con compañeros, profesores y empresas que te interesen; sigue a reclutadores del sector y comenta con criterio.\n\n';
    s += 'Y lo más importante: **pon el enlace en tu CV** y activa que los reclutadores puedan ver que buscas empleo.';
    return s;
  }

  function tMiedo(ctx) {
    let s = '### Cuando parece que no avanzas\n\n';
    s += 'Es normal sentirse así. Buscar el primer empleo es un proceso con muchos «no» y es fácil confundir «no encajo en esta oferta» con «no valgo». No es lo mismo.\n\n';
    s += 'Algunas cosas que ayudan de verdad:\n\n';
    s += '- **Cambia el foco:** no puedes controlar que te contesten, pero sí cuántas candidaturas bien hechas envías, cómo de claro es tu CV y cómo practicas las entrevistas. Céntrate en eso.\n';
    s += '- **Pide feedback** cuando te rechacen en una fase avanzada: «¿Qué podría mejorar para próximas oportunidades?». No siempre contestan, pero cuando lo hacen vale oro.\n';
    s += '- **Revisa el embudo:** si no abres puertas, suele ser el CV o el enfoque de las ofertas. Si pasas entrevistas y no avanzas, suele ser la parte de comunicación o la prueba técnica. Dime en qué punto estás y lo miramos.\n';
    s += '- **Reduce el ruido:** mejor 5 candidaturas adaptadas por semana que 50 genéricas.\n';
    s += '- **Rutina y apoyo:** habla con compañeros, profesores o gente que ya trabaja. Compartir el proceso quita peso.\n';
    s += '- **Celebra lo pequeño:** primer proyecto terminado, primer mensaje a un reclutador, primera entrevista. Son pasos reales.\n\n';
    if (ctx.cv && ctx.cv.analysis) s += 'Tu CV ya tiene una base (' + ctx.cv.analysis.score + '/100) y un perfil claro: **' + ctx.cv.analysis.topTrack.name + '**. No partes de cero.\n\n';
    s += 'Si quieres, cuéntame cuántas ofertas has enviado, en qué fase te quedas y qué te han dicho. Vamos paso a paso.';
    return s;
  }

  function tSeguimiento() {
    return '### Seguimiento después de aplicar o de una entrevista\n\n' +
      '**Después de una entrevista**, envía un mensaje breve de agradecimiento al día siguiente (o en las primeras 24 horas). Plantilla:\n\n' +
      FENCE + '\nHola, [nombre]:\n\nGracias por el tiempo de hoy. Me ha gustado conocer [algo concreto de la conversación] y sigo muy interesado/a en el puesto de [puesto]. Quedo a vuestra disposición para lo que necesitéis.\n\nUn saludo,\n[Tu nombre]\n' + FENCE + '\n\n' +
      '**Si no te responden** después de una candidatura o entrevista, espera un tiempo razonable (por ejemplo, 5 a 7 días laborables) y escribe una vez:\n\n' +
      FENCE + '\nHola, [nombre]:\n\nTe escribo para saber si tenéis novedades sobre mi candidatura a [puesto]. Sigo muy interesado/a y encantado/a de ampliar cualquier información.\n\nGracias y un saludo,\n[Tu nombre]\n' + FENCE + '\n\n' +
      '**Reglas prácticas:**\n' +
      '- Un mensaje educado y breve. Si no contestan, no insistas más de una vez por la misma candidatura.\n' +
      '- Si te dicen que el proceso sigue abierto, pregunta por los siguientes pasos y fechas aproximadas.\n' +
      '- Mientras esperas, sigue aplicando y preparando entrevistas: el proceso no se para.\n\n' +
      'Nota: cada empresa tiene sus tiempos y no hay un plazo legal único que puedas exigir; guíate por lo que te hayan dicho y por el sentido común.';
  }

  function tAgradecer(ctx) {
    const next = {
      cv: '¿Quieres que te ayude a reescribir el perfil o algún proyecto de tu CV?',
      proyectos: '¿Te preparo el README de uno de los proyectos?',
      entrevista: '¿Practicamos una entrevista? Dime el puesto y empiezo a preguntarte.',
      sueldo: '¿Preparamos tu respuesta para una oferta o entrevista concreta?',
      oferta: '¿Subes la foto de una oferta para analizarla?',
      encaje: '¿Te redacto el mensaje al reclutador?',
      mensaje: '¿Quieres que lo adapte a una oferta concreta?',
      empezar: '¿Empezamos por el CV o por el itinerario?',
      perfiles: '¿Quieres que te diga qué proyectos encajan con el perfil que te interese?'
    }[ctx.lastTopic] || '¿Seguimos con el siguiente paso?';
    return '¡De nada! ' + next;
  }

  function tDespedida() {
    return '¡Mucho ánimo con la búsqueda! Recuerda que tienes tu **itinerario** y tu **historial** guardados en este navegador. Cuando quieras seguir, aquí estoy.';
  }

  function tAyuda(ctx) {
    return '### En qué puedo ayudarte\n\n' +
      '- **Empezar:** plan paso a paso para tu primer empleo.\n' +
      '- **Perfiles:** qué puestos junior existen y cuál encaja contigo.\n' +
      '- **CV:** diagnóstico de tu CV, carencias y cómo reescribirlo.\n' +
      '- **Proyectos:** qué hacer para demostrar lo que sabes.\n' +
      '- **Buscar y aplicar:** dónde buscar ofertas, cómo responder a una oferta o a un reclutador.\n' +
      '- **Ofertas:** súbeme una foto o el texto de una oferta y te digo si encaja contigo, qué destacar, qué preguntar y te redacto el mensaje o la carta.\n' +
      '- **Entrevistas:** preguntas típicas, prueba técnica y qué preguntar tú.\n' +
      '- **Sueldo:** cómo responder cuando no tienes experiencia.\n' +
      '- **Ánimo y método:** qué hacer cuando no llegan respuestas.\n\n' +
      (ctx.analysis ? 'Ya tengo tu CV cargado, así que adapto las respuestas a tu perfil (' + ctx.analysis.topTrack.name + ').' : 'Si subes tu CV en **Mi CV**, adapto todo a tu perfil.') + ' ¿Qué te apetece mirar?';
  }

  function tSaludo(ctx) {
    if (ctx.analysis) {
      return '¡Hola de nuevo! Tengo tu CV cargado (' + ctx.analysis.score + '/100, perfil **' + ctx.analysis.topTrack.short + '**). ¿Seguimos con el CV, con proyectos o con una oferta que hayas visto?';
    }
    return '¡Hola! Me alegra que estés aquí. ¿Te cuento por dónde empezar o prefieres contarme tu situación (estudios, perfil, si buscas prácticas…)?';
  }

  /* ------------------------------------------------------------------ *
   * Ofertas: encaje, mensaje y carta                                    *
   * ------------------------------------------------------------------ */
  function offerHeader(o) {
    const parts = [];
    if (o.company) parts.push(o.company);
    parts.push(o.modality);
    parts.push(o.contract);
    return '**' + (o.title || 'Oferta') + '**' + (o.company ? ' · ' + o.company : '') + '\n' + parts.join(' · ');
  }

  function tEncaje(ctx) {
    const o = ctx.offer;
    if (!o) {
      return '### ¿Me conviene esta oferta?\n\nTodavía no tengo ninguna oferta en esta conversación. **Sube una foto o captura de la oferta** con el botón de la cámara, o pega el texto aquí, y la analizo.\n\n' +
        'Mientras tanto, para decidir si te conviene una oferta junior, mírala con estas preguntas:\n\n' +
        '1. **¿Pide experiencia que no tengo?** Si pide hasta 1 año o «junior», adelante. Si pide 3 años, no es tu objetivo principal.\n' +
        '2. **¿Cuántos requisitos cumplo?** Con la mitad o más, aplica. Si cumples menos de un tercio, probablemente no merezca la pena el esfuerzo.\n' +
        '3. **¿Dice el salario y el contrato?** Si no, es una buena pregunta para la primera conversación.\n' +
        '4. **¿Hay mentoría o formación?** En tu primer empleo, importa mucho.\n' +
        '5. **¿Hay señales raras?** Prácticas no remuneradas, pruebas larguísimas, «salario según valía» sin más datos o peticiones de dinero.\n\n' +
        'Sube la foto y te doy una respuesta concreta con tu CV.';
    }
    const m = o.match;
    let s = '### ¿Encaja esta oferta contigo?\n\n';
    s += offerHeader(o) + '\n';
    s += 'Experiencia que pide: ' + o.experience + '\n\n';
    if (!m.hasCv) {
      s += '**Aún no puedo calcular el encaje real porque no tengo tu CV.** Súbelo en la pestaña **Mi CV** y pulsa «Analizar oferta» otra vez, o sube de nuevo la imagen.\n\n';
      s += '**Lo que pide la oferta:** ' + (m.required.length ? m.required.join(', ') : 'no se identifican requisitos técnicos claros') + '.\n\n';
      return s;
    }
    s += '**' + m.verdict + ' · ' + m.score + '/100**\n\n> ' + m.verdictText + '\n\n';
    if (m.matched.length) s += '- **Coincide con tu CV:** ' + m.matched.join(', ') + '.\n';
    if (m.missing.length) s += '- **No aparece en tu CV:** ' + m.missing.join(', ') + '.\n';
    if (!m.required.length) s += '- No he identificado requisitos técnicos concretos; el encaje se estima por el tipo de perfil.\n';
    s += '\n**Qué destacar en tu candidatura**\n';
    if (m.evidence.length) {
      m.evidence.slice(0, 4).forEach(function (e) {
        s += '- **' + e.skill + '**: ' + (e.line ? 'ya lo mencionas en «' + e.line + '». Adáptalo para que se vea en las dos primeras líneas de tu perfil.' : 'ponlo en el perfil y en un proyecto.') + '\n';
      });
    } else {
      s += '- Tu formación y tus proyectos: explica en 2 líneas qué hiciste y con qué tecnologías.\n';
    }
    s += '\n**Puntos a aclarar antes de seguir**\n';
    o.watchouts.slice(0, 2).forEach(function (w) { s += '- ' + w + '\n'; });
    s += '\n**Buenas preguntas para el reclutador**\n';
    o.questions.slice(0, 3).forEach(function (q) { s += '- ' + q + '\n'; });
    s += '\n¿Quieres que te redacte un **mensaje al reclutador** o una **carta breve** para esta oferta? Dímelo y lo preparo con tus datos. En la pestaña **Ofertas** tienes el análisis completo.';
    return s;
  }

  function genericRecruiterMessage(ctx) {
    const a = ctx.analysis;
    const skills = a ? stackOf(ctx) : '[2 o 3 tecnologías que domines]';
    const role = a ? a.topTrack.role : '[puesto al que aspiras]';
    return 'Hola, [nombre del reclutador]:\n\n' +
      'Me llamo [tu nombre] y te escribo por la oferta de ' + role + '. ' +
      (a ? 'He visto que pedís [requisitos de la oferta] y ' + skills + ' es justo lo que he trabajado en mis proyectos. ' : 'Me interesa empezar mi carrera en IT y estoy formándome en ' + skills + '. ') +
      'Me gustaría que conocieras mi CV y algunos de mis proyectos. Tengo disponibilidad [tu disponibilidad real].\n\n' +
      '¿Te encaja que te envíe más información?\n\nGracias y un saludo,\n[Tu nombre]';
  }

  function genericCoverLetter(ctx) {
    const a = ctx.analysis;
    const role = a ? a.topTrack.role : '[puesto]';
    return 'Asunto: Candidatura a ' + role + ' — [Tu nombre]\n\n' +
      'Hola, equipo de selección:\n\n' +
      'Me dirijo a vosotros para presentar mi candidatura a la oferta de ' + role + '. Quiero empezar mi carrera en el sector IT y este puesto encaja con lo que estoy aprendiendo' + (a ? ' (' + stackOf(ctx) + ')' : '') + '.\n\n' +
      (a && a.education.line ? 'Tengo formación en ' + a.education.line + '. ' : 'Tengo formación en [tu formación]. ') +
      'En mis proyectos he trabajado con ' + (a ? stackOf(ctx) : '[tus tecnologías]') + ' y [menciona un logro concreto y verdadero].\n\n' +
      'Me encantaría mostraros mi trabajo en una entrevista y saber más sobre el puesto y cómo acompañáis a los perfiles junior. Estoy disponible para [tu disponibilidad].\n\n' +
      'Gracias por tu tiempo.\n\nUn saludo,\n[Tu nombre]\n[teléfono] · [email] · [GitHub / LinkedIn]';
  }

  function tMensaje(ctx) {
    const o = ctx.offer;
    const wantsLetter = /carta|motivacion|presentacion/.test(ctx.normalized);
    if (o) {
      const d = o.drafts;
      let s = '### ' + (wantsLetter ? 'Carta breve' : 'Mensaje al reclutador') + ' para esta oferta\n\n';
      s += offerHeader(o) + '\n\n';
      if (o.match && o.match.hasCv === false) {
        s += '> Me falta tu CV para personalizarlo con tus habilidades. Sube tu CV y vuelve a analizar la oferta para un texto hecho a tu medida.\n\n';
      }
      s += FENCE + '\n' + (wantsLetter ? d.coverLetter : d.recruiterMessage) + '\n' + FENCE + '\n\n';
      s += '**Antes de enviarlo:**\n';
      s += '- Rellena los corchetes con datos **reales**. No inventes experiencia ni tecnologías.\n';
      s += '- Si conoces el nombre de la persona, úsalo; si no, deja un saludo general.\n';
      s += '- Si la oferta pide carta y no mensaje, envía la carta como PDF o en el cuerpo del correo con el asunto indicado.\n';
      if (o.match && o.match.missing && o.match.missing.length) {
        s += '- En la carta se menciona lo que te falta (' + o.match.missing.slice(0, 2).join(', ') + '). Si tienes alguna base, dilo; si no, muestra tu plan para aprenderlo.\n';
      }
      s += '- Relee en voz alta: si suena a plantilla, cambia una frase por algo tuyo y concreto.\n\n';
      s += 'La ' + (wantsLetter ? 'otra versión (mensaje breve)' : 'carta breve') + ' está en la pestaña **Ofertas**, junto al análisis completo. ¿Quieres ajustar algo?';
      return s;
    }
    if (wantsLetter) {
      return '### Carta breve para una oferta\n\n' + FENCE + '\n' + genericCoverLetter(ctx) + '\n' + FENCE + '\n\n' +
        '**Cómo adaptarla a cada oferta:** cambia el puesto, menciona 2 requisitos que sí cumplas y añade un logro concreto y verdadero. Si no tienes experiencia, apóyate en proyectos y formación.\n\n' +
        'Si me subes la **foto de la oferta**, te la redacto ya personalizada.';
    }
    return '### Mensaje breve al reclutador\n\n' + FENCE + '\n' + genericRecruiterMessage(ctx) + '\n' + FENCE + '\n\n' +
      '**Por qué funciona:** es corto, dice por qué escribes, conecta con lo que piden y pide el siguiente paso. Rellena los corchetes con datos reales y no infles nada.\n\n' +
      'Si me subes la **foto de la oferta**, te lo adapto a ese puesto concreto y con tus habilidades.';
  }

  function tOferta(ctx) {
    const o = ctx.offer;
    if (o) {
      // Si hay oferta en contexto, damos el análisis + siguiente paso
      const m = o.match;
      let s = '### Sobre esta oferta\n\n' + offerHeader(o) + '\n\n';
      if (m.hasCv) {
        s += '**' + m.verdict + ' · ' + m.score + '/100.** ' + m.verdictText + '\n\n';
        if (m.matched.length) s += '- **Destaca:** ' + m.matched.join(', ') + '.\n';
        if (m.missing.length) s += '- **Te falta:** ' + m.missing.join(', ') + '.\n';
      } else {
        s += 'Sube tu CV en **Mi CV** para ver el encaje real. Mientras tanto, esto es lo que pide: ' + (m.required.length ? m.required.join(', ') : 'sin requisitos técnicos claros') + '.\n';
      }
      s += '\nPuedes pedirme:\n- «¿Encaja conmigo?» para el detalle del encaje.\n- «Redacta un mensaje al reclutador» o «Redacta una carta breve».\n- «¿Qué preguntas hago?» y te doy preguntas concretas.\n\nEn la pestaña **Ofertas** tienes todo el análisis con botones para copiar.';
      return s;
    }
    return '### Cómo responder a una oferta\n\n' +
      '**1. Antes de escribir, comprueba el encaje.** ¿Cumples al menos la mitad de los requisitos? ¿El puesto es junior o pide experiencia que no tienes? Si me subes una foto de la oferta, lo miro contigo.\n\n' +
      '**2. Adapta el CV en 5 minutos.** Cambia el titular y las tres primeras habilidades para que coincidan con las palabras clave de la oferta, siempre que sea verdad.\n\n' +
      '**3. Escribe un mensaje corto.** Si aplicas por email o LinkedIn, este esquema funciona:\n\n' +
      FENCE + '\n' + genericRecruiterMessage(ctx) + '\n' + FENCE + '\n\n' +
      '**4. Si piden carta**, usa el mismo hilo: por qué te interesa el puesto, qué puedes aportar ya (formación y proyectos) y qué te gustaría aprender. No repitas el CV entero.\n\n' +
      '**5. Registra la candidatura** (empresa, puesto, fecha y enlace) para poder hacer seguimiento.\n\n' +
      'Si me subes la **foto o captura de la oferta**, te digo si encaja contigo, qué destacar, qué preguntar y te redacto el mensaje o la carta con tus datos.';
  }

  /* ------------------------------------------------------------------ *
   * Respuesta genérica                                                  *
   * ------------------------------------------------------------------ */
  function tFallback(ctx) {
    return 'No estoy seguro de haberte entendido, pero seguro que puedo ayudarte. Puedes preguntarme por:\n\n' +
      '- **por dónde empezar** y qué perfiles junior existen,\n' +
      '- cómo **mejorar tu CV** (o súbelo en la pestaña Mi CV),\n' +
      '- qué **proyectos** hacer,\n' +
      '- cómo **buscar y aplicar** a ofertas,\n' +
      '- cómo preparar una **entrevista** o qué pedir de **sueldo**,\n' +
      '- o subir una **foto de una oferta** para analizarla.\n\n' +
      'Cuéntame un poco tu situación (qué has estudiado, qué te gusta y en qué punto estás) y te doy una respuesta más concreta.' + (ctx.analysis ? '\n\nTengo tu CV cargado, así que puedo personalizarlo.' : '');
  }

  /* ------------------------------------------------------------------ *
   * Segundas respuestas ("cuéntame más")                                 *
   * ------------------------------------------------------------------ */
  const FOLLOWUPS = {
    empezar: '### Plan de 7 días para arrancar\n\n- **Día 1:** elige un perfil junior y escribe en una nota por qué te interesa.\n- **Día 2:** revisa tu CV con el diagnóstico de PrimerCurro y corrige lo más urgente.\n- **Día 3:** crea o actualiza tu GitHub y tu LinkedIn.\n- **Día 4 y 5:** empieza el primer proyecto. Hoy solo la estructura y una función que funcione.\n- **Día 6:** termina el proyecto, escribe el README y publícalo.\n- **Día 7:** busca 5 ofertas junior y analiza una con PrimerCurro. Descansa también: la búsqueda es un maratón, no un sprint.',
    proyectos: '### Cómo documentar y publicar tu proyecto\n\nUn README decente marca la diferencia:\n\n' + FENCE + '\n# Nombre del proyecto\n\nUna frase sobre qué hace y para quién.\n\n## Capturas\n(una o dos imágenes de la app funcionando)\n\n## Tecnologías\n- React, JavaScript, CSS...\n\n## Cómo ejecutarlo\n1. Clona el repositorio\n2. Instala dependencias\n3. Arranca el proyecto\n\n## Qué aprendí / retos\nQué problema tuviste y cómo lo resolviste.\n' + FENCE + '\n\n**Para publicar la demo gratis:** GitHub Pages si es una web estática, Netlify o Vercel si tiene build. **Para el repositorio:** commits pequeños con mensajes claros y sin subir contraseñas ni claves.\n\nUn proyecto con README, demo y enlace en el CV vale por tres proyectos sin documentar.',
    entrevista: '### «Háblame de ti»: guion de 90 segundos\n\n1. **Quién eres y qué has estudiado** (15 s). «Soy [nombre] y acabo de terminar [titulación] en [centro].»\n2. **Qué sabes hacer** (25 s). «Trabajo sobre todo con [tecnologías] y he hecho [número] proyectos, por ejemplo [nombre].»\n3. **Un logro concreto** (30 s). «En ese proyecto me encargué de [tarea] y conseguí [resultado honesto].»\n4. **Qué buscas** (20 s). «Busco mi primer empleo como [puesto] donde pueda aportar y seguir aprendiendo con un equipo.»\n\nNo hace falta memorizar palabra por palabra: ensaya la estructura y habla natural. Si te bloqueas, respira y vuelve a «qué sabes hacer».\n\n**Simulacro:** dime el puesto y te hago las preguntas una a una.',
    sueldo: '### Si insisten en que des una cifra\n\nPuedes usar esta fórmula: **rango + fuente + flexibilidad**.\n\n> «Según lo que he visto en ofertas parecidas y en el convenio del sector, había pensado en un rango de [mínimo] a [máximo] brutos al año, siempre según la jornada y las responsabilidades. Estoy abierto/a a hablarlo porque lo que más me importa es el proyecto y aprender.»\n\nClaves:\n- El mínimo debe ser una cifra que aceptarías de verdad.\n- El máximo, realista para el puesto y tu experiencia.\n- Si no has tenido tiempo de investigar, dilo: «Preferiría conocer vuestra banda para el puesto; ¿me la podéis indicar?». Pedir información no te descalifica.\n- En prácticas, confirma si hay bolsa o ayuda y si está prevista en tu plan formativo.\n- No prometas quedarte por un sueldo que no te da para vivir solo por ser tu primer empleo.',
    cv: '### Errores que veo casi siempre en CVs de juniors\n\n1. **Perfil genérico:** «persona proactiva con ganas de aprender». Cámbialo por formación + tecnologías + puesto objetivo.\n2. **Proyectos sin explicar:** solo el nombre. Añade qué resuelven, con qué y el enlace.\n3. **Montón de tecnologías** que no puedes defender. Deja las que has usado de verdad.\n4. **Sin enlaces:** GitHub, demo o LinkedIn. Si no están, el reclutador no puede comprobar nada.\n5. **Formatos raros:** columnas, tablas, gráficos de nivel inventados. Una columna, PDF y texto seleccionable.\n6. **Faltas y mayúsculas:** pasa el corrector y pon un nombre de archivo serio (Nombre_Apellido_CV.pdf).\n7. **Fotos y datos personales innecesarios:** DNI, fecha de nacimiento, estado civil… fuera.\n\nCorrige estos siete y tu CV sube de nivel aunque no tengas experiencia.',
    perfiles: '### Cómo saber qué perfil te gusta\n\nDedica dos semanas a probar sin compromiso:\n\n1. **Semana 1:** mira tres vídeos o tutoriales de 20 minutos de perfiles distintos (por ejemplo, desarrollo web, QA y soporte) y haz una práctica mínima de cada uno.\n2. **Semana 2:** elige las dos que más te hayan enganchado y haz una mini práctica cada día.\n\nAl final escribe tres cosas: qué tarea no te pesó hacer, qué te costó menos aprender y qué te gustó ver terminado. Con eso, elige un perfil para tus primeros proyectos. No hace falta acertar para toda la vida: solo empezar.',
    mensaje: '### Después de enviar el mensaje\n\n- Espera un tiempo razonable antes de insistir (por ejemplo, 5 a 7 días laborables si nadie te contesta).\n- Si no responde el reclutador, prueba por otro canal o a otra persona del equipo, siempre con educación y sin repetir el mismo mensaje en masa.\n- Si consigues hablar, apunta la fecha, lo que te dijeron y el siguiente paso.\n- Sigue buscando: una candidatura no debe paralizar las demás.\n\n¿Quieres que te redacte el mensaje de seguimiento?'
  };

  function tFollowUp(ctx, topic) {
    if (FOLLOWUPS[topic]) return FOLLOWUPS[topic];
    if (tAgradecer && topic === 'ayuda') return tAyuda(ctx);
    return 'Claro, ¿en qué parte quieres que profundice? Si me dices el tema (CV, proyectos, entrevista, oferta, sueldo…), entro en detalle.';
  }

  /* ------------------------------------------------------------------ *
   * API pública                                                         *
   * ------------------------------------------------------------------ */
  function respond(input) {
    const text = String(input.text || '').trim();
    const ctx = {
      cv: input.cv || null,
      analysis: input.cv && input.cv.analysis ? input.cv.analysis : null,
      offer: input.offer || null,
      lastTopic: input.lastTopic || null,
      normalized: U.norm(text)
    };
    const det = detectIntent(text);
    ctx.normalized = det.normalized;

    // Seguimiento de la conversación: "cuéntame más", "sí"...
    const wantsMore = /^(y |mas\b|cuentame mas|amplia|sigue|continua|profundiza|otro\b|ejemplo|y luego|y despues|explicame mas|mas detalles|detalla|dame mas)/.test(ctx.normalized);
    const affirmative = /^(si|sí|vale|claro|de acuerdo|perfecto|venga|adelante)\b/.test(ctx.normalized) && det.words <= 4;

    let topic = det.id;
    if ((wantsMore || affirmative) && ctx.lastTopic && (!topic || det.score < 6)) {
      if (affirmative && ctx.lastTopic === 'cv' && ctx.analysis) {
        return { topic: 'cv', text: tCvRewrite(ctx), suggestions: suggestionsFor('cv', ctx) };
      }
      if (wantsMore) {
        return { topic: ctx.lastTopic, text: tFollowUp(ctx, ctx.lastTopic), suggestions: suggestionsFor(ctx.lastTopic, ctx) };
      }
    }

    // Una oferta concreta en el contexto manda si el mensaje trata de ella
    if (ctx.offer && (topic === 'encaje' || topic === 'mensaje' || topic === 'oferta')) {
      const fn = topic === 'encaje' ? tEncaje : topic === 'mensaje' ? tMensaje : tOferta;
      return { topic: topic, text: fn(ctx), suggestions: suggestionsFor(topic, ctx) };
    }
    if (ctx.offer && topic === 'entrevista') {
      return { topic: 'entrevista', text: tEntrevista(ctx), suggestions: suggestionsFor('entrevista', ctx) };
    }

    if (!topic) {
      if (ctx.offer && /(pregunta|preguntar|aclarar)/.test(ctx.normalized)) {
        let s = '### Preguntas para hacer con esta oferta\n\n';
        ctx.offer.questions.forEach(function (q) { s += '- ' + q + '\n'; });
        return { topic: 'encaje', text: s, suggestions: suggestionsFor('encaje', ctx) };
      }
      return { topic: 'fallback', text: tFallback(ctx), suggestions: quickSuggestions(ctx) };
    }

    const fn = {
      empezar: tEmpezar, perfiles: tPerfiles, cv: tCv, proyectos: tProyectos, entrevista: tEntrevista,
      sueldo: tSueldo, sinExperiencia: tSinExperiencia, buscar: tBuscar, estudios: tEstudios, ingles: tIngles,
      linkedin: tLinkedin, miedo: tMiedo, seguimiento: tSeguimiento, agradecer: tAgradecer, despedida: tDespedida,
      ayuda: tAyuda, saludo: tSaludo, oferta: tOferta, encaje: tEncaje, mensaje: tMensaje
    }[topic] || tFallback;
    return { topic: topic, text: fn(ctx), suggestions: suggestionsFor(topic, ctx) };
  }

  PC.engine = { welcome: welcome, respond: respond, quickSuggestions: quickSuggestions, detectIntent: detectIntent };
})();
