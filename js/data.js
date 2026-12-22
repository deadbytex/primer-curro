/* PrimerCurro · datos: catálogo de habilidades, perfiles junior, itinerario y ejemplos */
(function () {
  'use strict';
  window.PC = window.PC || {};
  const U = PC.utils;

  /* ------------------------------------------------------------------ *
   * Catálogo de habilidades. Las etiquetas se usan en el CV, en las    *
   * ofertas y para orientar el perfil.                                  *
   * ------------------------------------------------------------------ */
  const SKILLS = [
    // Desarrollo web y software
    { group: 'web', label: 'HTML', terms: ['html', 'html5'] },
    { group: 'web', label: 'CSS', terms: ['css', 'css3'] },
    { group: 'web', label: 'JavaScript', terms: ['javascript', 'ecmascript'] },
    { group: 'web', label: 'TypeScript', terms: ['typescript'] },
    { group: 'web', label: 'React', terms: ['react', 'react.js', 'reactjs'] },
    { group: 'web', label: 'Angular', terms: ['angular', 'angularjs'] },
    { group: 'web', label: 'Vue', terms: ['vue', 'vue.js', 'vuejs'] },
    { group: 'web', label: 'Next.js', terms: ['next.js', 'nextjs'] },
    { group: 'web', label: 'Node.js', terms: ['node.js', 'nodejs', 'node'] },
    { group: 'web', label: 'Express', terms: ['express', 'express.js', 'expressjs'] },
    { group: 'web', label: 'PHP', terms: ['php'] },
    { group: 'web', label: 'Laravel', terms: ['laravel'] },
    { group: 'web', label: 'Symfony', terms: ['symfony'] },
    { group: 'web', label: 'Java', terms: ['java'] },
    { group: 'web', label: 'Spring Boot', terms: ['spring boot', 'spring'] },
    { group: 'web', label: 'Python', terms: ['python'] },
    { group: 'web', label: 'Django', terms: ['django'] },
    { group: 'web', label: 'Flask', terms: ['flask'] },
    { group: 'web', label: 'FastAPI', terms: ['fastapi'] },
    { group: 'web', label: 'C#', terms: ['c#', 'csharp', 'c sharp'] },
    { group: 'web', label: '.NET', terms: ['.net', 'asp.net', '.net core'] },
    { group: 'web', label: 'Kotlin', terms: ['kotlin'] },
    { group: 'web', label: 'Swift', terms: ['swift'] },
    { group: 'web', label: 'Flutter', terms: ['flutter', 'dart'] },
    { group: 'web', label: 'React Native', terms: ['react native'] },
    { group: 'web', label: 'Android', terms: ['android'] },
    { group: 'web', label: 'iOS', terms: ['ios', 'swiftui', 'uikit'] },
    { group: 'web', label: 'SQL', terms: ['sql'] },
    { group: 'web', label: 'MySQL', terms: ['mysql', 'mariadb'] },
    { group: 'web', label: 'PostgreSQL', terms: ['postgresql', 'postgres'] },
    { group: 'web', label: 'MongoDB', terms: ['mongodb', 'mongo'] },
    { group: 'web', label: 'Git', terms: ['git'] },
    { group: 'web', label: 'GitHub', terms: ['github'] },
    { group: 'web', label: 'Docker', terms: ['docker'] },
    { group: 'web', label: 'API REST', terms: ['api rest', 'apis rest', 'rest api', 'api', 'apis'] },
    { group: 'web', label: 'Bootstrap', terms: ['bootstrap'] },
    { group: 'web', label: 'Tailwind', terms: ['tailwind', 'tailwindcss'] },
    { group: 'web', label: 'Sass', terms: ['sass', 'scss'] },
    { group: 'web', label: 'WordPress', terms: ['wordpress', 'woocommerce'] },
    { group: 'web', label: 'Figma', terms: ['figma'] },
    { group: 'web', label: 'Jest', terms: ['jest', 'vitest'] },
    { group: 'web', label: 'Scrum', terms: ['scrum', 'agile', 'agil', 'kanban'] },
    { group: 'web', label: 'Accesibilidad web', terms: ['accesibilidad', 'wcag'] },

    // QA y testing
    { group: 'qa', label: 'QA', terms: ['qa', 'quality assurance', 'calidad del software', 'aseguramiento de la calidad'] },
    { group: 'qa', label: 'Testing', terms: ['testing', 'pruebas de software', 'pruebas'] },
    { group: 'qa', label: 'Pruebas manuales', terms: ['pruebas manuales', 'qa manual', 'testing manual'] },
    { group: 'qa', label: 'Selenium', terms: ['selenium'] },
    { group: 'qa', label: 'Cypress', terms: ['cypress'] },
    { group: 'qa', label: 'Playwright', terms: ['playwright'] },
    { group: 'qa', label: 'JUnit', terms: ['junit', 'testng'] },
    { group: 'qa', label: 'Jira', terms: ['jira'] },
    { group: 'qa', label: 'Casos de prueba', terms: ['casos de prueba', 'test cases', 'caso de prueba'] },
    { group: 'qa', label: 'Regresión', terms: ['regresion', 'pruebas de regresion'] },
    { group: 'qa', label: 'Automatización', terms: ['automatizacion', 'automatizacion de pruebas', 'automation'] },
    { group: 'qa', label: 'ISTQB', terms: ['istqb'] },
    { group: 'qa', label: 'Cucumber', terms: ['cucumber', 'gherkin', 'bdd'] },

    // Soporte y sistemas
    { group: 'support', label: 'Soporte IT', terms: ['soporte', 'helpdesk', 'help desk', 'service desk', 'atencion al cliente'] },
    { group: 'support', label: 'Incidencias', terms: ['incidencias', 'tickets', 'ticketing', 'gestion de incidencias'] },
    { group: 'support', label: 'Windows', terms: ['windows', 'windows 10', 'windows 11'] },
    { group: 'support', label: 'Windows Server', terms: ['windows server'] },
    { group: 'support', label: 'Active Directory', terms: ['active directory', 'azure ad', 'entra id'] },
    { group: 'support', label: 'Microsoft 365', terms: ['microsoft 365', 'office 365', 'm365', 'o365'] },
    { group: 'support', label: 'Redes', terms: ['redes', 'tcp/ip', 'vpn', 'dns', 'dhcp', 'wifi'] },
    { group: 'support', label: 'Hardware', terms: ['hardware', 'impresoras', 'equipos informaticos'] },
    { group: 'support', label: 'ITIL', terms: ['itil'] },
    { group: 'support', label: 'Zendesk', terms: ['zendesk', 'freshdesk', 'jira service management'] },
    { group: 'support', label: 'Intune', terms: ['intune'] },
    { group: 'support', label: 'Escritorio remoto', terms: ['escritorio remoto', 'remote desktop', 'rdp'] },
    { group: 'support', label: 'Virtualización', terms: ['virtualizacion', 'vmware', 'hyper-v', 'virtualbox', 'proxmox'] },
    { group: 'support', label: 'Sistemas', terms: ['sistemas', 'administracion de sistemas'] },

    // Datos
    { group: 'data', label: 'SQL', terms: ['sql', 'consultas sql'] },
    { group: 'data', label: 'Python', terms: ['python'] },
    { group: 'data', label: 'Pandas', terms: ['pandas'] },
    { group: 'data', label: 'NumPy', terms: ['numpy'] },
    { group: 'data', label: 'Power BI', terms: ['power bi', 'powerbi'] },
    { group: 'data', label: 'Tableau', terms: ['tableau'] },
    { group: 'data', label: 'Excel', terms: ['excel', 'hojas de calculo'] },
    { group: 'data', label: 'ETL', terms: ['etl', 'airflow'] },
    { group: 'data', label: 'Machine Learning', terms: ['machine learning', 'aprendizaje automatico', 'scikit-learn', 'sklearn'] },
    { group: 'data', label: 'Estadística', terms: ['estadistica', 'estadistica descriptiva'] },
    { group: 'data', label: 'Looker', terms: ['looker', 'looker studio'] },
    { group: 'data', label: 'DAX', terms: ['dax'] },
    { group: 'data', label: 'Análisis de datos', terms: ['analisis de datos', 'analitica de datos'] },
    { group: 'data', label: 'Spark', terms: ['spark', 'big data', 'pyspark'] },

    // DevOps y cloud
    { group: 'ops', label: 'Linux', terms: ['linux', 'ubuntu', 'debian'] },
    { group: 'ops', label: 'Docker', terms: ['docker', 'contenedores'] },
    { group: 'ops', label: 'Kubernetes', terms: ['kubernetes', 'k8s'] },
    { group: 'ops', label: 'AWS', terms: ['aws', 'amazon web services'] },
    { group: 'ops', label: 'Azure', terms: ['azure'] },
    { group: 'ops', label: 'Google Cloud', terms: ['gcp', 'google cloud'] },
    { group: 'ops', label: 'Terraform', terms: ['terraform'] },
    { group: 'ops', label: 'CI/CD', terms: ['ci/cd', 'integracion continua', 'github actions', 'jenkins', 'gitlab ci'] },
    { group: 'ops', label: 'Bash', terms: ['bash', 'shell', 'scripting'] },
    { group: 'ops', label: 'PowerShell', terms: ['powershell'] },
    { group: 'ops', label: 'Nginx', terms: ['nginx', 'apache'] },
    { group: 'ops', label: 'Monitorización', terms: ['monitorizacion', 'grafana', 'prometheus'] },

    // Ciberseguridad
    { group: 'security', label: 'Ciberseguridad', terms: ['ciberseguridad', 'cybersecurity', 'seguridad informatica'] },
    { group: 'security', label: 'SIEM', terms: ['siem', 'splunk', 'wazuh'] },
    { group: 'security', label: 'SOC', terms: ['soc', 'centro de operaciones de seguridad'] },
    { group: 'security', label: 'Pentesting', terms: ['pentesting', 'pentest', 'hacking etico', 'ethical hacking'] },
    { group: 'security', label: 'Firewall', terms: ['firewall', 'cortafuegos'] },
    { group: 'security', label: 'OWASP', terms: ['owasp'] },
    { group: 'security', label: 'Kali Linux', terms: ['kali', 'kali linux'] },
    { group: 'security', label: 'ISO 27001', terms: ['iso 27001', 'ens'] },
    { group: 'security', label: 'Análisis de vulnerabilidades', terms: ['vulnerabilidades', 'analisis de vulnerabilidades', 'escaneo de vulnerabilidades'] },
    { group: 'security', label: 'Phishing', terms: ['phishing', 'concienciacion'] },

    // ERP y negocio
    { group: 'erp', label: 'SAP', terms: ['sap'] },
    { group: 'erp', label: 'Odoo', terms: ['odoo'] },
    { group: 'erp', label: 'ERP', terms: ['erp'] },
    { group: 'erp', label: 'CRM', terms: ['crm', 'salesforce', 'hubspot'] },
    { group: 'erp', label: 'Power Platform', terms: ['power platform', 'power apps', 'power automate'] },

    // Competencias (no se usan para el encaje técnico de una oferta)
    { group: 'soft', soft: true, label: 'Trabajo en equipo', terms: ['trabajo en equipo', 'teamwork'] },
    { group: 'soft', soft: true, label: 'Comunicación', terms: ['comunicacion', 'comunicacion efectiva'] },
    { group: 'soft', soft: true, label: 'Resolución de problemas', terms: ['resolucion de problemas', 'resolver problemas'] },
    { group: 'soft', soft: true, label: 'Organización', terms: ['organizacion', 'gestion del tiempo'] },
    { group: 'soft', soft: true, label: 'Adaptabilidad', terms: ['adaptabilidad', 'adaptacion al cambio'] },
    { group: 'soft', soft: true, label: 'Proactividad', terms: ['proactivo', 'proactiva', 'proactividad', 'iniciativa'] },
    { group: 'soft', soft: true, label: 'Aprendizaje rápido', terms: ['aprendizaje rapido', 'ganas de aprender', 'curiosidad'] },
    { group: 'soft', soft: true, label: 'Atención al detalle', terms: ['atencion al detalle', 'meticuloso', 'meticulosa', 'detallista'] }
  ];

  const GROUP_NAMES = {
    web: 'Desarrollo y programación',
    qa: 'QA y testing',
    support: 'Soporte y sistemas',
    data: 'Datos',
    ops: 'DevOps y cloud',
    security: 'Ciberseguridad',
    erp: 'ERP y negocio',
    soft: 'Competencias'
  };

  const GROUP_ORDER = ['web', 'qa', 'support', 'data', 'ops', 'security', 'erp', 'soft'];

  // Índice rápido: etiqueta -> términos normalizados
  const SKILL_BY_LABEL = {};
  SKILLS.forEach(function (s) {
    SKILL_BY_LABEL[s.label] = s;
  });

  function skillTerms(label) {
    const s = SKILL_BY_LABEL[label];
    if (s) return s.terms;
    return [label.toLowerCase()];
  }

  /* ¿Aparece en el texto normalizado la habilidad indicada por su etiqueta? */
  function hasSkill(normalized, label) {
    const terms = skillTerms(label);
    for (let i = 0; i < terms.length; i++) {
      if (U.hasTerm(normalized, terms[i])) return true;
    }
    return false;
  }

  /* Devuelve las habilidades del catálogo presentes en el texto. */
  function detectSkills(text) {
    const n = U.norm(text);
    const found = [];
    const seen = {};
    SKILLS.forEach(function (s) {
      if (seen[s.label]) return;
      if (hasSkill(n, s.label)) {
        seen[s.label] = true;
        found.push({ label: s.label, group: s.group, soft: !!s.soft });
      }
    });
    return found;
  }

  /* ------------------------------------------------------------------ *
   * Perfiles junior. Cada perfil tiene términos clave, puestos de       *
   * entrada y proyectos recomendados.                                   *
   * ------------------------------------------------------------------ */
  const TRACKS = [
    {
      id: 'web',
      name: 'Desarrollo web y software',
      short: 'Desarrollo web',
      desc: 'Construir aplicaciones y webs: interfaz, servidor, bases de datos y APIs.',
      roles: ['Desarrollador/a web junior', 'Programador/a frontend junior', 'Programador/a backend junior', 'Desarrollador/a full stack junior'],
      terms: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Angular', 'Vue', 'Next.js', 'Node.js', 'Express', 'PHP', 'Laravel', 'Symfony', 'Java', 'Spring Boot', 'Python', 'Django', 'Flask', 'FastAPI', 'C#', '.NET', 'Kotlin', 'Swift', 'Flutter', 'React Native', 'Android', 'iOS', 'SQL', 'MySQL', 'PostgreSQL', 'MongoDB', 'Git', 'GitHub', 'Docker', 'API REST', 'Bootstrap', 'Tailwind', 'Sass', 'WordPress', 'Figma', 'Jest', 'Scrum', 'Accesibilidad web'],
      core: ['JavaScript', 'TypeScript', 'React', 'Java', 'Python', 'PHP', 'C#', 'Node.js', 'HTML', 'CSS', 'SQL', 'Git', 'GitHub'],
      defaultStack: 'HTML, CSS, JavaScript y Git',
      projects: [
        { title: 'Aplicación con CRUD completo', desc: 'Una app para gestionar algo que te interese (tareas, gastos, reservas, libros) con crear, leer, editar y borrar. Usa {stack} y publica una demo con un enlace.', why: 'Demuestra que sabes construir un flujo completo y no solo ver tutoriales.' },
        { title: 'Web que consume una API pública', desc: 'Consulta una API abierta (clima, películas, transporte) y muestra los datos con filtros, estados de carga y errores. Usa {stack}.', why: 'Demuestra asincronía, manejo de datos y cuidado por la interfaz.' },
        { title: 'Portfolio personal publicado', desc: 'Una página sencilla con quién eres, tus proyectos, capturas y contacto. Publícala gratis (GitHub Pages, Netlify o Vercel) y pon el enlace en el CV.', why: 'Es la prueba más rápida de que sabes hacer y enseñar tu trabajo.' }
      ]
    },
    {
      id: 'qa',
      name: 'QA y testing',
      short: 'QA / Testing',
      desc: 'Comprobar que el software funciona bien: detectar errores, documentarlos y automatizar pruebas.',
      roles: ['Tester / QA junior', 'Técnico/a de pruebas junior', 'QA Analyst junior', 'Junior QA Automation'],
      terms: ['QA', 'Testing', 'Pruebas manuales', 'Selenium', 'Cypress', 'Playwright', 'JUnit', 'Jira', 'Casos de prueba', 'Regresión', 'Automatización', 'ISTQB', 'Cucumber', 'Accesibilidad web', 'SQL', 'Postman', 'Git', 'Docker', 'JavaScript', 'Python', 'Java', 'API REST'],
      core: ['QA', 'Testing', 'Pruebas manuales', 'Casos de prueba', 'Jira', 'Selenium', 'Cypress', 'Playwright', 'ISTQB', 'Automatización', 'Regresión'],
      defaultStack: 'casos de prueba, Jira y pruebas manuales',
      projects: [
        { title: 'Plan de pruebas de una app real', desc: 'Elige una web o app pública, escribe casos de prueba, ejecútalos y documenta los errores que encuentres con pasos para reproducirlos, resultado esperado y resultado real.', why: 'Enseña tu forma de pensar como QA mejor que cualquier título.' },
        { title: 'Automatización de un flujo', desc: 'Automatiza el registro o el login de una web con {stack}. Añade capturas cuando falle.', why: 'Demuestra que sabes pasar de pruebas manuales a automatizadas.' },
        { title: 'Reto de API con Postman', desc: 'Prueba una API pública con Postman: valida códigos de estado, datos devueltos y errores. Guarda la colección y explícala en el README.', why: 'Las pruebas de API son una de las tareas más pedidas a juniors.' }
      ]
    },
    {
      id: 'support',
      name: 'Soporte IT y sistemas',
      short: 'Soporte IT',
      desc: 'Ayudar a personas y empresas con su tecnología: incidencias, equipos, usuarios, redes y software.',
      roles: ['Técnico/a de soporte junior', 'Helpdesk junior', 'Técnico/a de sistemas junior', 'Agente de servicio IT junior'],
      terms: ['Soporte IT', 'Incidencias', 'Windows', 'Windows Server', 'Active Directory', 'Microsoft 365', 'Redes', 'Hardware', 'ITIL', 'Zendesk', 'Jira', 'Intune', 'Escritorio remoto', 'Virtualización', 'Sistemas', 'Linux', 'PowerShell', 'Bash', 'Azure', 'SQL'],
      core: ['Soporte IT', 'Incidencias', 'Windows', 'Active Directory', 'Microsoft 365', 'Redes', 'Hardware', 'ITIL', 'Escritorio remoto', 'Zendesk'],
      defaultStack: 'Windows, incidencias y atención al usuario',
      projects: [
        { title: 'Manual de incidencias frecuentes', desc: 'Documenta 10 problemas típicos (correo que no sincroniza, VPN que falla, impresora atascada) con síntomas, pasos y solución. Publícalo como página o PDF.', why: 'Demuestra orden, comunicación y capacidad de resolver.' },
        { title: 'Mini helpdesk personal', desc: 'Monta una hoja o app sencilla para registrar incidencias (usuario, problema, prioridad, estado) y explica el flujo en el README.', why: 'Te obliga a pensar como un técnico de soporte real.' },
        { title: 'Laboratorio en casa documentado', desc: 'Instala un Windows Server o Linux virtual, crea usuarios, comprueba permisos y explica paso a paso lo que hiciste.', why: 'Aporta evidencia práctica aunque no tengas experiencia laboral.' }
      ]
    },
    {
      id: 'data',
      name: 'Datos y analítica',
      short: 'Datos / BI',
      desc: 'Convertir datos en decisiones: limpiar, consultar, visualizar y explicar lo que dicen.',
      roles: ['Analista de datos junior', 'Data Analyst junior', 'Técnico/a BI junior', 'Data Engineer junior'],
      terms: ['SQL', 'Python', 'Pandas', 'NumPy', 'Power BI', 'Tableau', 'Excel', 'ETL', 'Machine Learning', 'Estadística', 'Looker', 'DAX', 'Análisis de datos', 'Spark', 'MongoDB', 'PostgreSQL', 'Git', 'Docker', 'Azure', 'AWS'],
      core: ['SQL', 'Python', 'Power BI', 'Tableau', 'Excel', 'Análisis de datos', 'Estadística', 'Pandas', 'ETL', 'Looker'],
      defaultStack: 'SQL, Excel y Power BI',
      projects: [
        { title: 'Análisis de un conjunto de datos público', desc: 'Elige datos abiertos (transporte, precios, deporte, empleo), límpialos con {stack} y publica un informe con 3 conclusiones claras y gráficos.', why: 'Demuestra el ciclo completo: pregunta, datos, análisis y comunicación.' },
        { title: 'Cuadro de mando en Power BI o Looker Studio', desc: 'Crea un panel con filtros, indicadores y una página de conclusiones. Añade una captura y el enlace en tu portfolio.', why: 'Es lo que más se pide en perfiles junior de BI.' },
        { title: 'Reto de SQL documentado', desc: 'Resuelve 10 consultas sobre una base de datos pública y explica cada una en un notebook o repositorio.', why: 'SQL es la habilidad más transversal y fácil de demostrar.' }
      ]
    },
    {
      id: 'ops',
      name: 'DevOps y cloud',
      short: 'DevOps / Cloud',
      desc: 'Automatizar despliegues, servidores y entornos en la nube.',
      roles: ['Técnico/a cloud junior', 'DevOps junior', 'Soporte cloud junior', 'Administrador/a de sistemas junior'],
      terms: ['Linux', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'Google Cloud', 'Terraform', 'CI/CD', 'Git', 'Bash', 'PowerShell', 'Nginx', 'Monitorización', 'Python'],
      core: ['Linux', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'Google Cloud', 'Terraform', 'CI/CD', 'Bash'],
      defaultStack: 'Linux, Docker y GitHub Actions',
      projects: [
        { title: 'Despliegue automático de una web', desc: 'Crea una web sencilla y publica cada cambio con un pipeline de CI/CD. Documenta los pasos y los errores que resolviste.', why: 'Demuestra que entiendes el camino del código hasta producción.' },
        { title: 'Contenedor Docker documentado', desc: 'Mete una pequeña app en un contenedor con Docker y Docker Compose, con instrucciones para levantarla en un comando.', why: 'Docker aparece en muchísimas ofertas junior.' },
        { title: 'Laboratorio Linux con guía', desc: 'Configura usuarios, permisos, servicios y copias de seguridad en una máquina virtual y publícalo como guía paso a paso.', why: 'Aporta base sólida de sistemas, muy valorada en soporte y cloud.' }
      ]
    },
    {
      id: 'security',
      name: 'Ciberseguridad',
      short: 'Ciberseguridad',
      desc: 'Proteger sistemas y detectar amenazas. La mayoría de puestos junior están en centros SOC o en cumplimiento.',
      roles: ['Analista SOC junior', 'Técnico/a de ciberseguridad junior', 'Soporte de seguridad junior'],
      terms: ['Ciberseguridad', 'SIEM', 'SOC', 'Pentesting', 'Firewall', 'OWASP', 'Kali Linux', 'ISO 27001', 'Análisis de vulnerabilidades', 'Phishing', 'Redes', 'Linux', 'Windows', 'Active Directory', 'Python', 'Bash'],
      core: ['Ciberseguridad', 'SIEM', 'SOC', 'Redes', 'Linux', 'OWASP', 'Análisis de vulnerabilidades'],
      defaultStack: 'redes, Linux y análisis de alertas',
      projects: [
        { title: 'Análisis de un incidente simulado', desc: 'Documenta cómo detectarías y responderías a un phishing o a un acceso sospechoso, con evidencias y pasos.', why: 'Se parece mucho al trabajo diario de un analista SOC junior.' },
        { title: 'Reto de pentesting en un laboratorio legal', desc: 'Usa una máquina vulnerable de un entorno de práctica legal (por ejemplo, retos de aprendizaje) y escribe un informe con hallazgos y remediación.', why: 'Demuestra método y capacidad de comunicar riesgos.' },
        { title: 'Revisión de seguridad web básica', desc: 'Analiza una web propia con herramientas OWASP y explica qué mejorarías.', why: 'Una base de seguridad web abre puertas en desarrollo y QA.' }
      ]
    },
    {
      id: 'erp',
      name: 'ERP y negocio digital',
      short: 'ERP / CRM',
      desc: 'Configurar y dar soporte a sistemas de gestión empresarial (SAP, Odoo, Salesforce, Power Platform).',
      roles: ['Consultor/a junior de ERP', 'Técnico/a de soporte ERP', 'Analista funcional junior', 'Desarrollador/a low-code junior'],
      terms: ['SAP', 'Odoo', 'ERP', 'CRM', 'Power Platform', 'SQL', 'Excel', 'Soporte IT', 'Incidencias', 'Scrum'],
      core: ['SAP', 'Odoo', 'ERP', 'CRM', 'Power Platform', 'Excel'],
      defaultStack: 'Excel, procesos de negocio y un ERP',
      projects: [
        { title: 'Automatización con Power Automate', desc: 'Automatiza una tarea repetitiva (por ejemplo, registrar solicitudes de un formulario en una hoja de cálculo) y documenta el flujo.', why: 'Muestra que sabes resolver problemas de negocio con herramientas reales.' },
        { title: 'Maqueta de un proceso en Odoo o Salesforce', desc: 'Configura un entorno de prueba gratuito y explica cómo resolverías la gestión de clientes o incidencias.', why: 'El conocimiento funcional del producto es lo que más se valora en juniors de ERP.' },
        { title: 'Análisis de un proceso de empresa', desc: 'Elige un proceso sencillo (altas de clientes, inventario) y dibuja cómo mejorarlo con un ERP, con indicadores antes y después.', why: 'Demuestra visión de negocio, clave en perfiles funcionales.' }
      ]
    }
  ];

  /* ------------------------------------------------------------------ *
   * Itinerario por etapas                                               *
   * ------------------------------------------------------------------ */
  const ITINERARY = [
    {
      id: 'cv', title: 'Prepara tu CV', subtitle: 'Tu carta de presentación', items: [
        { id: 'cv-1', text: 'Tengo un CV de una página, claro y fácil de leer.' },
        { id: 'cv-2', text: 'Incluyo email, teléfono, ciudad y enlace a LinkedIn o GitHub.' },
        { id: 'cv-3', text: 'Tengo un apartado de formación con estudios, centro y fechas.' },
        { id: 'cv-4', text: 'Hablo de mis proyectos personales o prácticas con resultados concretos.' },
        { id: 'cv-5', text: 'He revisado faltas de ortografía y he quitado clichés como «persona proactiva».' },
        { id: 'cv-6', text: 'He subido mi CV a PrimerCurro y he aplicado al menos dos mejoras del diagnóstico.' }
      ]
    },
    {
      id: 'portfolio', title: 'Crea tu portfolio y tu presencia online', subtitle: 'Pruebas visibles de lo que sabes hacer', items: [
        { id: 'pf-1', text: 'Tengo perfil de LinkedIn con titular, «Acerca de», formación y proyectos.' },
        { id: 'pf-2', text: 'Tengo GitHub con al menos dos proyectos públicos y un README que los explique.' },
        { id: 'pf-3', text: 'Mis proyectos se pueden ver en un enlace (demo publicada o capturas).' },
        { id: 'pf-4', text: 'Tengo un portfolio sencillo con quién soy, proyectos y contacto.' },
        { id: 'pf-5', text: 'He pedido a alguien de confianza que revise mis enlaces y textos.' }
      ]
    },
    {
      id: 'search', title: 'Oriéntate y busca', subtitle: 'Elige un objetivo y amplía tu red', items: [
        { id: 'se-1', text: 'He elegido uno o dos perfiles junior como objetivo principal.' },
        { id: 'se-2', text: 'Tengo una lista de al menos 15 empresas o consultoras donde quiero trabajar.' },
        { id: 'se-3', text: 'Estoy en al menos dos portales de empleo con alertas activas.' },
        { id: 'se-4', text: 'He activado «prácticas» y «sin experiencia» como filtros de búsqueda.' },
        { id: 'se-5', text: 'He hablado con antiguos compañeros o profesores para que sepan que busco trabajo.' }
      ]
    },
    {
      id: 'apply', title: 'Aplica con estrategia', subtitle: 'Calidad antes que cantidad', items: [
        { id: 'ap-1', text: 'Adapto mi CV para cada oferta (al menos el perfil y las palabras clave).' },
        { id: 'ap-2', text: 'Escribo un mensaje breve al reclutador o a la empresa si tengo un contacto.' },
        { id: 'ap-3', text: 'Registro cada candidatura en una hoja: empresa, puesto, fecha y estado.' },
        { id: 'ap-4', text: 'He analizado al menos una oferta real con PrimerCurro antes de aplicar.' },
        { id: 'ap-5', text: 'Aplico a un mínimo semanal razonable y reviso qué funciona.' }
      ]
    },
    {
      id: 'interview', title: 'Prepara la entrevista', subtitle: 'Practica hasta que suene natural', items: [
        { id: 'in-1', text: 'Puedo contar quién soy y qué busco en menos de dos minutos.' },
        { id: 'in-2', text: 'Tengo preparadas tres historias con el método STAR (situación, tarea, acción, resultado).' },
        { id: 'in-3', text: 'He investigado la empresa: qué hace, clientes, tecnologías y noticias recientes.' },
        { id: 'in-4', text: 'He hecho al menos un simulacro de entrevista en voz alta.' },
        { id: 'in-5', text: 'He preparado preguntas para el entrevistador sobre el puesto, el equipo y la formación.' },
        { id: 'in-6', text: 'Sé qué responder si me preguntan por el sueldo sin experiencia.' }
      ]
    },
    {
      id: 'offer', title: 'Consigue la oferta y empieza bien', subtitle: 'Del «me llaman» al primer día', items: [
        { id: 'of-1', text: 'Entiendo las condiciones: jornada, modalidad, convenio, salario y tipo de contrato.' },
        { id: 'of-2', text: 'He pedido por escrito lo importante antes de firmar.' },
        { id: 'of-3', text: 'Envío un mensaje de agradecimiento después de cada entrevista.' },
        { id: 'of-4', text: 'Tengo un plan para mis primeros 30 días en el puesto.' },
        { id: 'of-5', text: 'Sigo formándome y pido feedback cuando algo no sale como esperaba.' }
      ]
    }
  ];

  /* ------------------------------------------------------------------ *
   * Textos de ejemplo                                                    *
   * ------------------------------------------------------------------ */
  const SAMPLE_CV = [
    'Sofía Martín Ruiz',
    'Desarrolladora web junior',
    'Madrid · sofia.ejemplo@correo.es · +34 600 123 456',
    'github.com/sofia-ejemplo · linkedin.com/in/sofia-ejemplo',
    '',
    'SOBRE MÍ',
    'Soy una persona proactiva y con muchas ganas de aprender. Me gusta la tecnología y trabajar en equipo. Busco mi primera oportunidad para seguir creciendo.',
    '',
    'FORMACIÓN',
    'Grado Superior en Desarrollo de Aplicaciones Web (DAW) · IES Ejemplo, Madrid · 2024 - 2026',
    'Curso de React y JavaScript moderno · Plataforma online · 2025',
    '',
    'PROYECTOS',
    'Gestor de tareas (React, JavaScript, CSS)',
    '- Aplicación web para organizar tareas por prioridades, con filtros, búsqueda y guardado en el navegador.',
    '- Diseñé la interfaz con componentes reutilizables y publiqué la demo en GitHub Pages.',
    'API de recetas (Node.js, Express, SQLite)',
    '- Creé una API REST con operaciones para listar, crear y borrar recetas y la probé con Postman.',
    '- Documenté los endpoints en el README y subí el código a GitHub.',
    '',
    'HABILIDADES',
    'HTML, CSS, JavaScript, React, Node.js, Express, SQL, Git, GitHub, Postman, Figma',
    '',
    'IDIOMAS',
    'Inglés B1 · Español nativo',
    '',
    'OTROS DATOS',
    'Carnet de conducir B. Disponibilidad inmediata.',
    '',
    'Referencias disponibles a petición.'
  ].join('\n');

  const SAMPLE_OFFER = [
    'Desarrollador/a Full Stack Junior - Madrid (Híbrido)',
    'Empresa: Tech Ejemplo Solutions',
    '',
    'Buscamos un/a desarrollador/a junior para unirse a nuestro equipo de producto. Te formarás con un mentor y participarás en el desarrollo de aplicaciones web para clientes.',
    '',
    'Requisitos:',
    '- Formación en DAM, DAW, Ingeniería Informática o similar.',
    '- Conocimientos de JavaScript y React.',
    '- Conocimientos de Node.js y bases de datos SQL.',
    '- Manejo de Git y GitHub.',
    '- Inglés B1.',
    '',
    'Deseable:',
    '- Conocimientos de TypeScript, Docker y testing con Jest.',
    '- Haber trabajado con metodologías ágiles (Scrum).',
    '',
    'Ofrecemos:',
    '- Contrato indefinido tras periodo de prueba.',
    '- Jornada completa, modalidad híbrida (3 días oficina).',
    '- Plan de formación y seguimiento con mentor.',
    '- Salario según valía.',
    '',
    'Interesados/as enviar CV a empleo@techejemplo.example'
  ].join('\n');

  PC.data = {
    SKILLS, GROUP_NAMES, GROUP_ORDER, SKILL_BY_LABEL,
    skillTerms, hasSkill, detectSkills,
    TRACKS, ITINERARY, SAMPLE_CV, SAMPLE_OFFER
  };
})();
