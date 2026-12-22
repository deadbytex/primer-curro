/* PrimerCurro · lectura de archivos en el navegador (PDF, DOCX, texto e imágenes con OCR) */
(function () {
  'use strict';
  window.PC = window.PC || {};

  const CDN = {
    pdf: 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js',
    pdfBase: 'https://unpkg.com/pdfjs-dist@3.11.174/build/',
    mammoth: 'https://unpkg.com/mammoth@1.8.0/mammoth.browser.min.js',
    tesseract: 'https://unpkg.com/tesseract.js@5.1.1/dist/tesseract.min.js'
  };
  const LOCAL = {
    pdf: 'vendor/pdf/pdf.min.js',
    pdfBase: 'vendor/pdf/',
    mammoth: 'vendor/mammoth/mammoth.browser.min.js',
    tesseract: 'vendor/tesseract/tesseract.min.js'
  };

  const loaded = {};   // nombre -> 'local' | 'cdn'
  const loading = {};

  function abs(path) {
    try { return new URL(path, window.location.href).href; } catch (e) { return path; }
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { if (s.parentNode) s.parentNode.removeChild(s); reject(new Error('No se pudo cargar ' + src)); };
      document.head.appendChild(s);
    });
  }

  /* Carga una librería: primero desde vendor/ (funciona sin conexión) y si no, desde CDN. */
  async function ensureLib(name) {
    const globalName = { pdf: 'pdfjsLib', mammoth: 'mammoth', tesseract: 'Tesseract' }[name];
    if (window[globalName]) { if (!loaded[name]) loaded[name] = 'local'; return loaded[name]; }
    if (loading[name]) return loading[name];
    loading[name] = (async function () {
      try {
        await loadScript(LOCAL[name]);
        if (!window[globalName]) throw new Error('librería vacía');
        loaded[name] = 'local';
      } catch (e) {
        await loadScript(CDN[name]);
        if (!window[globalName]) throw new Error('librería vacía');
        loaded[name] = 'cdn';
      }
      configure(name);
      return loaded[name];
    })();
    try {
      return await loading[name];
    } catch (e) {
      delete loading[name];
      const err = new Error('lib');
      err.userMessage = 'No se pudo cargar la librería para leer este archivo. Comprueba tu conexión o pega el texto a mano.';
      throw err;
    }
  }

  function configure(name) {
    if (name === 'pdf' && window.pdfjsLib) {
      const base = loaded.pdf === 'cdn' ? CDN.pdfBase : LOCAL.pdfBase;
      // En file:// los workers no pueden cargarse desde disco: usamos el CDN si hay conexión
      const workerBase = (window.location.protocol === 'file:') ? CDN.pdfBase : base;
      try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = workerBase + 'pdf.worker.min.js'; } catch (e) { /* nada */ }
    }
  }

  function extOf(name) {
    const m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    return m ? m[1] : '';
  }

  function isImage(file) {
    const t = (file && file.type) || '';
    const e = extOf(file && file.name);
    return /^image\/(jpeg|jpg|png|webp|bmp|gif)$/i.test(t) || ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'gif'].indexOf(e) !== -1;
  }

  function fileKind(file) {
    const e = extOf(file && file.name);
    const t = (file && file.type) || '';
    if (isImage(file)) return 'image';
    if (e === 'pdf' || t === 'application/pdf') return 'pdf';
    if (e === 'docx' || t === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return 'docx';
    if (['txt', 'md', 'markdown', 'csv', 'rtf'].indexOf(e) !== -1 || /^text\//.test(t)) return 'text';
    if (e === 'doc' || t === 'application/msword') return 'doc';
    return 'unknown';
  }

  function extractPdfLines(tc) {
    const items = (tc.items || []).filter(function (it) { return it.str && it.str.trim(); });
    const lines = [];
    let cur = '';
    let lastY = null;
    items.forEach(function (it) {
      const y = it.transform ? Math.round(it.transform[5]) : 0;
      if (lastY !== null && Math.abs(y - lastY) > 3) {
        if (cur.trim()) lines.push(cur.trim());
        cur = '';
      }
      const piece = it.str;
      const needSpace = cur && !/\s$/.test(cur) && !/^\s/.test(piece) && !/^[.,;:!?)]/.test(piece);
      cur += (needSpace ? ' ' : '') + piece;
      lastY = y;
    });
    if (cur.trim()) lines.push(cur.trim());
    return lines.join('\n');
  }

  async function extractPdf(file, onProgress) {
    await ensureLib('pdf');
    const buf = await file.arrayBuffer();
    let pdf;
    try {
      pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
    } catch (e) {
      const err = new Error('pdf'); err.userMessage = 'No se pudo abrir el PDF. Puede estar protegido con contraseña o dañado.'; throw err;
    }
    const total = Math.min(pdf.numPages, 15);
    const chunks = [];
    for (let p = 1; p <= total; p++) {
      if (onProgress) onProgress({ stage: 'pdf', percent: Math.round(((p - 1) / total) * 100), text: 'Leyendo página ' + p + ' de ' + total + '…' });
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      chunks.push(extractPdfLines(tc));
      if (onProgress) onProgress({ stage: 'pdf', percent: Math.round((p / total) * 100), text: 'Página ' + p + ' de ' + total + ' leída' });
    }
    let text = chunks.join('\n\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (!text || text.replace(/\s/g, '').length < 25) {
      const err = new Error('pdf-empty');
      err.userMessage = 'El PDF no tiene texto seleccionable (parece un escaneo o una imagen). Súbelo como imagen para leerlo con OCR o escribe el texto a mano.';
      throw err;
    }
    if (pdf.numPages > 15) text += '\n\n[El PDF tiene ' + pdf.numPages + ' páginas; solo se han leído las 15 primeras.]';
    return text.slice(0, 40000);
  }

  async function extractDocx(file) {
    await ensureLib('mammoth');
    const buf = await file.arrayBuffer();
    try {
      const res = await window.mammoth.extractRawText({ arrayBuffer: buf });
      const text = String(res.value || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
      if (!text || text.length < 10) {
        const err = new Error('docx-empty'); err.userMessage = 'El DOCX no tiene texto legible. Prueba a exportarlo como PDF.'; throw err;
      }
      return text.slice(0, 40000);
    } catch (e) {
      if (e && e.userMessage) throw e;
      const err = new Error('docx'); err.userMessage = 'No se pudo leer el DOCX. Prueba a exportarlo como PDF o TXT.'; throw err;
    }
  }

  async function extractTextFile(file) {
    const text = (await file.text()).trim();
    if (text.length < 5) {
      const err = new Error('txt-empty'); err.userMessage = 'El archivo está vacío.'; throw err;
    }
    return text.slice(0, 40000);
  }

  /* OCR de imágenes con Tesseract.js, en español y dentro del navegador. */
  async function extractImage(file, onProgress) {
    const source = await ensureLib('tesseract');
    if (!window.Tesseract) {
      const err = new Error('ocr-lib'); err.userMessage = 'No se pudo cargar el lector de texto (OCR). Comprueba tu conexión o escribe el texto a mano.'; throw err;
    }
    const STATUS = {
      'loading tesseract core': 'Cargando el lector de texto…',
      'initializing tesseract': 'Iniciando el lector…',
      'loading language traineddata': 'Cargando el idioma español…',
      'initializing api': 'Preparando el reconocimiento…',
      'recognizing text': 'Leyendo la imagen…'
    };
    const logger = function (m) {
      if (!onProgress) return;
      const label = STATUS[m.status] || 'Procesando la imagen…';
      const pct = typeof m.progress === 'number' ? Math.round(m.progress * 100) : null;
      onProgress({ stage: 'ocr', percent: m.status === 'recognizing text' ? pct : null, text: label + (pct !== null && m.status === 'recognizing text' ? ' ' + pct + '%' : '') });
    };

    const isFileProtocol = window.location.protocol === 'file:';
    const configs = [];
    if (source === 'local' && !isFileProtocol) {
      const base = abs('vendor/tesseract/');
      configs.push({ workerPath: base + 'worker.min.js', corePath: base + 'core', langPath: base + 'lang', gzip: false, workerBlobURL: false, logger: logger });
    }
    configs.push({ logger: logger });

    let lastErr = null;
    for (let i = 0; i < configs.length; i++) {
      let worker = null;
      try {
        const opts = Object.assign({}, configs[i]);
        worker = await window.Tesseract.createWorker('spa', 1, opts);
        const result = await worker.recognize(file);
        await worker.terminate();
        worker = null;
        let text = String((result && result.data && result.data.text) || '').replace(/\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
        // une palabras partidas por saltos de línea típicos del OCR
        text = text.replace(/([A-Za-zÁÉÍÓÚÜÑáéíóúüñ])\n([a-záéíóúüñ])/g, '$1 $2');
        if (text.replace(/\s/g, '').length >= 12) return text.slice(0, 16000);
        lastErr = new Error('ocr-empty');
      } catch (e) {
        lastErr = e;
        if (worker) { try { await worker.terminate(); } catch (e2) { /* nada */ } }
      }
    }
    const err = new Error('ocr');
    err.userMessage = 'No se pudo leer texto de la imagen. Prueba con una captura más nítida y recta, o escribe el texto a mano.';
    throw err;
  }

  /* Punto de entrada único. Devuelve { text, kind }. */
  async function extract(file, onProgress) {
    const kind = fileKind(file);
    if (kind === 'unknown' || kind === 'doc') {
      const err = new Error('unsupported');
      err.userMessage = kind === 'doc'
        ? 'El formato .doc antiguo no se puede leer. Guárdalo como .docx o PDF y vuelve a intentarlo.'
        : 'Formato no admitido. Para el CV usa PDF, DOCX o TXT; para ofertas, una imagen (JPG, PNG, WEBP) o texto.';
      throw err;
    }
    let text;
    if (kind === 'pdf') text = await extractPdf(file, onProgress);
    else if (kind === 'docx') text = await extractDocx(file);
    else if (kind === 'text') text = await extractTextFile(file);
    else text = await extractImage(file, onProgress);
    return { text: text, kind: kind };
  }

  PC.files = { extract: extract, fileKind: fileKind, isImage: isImage, ensureLib: ensureLib };
})();
