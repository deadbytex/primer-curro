/* PrimerCurro · utilidades compartidas */
(function () {
  'use strict';
  window.PC = window.PC || {};

  function norm(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[“”„«»]/g, '"')
      .replace(/[‘’´]/g, "'")
      .replace(/[–—]/g, '-')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function escapeRegExp(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /* Busca un término como palabra/frase completa dentro de un texto ya normalizado. */
  function hasTerm(normalized, term) {
    const t = norm(term);
    if (!t) return false;
    const esc = escapeRegExp(t);
    const re = new RegExp('(^|[^a-z0-9ñ])' + esc + '($|[^a-z0-9ñ])', 'i');
    return re.test(normalized);
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function countWords(text) {
    const m = String(text || '').trim().match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu);
    return m ? m.length : 0;
  }

  function truncate(str, max) {
    const s = String(str || '');
    if (s.length <= max) return s;
    return s.slice(0, Math.max(0, max - 1)).replace(/\s+\S*$/, '') + '…';
  }

  function capitalize(str) {
    const s = String(str || '');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function unique(arr) {
    return Array.from(new Set(arr));
  }

  function formatDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
    } catch (e) {
      return '';
    }
  }

  function formatDateTime(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) +
        ' · ' + d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  }

  PC.utils = {
    norm, hasTerm, escapeHtml, escapeRegExp, uid, countWords, truncate,
    capitalize, unique, formatDate, formatDateTime
  };
})();
