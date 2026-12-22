/* PrimerCurro · renderizador markdown pequeño y seguro (escapa HTML antes de convertir) */
(function () {
  'use strict';
  window.PC = window.PC || {};
  const U = PC.utils;

  function inline(text) {
    // El texto ya viene escapado (sin HTML peligroso)
    let s = text;
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    s = s.replace(/(^|\s)(https?:\/\/[^\s<]+[^\s<.,;:)])/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
    return s;
  }

  function render(md) {
    const src = String(md == null ? '' : md).replace(/\r\n?/g, '\n');
    const lines = src.split('\n');
    let html = '';
    let para = [];
    let listType = null;
    let listItems = [];
    let quote = [];
    let code = null; // array de líneas si estamos en bloque de código

    function flushPara() {
      if (!para.length) return;
      html += '<p>' + para.map(function (l) { return inline(U.escapeHtml(l)); }).join('<br>') + '</p>';
      para = [];
    }
    function flushList() {
      if (!listType) return;
      html += '<' + listType + '>' + listItems.join('') + '</' + listType + '>';
      listType = null; listItems = [];
    }
    function flushQuote() {
      if (!quote.length) return;
      html += '<blockquote>' + quote.map(function (l) { return '<p>' + inline(U.escapeHtml(l)) + '</p>'; }).join('') + '</blockquote>';
      quote = [];
    }
    function flushAll() { flushPara(); flushList(); flushQuote(); }

    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      const line = raw.replace(/\s+$/, '');

      // Bloque de código
      if (/^\s*```/.test(line)) {
        if (code === null) {
          flushAll();
          code = [];
        } else {
          html += '<pre><code>' + U.escapeHtml(code.join('\n')) + '</code></pre>';
          code = null;
        }
        continue;
      }
      if (code !== null) { code.push(raw); continue; }

      if (!line.trim()) { flushAll(); continue; }

      // Línea horizontal
      if (/^\s*([-*_])\1{2,}\s*$/.test(line)) { flushAll(); html += '<hr>'; continue; }

      // Títulos
      const h = line.match(/^\s*(#{1,4})\s+(.*)$/);
      if (h) { flushAll(); html += '<h4 class="md-h">' + inline(U.escapeHtml(h[2])) + '</h4>'; continue; }

      // Cita
      const q = line.match(/^\s*>\s?(.*)$/);
      if (q) { flushPara(); flushList(); quote.push(q[1]); continue; }
      flushQuote();

      // Listas
      const ul = line.match(/^\s*[-*•]\s+(.*)$/);
      const ol = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
      if (ul) {
        flushPara();
        if (listType && listType !== 'ul') flushList();
        listType = 'ul';
        let content = ul[1];
        const task = content.match(/^\[( |x|X)\]\s+(.*)$/);
        if (task) {
          const checked = task[1].toLowerCase() === 'x';
          listItems.push('<li class="md-task"><span class="md-check" aria-hidden="true">' + (checked ? '☑' : '☐') + '</span> ' + inline(U.escapeHtml(task[2])) + '</li>');
        } else {
          listItems.push('<li>' + inline(U.escapeHtml(content)) + '</li>');
        }
        continue;
      }
      if (ol) {
        flushPara();
        if (listType && listType !== 'ol') flushList();
        listType = 'ol';
        listItems.push('<li>' + inline(U.escapeHtml(ol[2])) + '</li>');
        continue;
      }

      // Párrafo
      flushList();
      para.push(line.trim());
    }
    if (code !== null) html += '<pre><code>' + U.escapeHtml(code.join('\n')) + '</code></pre>';
    flushAll();
    return html;
  }

  PC.markdown = { render: render };
})();
