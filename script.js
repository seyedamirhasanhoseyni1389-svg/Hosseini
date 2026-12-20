/* ============================================================
   VOID — script.js  (vanilla JS, no dependencies, no build step)
   Part 1: pure core (Unicode styles + gradient engine)
   Part 2: browser bootstrap (i18n, theme, pages, toasts, tilt)
   ============================================================ */
(function () {
  'use strict';

  /* weak-device mode: old laptops / low-end phones get heavy GPU blurs stripped */
  try {
    var lowCores = (navigator.hardwareConcurrency || 8) <= 2;
    var lowMem = (navigator.deviceMemory || 4) <= 2;
    if (lowCores || lowMem) document.documentElement.classList.add('perf-low');
  } catch (e) { /* old browsers: keep everything on */ }

  /* ---------------- helpers to build character maps ---------------- */
  function cp(base) { // uppercase A-Z from codepoint base
    var m = {};
    for (var i = 0; i < 26; i++) m[String.fromCharCode(65 + i)] = String.fromCodePoint(base + i);
    return m;
  }
  function lc(base) { // lowercase a-z from codepoint base
    var m = {};
    for (var i = 0; i < 26; i++) m[String.fromCharCode(97 + i)] = String.fromCodePoint(base + i);
    return m;
  }
  function dg(base) { // digits 0-9 from codepoint base
    var m = {};
    for (var i = 0; i < 10; i++) m[String(i)] = String.fromCodePoint(base + i);
    return m;
  }
  function strUpper(s) { // A-Z from a 26-char string; space = no glyph (falls back)
    var m = {}, arr = Array.from(s);
    for (var i = 0; i < arr.length && i < 26; i++) if (arr[i] !== ' ') m[String.fromCharCode(65 + i)] = arr[i];
    return m;
  }
  function strLower(s) {
    var m = {}, arr = Array.from(s);
    for (var i = 0; i < arr.length && i < 26; i++) if (arr[i] !== ' ') m[String.fromCharCode(97 + i)] = arr[i];
    return m;
  }
  function strDigits(s) {
    var m = {};
    for (var i = 0; i < s.length; i++) m[String(i)] = s[i];
    return m;
  }

  function buildLookup(o) {
    var m = {};
    if (o.digits) Object.assign(m, o.digits);
    if (o.upper) Object.assign(m, o.upper);
    if (o.lower) Object.assign(m, o.lower);
    if (o.punct) Object.assign(m, o.punct);
    if (o.foldCase) {
      for (var i = 0; i < 26; i++) {
        var U = String.fromCharCode(65 + i), L = String.fromCharCode(97 + i);
        if (m[U] !== undefined && m[L] === undefined) m[L] = m[U];
        else if (m[L] !== undefined && m[U] === undefined) m[U] = m[L];
      }
    }
    return m;
  }

  /* ---------------- style definitions ---------------- */
  var SMALLCAPS = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘQʀꜱᴛᴜᴠᴡxʏᴢ';

  function alpha(def) { def.kind = def.kind || 'alpha'; def.lookup = buildLookup(def); return def; }
  function mark(markStr) { return { kind: 'mark', mark: markStr }; }

  var STYLES = {
    /* --- math alphabets --- */
    bold:           alpha({ upper: cp(0x1D400), lower: lc(0x1D41A), digits: dg(0x1D7CE) }),
    italic:         alpha({ upper: cp(0x1D434), lower: Object.assign(lc(0x1D44E), { h: '\u210E' }) }),
    boldItalic:     alpha({ upper: cp(0x1D468), lower: lc(0x1D482) }),
    sans:           alpha({ upper: cp(0x1D5A0), lower: lc(0x1D5BA), digits: dg(0x1D7E2) }),
    sansBold:       alpha({ upper: cp(0x1D5D4), lower: lc(0x1D5EE), digits: dg(0x1D7EC) }),
    sansItalic:     alpha({ upper: cp(0x1D608), lower: lc(0x1D622) }),
    sansBoldItalic: alpha({ upper: cp(0x1D63C), lower: lc(0x1D656) }),
    script:         alpha({
      upper: Object.assign(cp(0x1D49C), { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ' }),
      lower: Object.assign(lc(0x1D4B6), { e: 'ℯ', g: 'ℊ', o: 'ℴ' })
    }),
    cursive:        alpha({ upper: cp(0x1D4D0), lower: lc(0x1D4EA) }),
    gothic:         alpha({
      upper: Object.assign(cp(0x1D504), { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' }),
      lower: lc(0x1D51E)
    }),
    medieval:       alpha({ upper: cp(0x1D56C), lower: lc(0x1D586) }),
    doubleStruck:   alpha({
      upper: Object.assign(cp(0x1D538), { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }),
      lower: lc(0x1D552), digits: dg(0x1D7D8)
    }),
    monospace:      alpha({ upper: cp(0x1D670), lower: lc(0x1D68A), digits: dg(0x1D7F6) }),
    smallCaps:      alpha({ upper: strUpper(SMALLCAPS), lower: strLower(SMALLCAPS) }),
    fullwidth:      alpha({ upper: cp(0xFF21), lower: lc(0xFF41), digits: dg(0xFF10) }),
    circled:        alpha({
      upper: cp(0x24B6), lower: lc(0x24D6),
      digits: Object.assign(strDigits('⓪①②③④⑤⑥⑦⑧⑨'))
    }),
    bubble:         alpha({
      upper: cp(0x1F150), digits: strDigits('⓿❶❷❸❹❺❻❼❽❾'), foldCase: true
    }),
    squared:        alpha({ upper: cp(0x1F130), foldCase: true }),
    negSquared:     alpha({ upper: cp(0x1F170), foldCase: true }),
    parenthesized:  alpha({
      upper: cp(0x1F110), lower: lc(0x249C),
      digits: strDigits(' ⑴⑵⑶⑷⑸⑹⑺⑻⑼')
    }),
    regional:       alpha({ upper: cp(0x1F1E6), foldCase: true }),
    superscript:    alpha({
      upper: strUpper('ᴬᴮᶜᴰᴱᶠᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾQᴿˢᵀᵁⱽᵂˣʸᶻ'),
      lower: strLower('ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖqʳˢᵗᵘᵛʷˣʸᶻ'),
      digits: strDigits('⁰¹²³⁴⁵⁶⁷⁸⁹')
    }),
    subscript:      alpha({
      upper: strUpper('ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
      lower: strLower('ₐbcdₑfgₕᵢⱼₖₗₘₙₒₚqᵣₛₜᵤᵥwₓyz'),
      digits: strDigits('₀₁₂₃₄₅₆₇₈₉')
    }),
    flip: alpha({
      kind: 'flip',
      upper: strUpper('∀𐐒ƆᗡƎℲ⅁HIſʞ˥WNOԀQᴚS⊥∩ΛMX⅄Z'),
      lower: strLower('ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz'),
      digits: strDigits('0ƖᄅƐㄣϛ9ㄥ86'),
      punct: { '?': '¿', '!': '¡', "'": ',', ',': '"', '"': '„', '.': '˙', '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '_': '‾', '&': '⅋' }
    }),
    cyrillic:       alpha({
      upper: strUpper('АБСДЭФГҺИЈКЛМПОРҨЯЅТЦѴШХУЗ'),
      lower: strLower('абсдэфгһијклмпорҨятцѵшхуз')
    }),
    greek:          alpha({
      upper: strUpper('ΑΒΧΔΕΦΓΗΙͿΚΛΜΝΟΠΘΡΣΤΥѴΩΞΨΖ'),
      lower: strLower('αβχδεφγηιϳκλμνοπθρστυѵωξψζ')
    }),

    /* --- decorated (combining marks) --- */
    strike:          mark('\u0336'),
    slash:           mark('\u0337'),
    underline:       mark('\u0332'),
    doubleUnderline: mark('\u033F'),
    overline:        mark('\u0305'),
    outline:         mark('\u20DD'),
    boxed:           mark('\u20DE'),
    dotted:          mark('\u0307'),
    dotsBelow:       mark('\u0323'),
    tilded:          mark('\u0334'),
    tildeBelow:      mark('\u0330'),
    umlauts:         mark('\u0308'),
    accents:         mark('\u0301'),
    rings:           mark('\u030A'),
    ringBelow:       mark('\u0325'),
    circumflex:      mark('\u0302'),
    caron:           mark('\u030C'),
    breve:           mark('\u0306'),
    macron:          mark('\u0304'),
    cedilla:         mark('\u0327'),
    sandwiched:      mark('\u0305\u0332'),
    doubleTilde:     mark('\u0360'),
    dottedBoth:      mark('\u0307\u0323'),

    /* --- spaced / special --- */
    spaced:    { kind: 'join', sep: '\u2009', inner: null },
    vaporwave: { kind: 'join', sep: '\u2009', inner: 'fullwidth' },
    reversed:  { kind: 'reverse' }
  };

  /* ---------------- converters ---------------- */
  function mapChar(ch, st) {
    if (!st || !st.lookup) return ch;
    var m = st.lookup[ch];
    return m === undefined ? ch : m; // missing glyphs / Persian & Arabic pass through unchanged
  }

  function convert(text, id) {
    var st = STYLES[id];
    if (!st) return typeof text === 'string' ? text : '';
    if (typeof text !== 'string' || text === '') return typeof text === 'string' ? text : '';
    var out = '', it;
    if (st.kind === 'mark') {
      Array.from(text).forEach(function (ch) { out += ch + st.mark; });
      return out;
    }
    if (st.kind === 'reverse') return Array.from(text).reverse().join('');
    if (st.kind === 'join') {
      var inner = st.inner ? STYLES[st.inner] : null, parts = [];
      Array.from(text).forEach(function (ch) { parts.push(mapChar(ch, inner)); });
      return parts.join(st.sep);
    }
    if (st.kind === 'flip') {
      Array.from(text).forEach(function (ch) { out += mapChar(ch, st); });
      return Array.from(out).reverse().join('');
    }
    Array.from(text).forEach(function (ch) { out += mapChar(ch, st); });
    return out;
  }

  /* ---------------- gradient engine ---------------- */
  function hexToRgb(hex) {
    if (typeof hex !== 'string') return null;
    var h = hex.trim().replace(/^#/, '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    function c(v) { var s = Math.max(0, Math.min(255, Math.round(v))).toString(16); return s.length === 1 ? '0' + s : s; }
    return ('#' + c(r) + c(g) + c(b)).toUpperCase();
  }
  function lerpStops(stops, t) {
    if (!stops.length) return [0, 0, 0];
    if (stops.length === 1 || t <= 0) return stops[0].slice();
    if (t >= 1) return stops[stops.length - 1].slice();
    var seg = (stops.length - 1) * t;
    var i = Math.min(Math.floor(seg), stops.length - 2);
    var u = seg - i, a = stops[i], b = stops[i + 1];
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }
  function gradientCode(text, colors, formats, nickname) {
    var stops = (colors || []).map(hexToRgb).filter(Boolean);
    if (typeof text !== 'string' || text === '' || stops.length === 0) return { full: '', colorsOnly: '' };
    var fmt = (formats || []).map(function (f) { return '\u00A7' + f; }).join('');
    var chars = Array.from(text);
    var total = 0;
    chars.forEach(function (c) { if (c !== ' ' && c !== '\u00A0') total++; });
    var full = '', colorsOnly = '', idx = 0;
    chars.forEach(function (ch) {
      if (ch === ' ' || ch === '\u00A0') { full += ' '; return; } // spaces stay uncolored
      var t = total > 1 ? idx / (total - 1) : 0;
      var rgb = lerpStops(stops, t);
      var hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
      full += '&#' + hex.slice(1) + fmt + ch;
      colorsOnly += '&#' + hex.slice(1);
      idx++;
    });
    return { full: nickname ? '/nickname ' + full : full, colorsOnly: colorsOnly };
  }

  /* ---------------- Minecraft color-code parser (&#RRGGBB + legacy &0-&f) ---------------- */
  var LEGACY_COLORS = {
    '0': '#000000', '1': '#0000AA', '2': '#00AA00', '3': '#00AAAA',
    '4': '#AA0000', '5': '#AA00AA', '6': '#FFAA00', '7': '#AAAAAA',
    '8': '#555555', '9': '#5555FF', 'a': '#55FF55', 'b': '#55FFFF',
    'c': '#FF5555', 'd': '#FF55FF', 'e': '#FFFF55', 'f': '#FFFFFF'
  };

  function parseMcString(str) {
    // vanilla behavior: a color code resets formatting; style codes carry the current color
    var spans = [];
    var cur = { text: '', color: null, bold: false, italic: false, underline: false, strike: false, obf: false };
    function flush() { if (cur.text !== '') spans.push(cur); }
    function fresh(color, keepStyles) {
      cur = {
        text: '', color: color,
        bold: keepStyles ? cur.bold : false,
        italic: keepStyles ? cur.italic : false,
        underline: keepStyles ? cur.underline : false,
        strike: keepStyles ? cur.strike : false,
        obf: keepStyles ? cur.obf : false
      };
    }
    if (typeof str !== 'string') return spans;
    var i = 0;
    while (i < str.length) {
      var ch = str.charAt(i);
      if ((ch === '&' || ch === '\u00A7') && i + 1 < str.length) {
        var nx = str.charAt(i + 1);
        if (nx === '#' && i + 7 < str.length && /^[0-9a-fA-F]{6}$/.test(str.substr(i + 2, 6))) {
          flush();
          fresh('#' + str.substr(i + 2, 6).toUpperCase(), false);
          i += 8;
          continue;
        }
        var c = nx.toLowerCase();
        if (LEGACY_COLORS[c]) {
          flush();
          fresh(LEGACY_COLORS[c], false);
          i += 2;
          continue;
        }
        if (c === 'l' || c === 'o' || c === 'n' || c === 'm' || c === 'k' || c === 'r') {
          flush();
          if (c === 'r') { fresh(null, false); }
          else {
            fresh(cur.color, true);
            if (c === 'l') cur.bold = true;
            else if (c === 'o') cur.italic = true;
            else if (c === 'n') cur.underline = true;
            else if (c === 'm') cur.strike = true;
            else cur.obf = true;
          }
          i += 2;
          continue;
        }
      }
      cur.text += ch;
      i++;
    }
    flush();
    return spans;
  }

  /* ---------------- exports (pure core, testable in Node) ---------------- */
  var CORE = {
    STYLES: STYLES,
    hasStyle: function (id) { return Object.prototype.hasOwnProperty.call(STYLES, id); },
    convert: convert,
    hexToRgb: hexToRgb,
    rgbToHex: rgbToHex,
    lerpStops: lerpStops,
    gradientCode: gradientCode,
    parseMcString: parseMcString
  };

  /* ================= Part 2: browser bootstrap ================= */
  if (typeof window !== 'undefined' && typeof document !== 'undefined' && typeof window.fetch === 'function') {

    var DATA = null;
    var ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
    var ICON_DRAG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="5" r="1.6"/><circle cx="15" cy="5" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="19" r="1.6"/><circle cx="15" cy="19" r="1.6"/></svg>';
    var ICON_UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 15l-6-6-6 6"/></svg>';
    var ICON_DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    var ICON_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>';
    var ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    var ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>';

    function $(s, r) { return (r || document).querySelector(s); }
    function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

    fetch('data.json?v=' + (window.VOID_VERSION || '10'), { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) { DATA = data; window.voidDataLoaded = true; document.dispatchEvent(new Event('void:data')); init(); })
      .catch(function () {
        // ranks.html is fully self-contained (embedded ranks + strings): it still works
        // without data.json — e.g. when opened via file:// or with a broken upload.
        var page = document.body.getAttribute('data-page');
        if (page === 'ranks' && window.VOID_RANKS && window.VOID_RANKS.length) {
          DATA = null;
          init();
          return;
        }
        document.body.insertAdjacentHTML('beforeend',
          '<div class="fatal"><div><h2>VOID</h2><p>data.json could not be loaded.<br>Open this site over HTTP (GitHub Pages or a local server) &mdash; browsers block fetch() when index.html is opened directly from the file system.</p></div></div>');
      });

    /* ---- state ---- */
    var lang = 'fa', theme = 'dark', dragIdx = null;
    try {
      theme = localStorage.getItem('void-theme') || 'dark';
      lang = localStorage.getItem('void-lang') || 'fa';
    } catch (e) { /* private mode */ }

    /* ---- i18n ---- */
    function t(path) {
      var parts = path.split('.');
      var o = DATA && DATA[lang];
      for (var i = 0; i < parts.length; i++) { if (o == null) break; o = o[parts[i]]; }
      if (o !== undefined && o !== null) return o;
      // fallback: ranks.html embeds its own strings so it works even without data.json
      o = window.VOID_FALLBACK_I18N && window.VOID_FALLBACK_I18N[lang];
      for (var j = 0; j < parts.length; j++) { if (o == null) break; o = o[parts[j]]; }
      return o === undefined || o === null ? path : o;
    }
    function applyI18n() {
      $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
      $$('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
      $$('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
      document.documentElement.lang = lang;
      document.documentElement.dir = t('dir');
      document.title = t('docTitle');
      var lt = $('#lang-toggle');
      if (lt) lt.textContent = lang === 'fa' ? 'EN' : 'FA';
    }

    /* ---- toast ---- */
    function toast(msg) {
      var root = $('#toast-root'); if (!root) return;
      var d = document.createElement('div');
      d.className = 'toast'; d.textContent = msg;
      root.appendChild(d);
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2400);
    }

    /* ---- clipboard ---- */
    function copyText(text, okMsg) {
      function fallback() {
        try {
          var ta = document.createElement('textarea');
          ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select();
          var ok = false;
          try { ok = document.execCommand('copy'); } catch (e) {}
          document.body.removeChild(ta);
          toast(ok ? okMsg : t('toast.copyFail'));
        } catch (e) { toast(t('toast.copyFail')); }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, fallback);
      } else fallback();
    }

    /* ---- theme ---- */
    function refreshThemeBtn() {
      var tt = $('#theme-toggle');
      if (!tt) return;
      tt.innerHTML = theme === 'dark' ? ICON_SUN : ICON_MOON;
      tt.setAttribute('aria-label', t(theme === 'dark' ? 'a11y.themeToLight' : 'a11y.themeToDark'));
    }
    function setTheme(next) {
      theme = next;
      document.documentElement.setAttribute('data-theme', theme);
      try { localStorage.setItem('void-theme', theme); } catch (e) {}
      refreshThemeBtn();
    }

    /* ---- language ---- */
    function setLang(next) {
      lang = next;
      try { localStorage.setItem('void-lang', lang); } catch (e) {}
      applyI18n();
      refreshThemeBtn();
      var page = document.body.getAttribute('data-page');
      if (page === 'fonts') renderFonts();
      if (page === 'minecraft') renderMcAll();
      if (page === 'ranks') renderRanks();
    }

    /* ---- 3D tilt ---- */
    function initTilt() {
      if (window.matchMedia && window.matchMedia('(hover: none)').matches) return;
      $$('.tilt').forEach(function (card) {
        card.addEventListener('mousemove', function (e) {
          var r = card.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          card.style.setProperty('--ry', ((px - 0.5) * 10).toFixed(2) + 'deg');
          card.style.setProperty('--rx', ((0.5 - py) * 10).toFixed(2) + 'deg');
          card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
          card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        });
        card.addEventListener('mouseleave', function () {
          card.style.setProperty('--rx', '0deg');
          card.style.setProperty('--ry', '0deg');
        });
      });
    }

    /* ================= FONTS PAGE ================= */
    var fText, fSearch, fSize, fGrid, fCount, fEmpty, fNoRes;
    function initFonts() {
      fText = $('#font-input'); fSearch = $('#font-search'); fSize = $('#font-size');
      fGrid = $('#styles-grid'); fCount = $('#style-count');
      fEmpty = $('#fonts-empty'); fNoRes = $('#fonts-noresults');
      if (!fGrid) return;
      fText.addEventListener('input', renderFonts);
      fSearch.addEventListener('input', renderFonts);
      fSize.addEventListener('input', renderFonts);
      renderFonts();
    }
    function renderFonts() {
      var text = fText.value;
      var q = fSearch.value.trim().toLowerCase();
      var size = fSize.value;
      $('#size-value').textContent = size + 'px';
      fGrid.innerHTML = '';
      var shown = 0;
      DATA.styleOrder.forEach(function (id) {
        var nameFa = DATA.fa.styles[id] || id;
        var nameEn = DATA.en.styles[id] || id;
        if (q && nameFa.toLowerCase().indexOf(q) === -1 && nameEn.toLowerCase().indexOf(q) === -1) return;
        shown++;
        var name = DATA[lang].styles[id] || id;
        var card = document.createElement('div');
        card.className = 'glass glow-hover style-card';
        card.innerHTML =
          '<div class="style-head"><span class="style-name"></span>' +
          '<button type="button" class="copy-btn">' + ICON_COPY + '<span class="copy-label"></span></button></div>' +
          '<div class="style-preview"></div>';
        card.querySelector('.style-name').textContent = name;
        var btn = card.querySelector('.copy-btn');
        btn.querySelector('.copy-label').textContent = t('fonts.copy');
        btn.setAttribute('aria-label', t('a11y.copy') + ' \u2014 ' + name);
        var pv = card.querySelector('.style-preview');
        pv.textContent = CORE.convert(text, id);
        pv.style.fontSize = size + 'px';
        btn.addEventListener('click', function () { copyText(pv.textContent, t('toast.copied')); });
        fGrid.appendChild(card);
      });
      fCount.textContent = t('fonts.countText').replace('{n}', String(shown));
      fEmpty.hidden = text.length > 0;
      fNoRes.hidden = text.length === 0 || shown > 0;
    }

    /* ================= MINECRAFT PAGE ================= */
    var mc = { colors: [], formats: { l: false, o: false, n: false, m: false, k: false }, nickname: false, obfTimer: null };
    var PALETTE_FALLBACK = ['#A855F7', '#22D3EE', '#F472B6', '#34D399', '#FBBF24', '#60A5FA', '#F87171', '#A3E635', '#FB923C', '#C084FC'];
    var OBF_CHARS = '#@%&$?!*/\\<>{}[]+=~0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';

    function initMinecraft() {
      mc.colors = ['#5B0EBF', '#8B2FFF', '#C77DFF'];
      $('#mc-text').addEventListener('input', renderMcOutputs);
      $('#add-color').addEventListener('click', addColor);
      $('#nickname-toggle').addEventListener('change', function (e) { mc.nickname = e.target.checked; renderMcOutputs(); });
      $$('.fmt-pill').forEach(function (pill) {
        pill.addEventListener('click', function () {
          var f = pill.getAttribute('data-fmt');
          mc.formats[f] = !mc.formats[f];
          pill.classList.toggle('on', mc.formats[f]);
          renderMcOutputs();
        });
      });
      var wrap = $('#presets');
      DATA.presets.forEach(function (p) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'preset-chip' + (p.id === 'voidPurple' ? ' active' : '');
        b.setAttribute('data-preset', p.id);
        b.innerHTML = '<span class="preset-grad" style="background:linear-gradient(90deg,' + p.colors.join(',') + ')"></span><span class="preset-name"></span>';
        b.querySelector('.preset-name').textContent = DATA[lang].minecraft.presets[p.id] || p.id;
        b.addEventListener('click', function () {
          mc.colors = p.colors.slice();
          $$('.preset-chip').forEach(function (c) { c.classList.remove('active'); });
          b.classList.add('active');
          renderColorRows();
          renderMcOutputs();
          toast(t('toast.presetApplied'));
        });
        wrap.appendChild(b);
      });
      renderColorRows();
      renderMcOutputs();
    }

    function addColor() {
      if (mc.colors.length >= 10) { toast(t('toast.maxColors')); return; }
      mc.colors.push(PALETTE_FALLBACK[mc.colors.length % PALETTE_FALLBACK.length]);
      renderColorRows();
      renderMcOutputs();
    }
    function removeColor(i) {
      if (mc.colors.length <= 2) { toast(t('toast.minColors')); return; }
      mc.colors.splice(i, 1);
      renderColorRows();
      renderMcOutputs();
    }
    function moveColor(i, dir) {
      var j = i + dir;
      if (j < 0 || j >= mc.colors.length) return;
      var tmp = mc.colors[i]; mc.colors[i] = mc.colors[j]; mc.colors[j] = tmp;
      renderColorRows();
      renderMcOutputs();
    }
    function normalizeHex(v) {
      if (typeof v !== 'string') return null;
      var s = v.trim();
      if (s.charAt(0) !== '#') s = '#' + s;
      if (/^#[0-9a-fA-F]{3}$/.test(s)) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
      if (!/^#[0-9a-fA-F]{6}$/.test(s)) return null;
      return s.toUpperCase();
    }
    function setHex(i, val) {
      var v = normalizeHex(val);
      if (v === null) return; // ignore while typing a partial hex
      mc.colors[i] = v;
      var row = $('#color-rows').children[i];
      if (row) {
        var p = row.querySelector('input[type="color"]'), h = row.querySelector('.hex-input');
        if (p && p.value.toUpperCase() !== v) p.value = v;
        if (h && h.value.toUpperCase() !== v && document.activeElement !== h) h.value = v;
      }
      renderMcOutputs();
    }
    function renderColorRows() {
      var box = $('#color-rows');
      box.innerHTML = '';
      mc.colors.forEach(function (hex, i) {
        var safe = normalizeHex(hex) || '#000000';
        var row = document.createElement('div');
        row.className = 'color-row';
        row.draggable = true;
        row.setAttribute('data-index', String(i));
        row.innerHTML =
          '<span class="drag-handle" aria-hidden="true">' + ICON_DRAG + '</span>' +
          '<input type="color" value="' + safe + '">' +
          '<input type="text" class="hex-input" maxlength="7" value="' + safe + '">' +
          '<span class="color-index">' + (i + 1) + '</span>' +
          '<span class="row-btns">' +
          '<button type="button" class="mini-btn" data-move="-1">' + ICON_UP + '</button>' +
          '<button type="button" class="mini-btn" data-move="1">' + ICON_DOWN + '</button>' +
          '<button type="button" class="mini-btn danger" data-del="1">' + ICON_TRASH + '</button>' +
          '</span>';
        var picker = row.querySelector('input[type="color"]');
        var hexIn = row.querySelector('.hex-input');
        var up = row.querySelector('[data-move="-1"]');
        var down = row.querySelector('[data-move="1"]');
        var del = row.querySelector('[data-del]');
        picker.setAttribute('aria-label', t('minecraft.colorsLabel') + ' ' + (i + 1));
        hexIn.setAttribute('aria-label', t('minecraft.colorsLabel') + ' ' + (i + 1));
        up.setAttribute('aria-label', t('minecraft.moveUp'));
        down.setAttribute('aria-label', t('minecraft.moveDown'));
        del.setAttribute('aria-label', t('minecraft.removeColor'));
        picker.addEventListener('input', function () { setHex(i, picker.value); });
        hexIn.addEventListener('input', function () { setHex(i, hexIn.value); });
        up.addEventListener('click', function () { moveColor(i, -1); });
        down.addEventListener('click', function () { moveColor(i, 1); });
        del.addEventListener('click', function () { removeColor(i); });
        up.disabled = i === 0;
        down.disabled = i === mc.colors.length - 1;
        del.disabled = mc.colors.length <= 2;
        /* drag & drop reorder */
        row.addEventListener('dragstart', function (e) {
          dragIdx = i;
          row.classList.add('dragging');
          e.dataTransfer.effectAllowed = 'move';
          try { e.dataTransfer.setData('text/plain', String(i)); } catch (err) { /* IE */ }
        });
        row.addEventListener('dragend', function () {
          row.classList.remove('dragging');
          $$('#color-rows .color-row').forEach(function (r) { r.classList.remove('drag-over'); });
        });
        row.addEventListener('dragover', function (e) { e.preventDefault(); row.classList.add('drag-over'); });
        row.addEventListener('dragleave', function () { row.classList.remove('drag-over'); });
        row.addEventListener('drop', function (e) {
          e.preventDefault();
          row.classList.remove('drag-over');
          if (dragIdx === null || dragIdx === i) return;
          var c = mc.colors.splice(dragIdx, 1)[0];
          mc.colors.splice(i, 0, c);
          dragIdx = null;
          renderColorRows();
          renderMcOutputs();
        });
        box.appendChild(row);
      });
      $('#add-color').disabled = mc.colors.length >= 10;
    }

    function renderMcOutputs() {
      var text = $('#mc-text').value;
      var fmts = ['l', 'o', 'n', 'm', 'k'].filter(function (f) { return mc.formats[f]; });
      var res = CORE.gradientCode(text, mc.colors, fmts, mc.nickname);
      $('#out-full').textContent = res.full;
      $('#out-colors').textContent = res.colorsOnly;
      $('#copy-full').disabled = !res.full;
      $('#copy-colors').disabled = !res.colorsOnly;
      renderPreviews(text);
    }

    function renderPreviews(text) {
      var stops = mc.colors.map(CORE.hexToRgb).filter(Boolean);
      var big = $('#big-preview'), chat = $('#chat-text');
      big.innerHTML = '';
      chat.innerHTML = '';
      clearInterval(mc.obfTimer);
      if (!text || !stops.length) return;
      var chars = Array.from(text);
      var total = 0;
      chars.forEach(function (c) { if (c !== ' ' && c !== '\u00A0') total++; });
      var idx = 0;
      chars.forEach(function (ch) {
        var isSpace = ch === ' ' || ch === '\u00A0';
        var span = document.createElement('span');
        if (isSpace) {
          span.textContent = ' ';
          big.appendChild(span);
          chat.appendChild(span.cloneNode(true));
          return;
        }
        var frac = total > 1 ? idx / (total - 1) : 0;
        var rgb = CORE.lerpStops(stops, frac);
        span.textContent = mc.formats.k ? OBF_CHARS[0] : ch;
        span.style.color = CORE.rgbToHex(rgb[0], rgb[1], rgb[2]);
        span.style.fontWeight = mc.formats.l ? '700' : 'inherit';
        if (mc.formats.o) span.style.fontStyle = 'italic';
        if (mc.formats.n && mc.formats.m) span.style.textDecoration = 'underline line-through';
        else if (mc.formats.n) span.style.textDecoration = 'underline';
        else if (mc.formats.m) span.style.textDecoration = 'line-through';
        if (mc.formats.k) span.className = 'obf';
        big.appendChild(span);
        chat.appendChild(span.cloneNode(true));
        idx++;
      });
      if (mc.formats.k) {
        mc.obfTimer = setInterval(function () {
          $$('.obf').forEach(function (el) {
            el.textContent = OBF_CHARS[Math.floor(Math.random() * OBF_CHARS.length)];
          });
        }, 90);
      }
    }

    function renderMcAll() {
      $$('.preset-chip').forEach(function (chip) {
        var id = chip.getAttribute('data-preset');
        var nameEl = chip.querySelector('.preset-name');
        if (nameEl) nameEl.textContent = DATA[lang].minecraft.presets[id] || id;
      });
      if (mc.colors.length) { renderColorRows(); renderMcOutputs(); }
    }

    /* ================= RANKS PAGE ================= */
    function rankCode(r, uname) {
      // split/join instead of replace() so "$" in a username can never inject patterns
      return uname ? r.code.split('Name').join(uname) : r.code;
    }
    /* user-made custom ranks (localStorage) — appended after the built-in list */
    var CUSTOM_LS = 'void-custom-ranks';
    function loadCustomRanks() {
      try {
        var arr = JSON.parse(localStorage.getItem(CUSTOM_LS) || '[]');
        if (!Array.isArray(arr)) return [];
        return arr.filter(function (r) { return r && r.id && r.label && r.code; }).map(function (r) {
          return { id: String(r.id), group: String(r.group || 'highranks'), label: String(r.label), code: String(r.code), custom: true };
        });
      } catch (e) { return []; }
    }
    function saveCustomRanks(list) {
      try {
        localStorage.setItem(CUSTOM_LS, JSON.stringify(list.map(function (r) {
          return { id: r.id, group: r.group, label: r.label, code: r.code };
        })));
      } catch (e) { /* storage blocked — custom ranks just won't persist */ }
    }
    function ranksSource() {
      // built-ins are embedded in ranks.html (window.VOID_RANKS); data.json rankList is the fallback.
      // This way the built-in ranks can never disappear, even with a stale or partial data.json.
      var base = (window.VOID_RANKS && window.VOID_RANKS.length) ? window.VOID_RANKS : ((DATA && DATA.rankList) || []);
      return base.concat(loadCustomRanks());
    }
    function fillMcSpans(container, code) {
      CORE.parseMcString(code).forEach(function (sp) {
        var s = document.createElement('span');
        s.textContent = sp.text;
        if (sp.color) s.style.color = sp.color;
        if (sp.bold) s.style.fontWeight = '700';
        if (sp.italic) s.style.fontStyle = 'italic';
        if (sp.underline) s.style.textDecoration = 'underline';
        else if (sp.strike) s.style.textDecoration = 'line-through';
        container.appendChild(s);
      });
    }
    /* shared with auth.js / panel.html */
    window.fillMcSpans = fillMcSpans;
    window.voidToast = toast;
    window.voidT = t;
    window.voidRankBase = function () {
      return (window.VOID_RANKS && window.VOID_RANKS.length) ? window.VOID_RANKS.slice() : ((DATA && DATA.rankList) || []);
    };
    /* "+" button + modal: ask for category / rank name / code, then store it in localStorage */
    function initRankModal() {
      var fab = $('#add-rank-fab'), overlay = $('#rank-modal');
      if (!fab || !overlay) return;
      var cat = $('#rank-cat'), label = $('#rank-label'), code = $('#rank-code');
      var prev = $('#rank-modal-preview'), addBtn = $('#rank-add-btn');
      var cancelBtn = $('#rank-cancel-btn'), closeBtn = $('#rank-close-btn');
      function renderPreview() {
        prev.innerHTML = '';
        fillMcSpans(prev, code.value.trim() || '&#a855f7&lSample &7Name');
      }
      function openModal() {
        overlay.hidden = false;
        renderPreview();
        label.focus();
      }
      function closeModal() { overlay.hidden = true; }
      function addCustom() {
        var lab = label.value.trim(), cod = code.value.trim();
        if (!lab || !cod) { toast(t('ranksPage.needLabelCode')); return; }
        var list = loadCustomRanks();
        list.push({
          id: 'custom-' + Date.now().toString(36),
          group: RANK_SECTIONS.some(function (s) { return s.key === cat.value; }) ? cat.value : 'highranks',
          label: lab,
          code: cod // keep the raw code; rankCode() bakes the username in at render time
        });
        saveCustomRanks(list);
        label.value = '';
        code.value = '';
        renderRanks();
        closeModal();
        toast(t('ranksPage.rankAdded'));
      }
      fab.addEventListener('click', openModal);
      cancelBtn.addEventListener('click', closeModal);
      closeBtn.addEventListener('click', closeModal);
      overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });
      code.addEventListener('input', renderPreview);
      addBtn.addEventListener('click', addCustom);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !overlay.hidden) closeModal(); });
    }

    function initRanks() {
      var nameIn = $('#rank-name'), copyAll = $('#copy-all-ranks');
      if (!nameIn || !copyAll) return;
      nameIn.addEventListener('input', renderRanks);
      copyAll.addEventListener('click', function () {
        var uname = nameIn.value.trim();
        var list = ranksSource();
        if (!list.length) { toast(t('ranksPage.empty')); return; }
        var all = list.map(function (r) { return rankCode(r, uname); }).join('\n');
        copyText(all, t('ranksPage.copyAll') + ' \u2014 ' + t('toast.copied'));
      });
      renderRanks();
      initRankModal();
    }
    var RANK_SECTIONS = [
      { key: 'highranks', sel: '#ranks-highranks' },
      { key: 'admins', sel: '#ranks-admins' },
      { key: 'mods', sel: '#ranks-mods' },
      { key: 'helpers', sel: '#ranks-helpers' },
      { key: 'member', sel: '#ranks-member' }
    ];
    function renderRanks() {
      var nameIn = $('#rank-name');
      if (!nameIn) return;
      var grids = {}, ready = true;
      RANK_SECTIONS.forEach(function (s) {
        grids[s.key] = $(s.sel);
        if (!grids[s.key]) ready = false;
      });
      if (!ready) return;
      var uname = nameIn.value.trim();
      var list = ranksSource();
      RANK_SECTIONS.forEach(function (s) { grids[s.key].innerHTML = ''; });
      var copyAll = $('#copy-all-ranks');
      if (copyAll) copyAll.disabled = !list.length;
      list.forEach(function (r) {
        var code = rankCode(r, uname);
        var card = document.createElement('div');
        card.className = 'glass glow-hover rank-card';
        card.innerHTML =
          '<div class="rank-head"><span class="rank-name"></span><span class="rank-actions">' +
          '<button type="button" class="copy-btn">' + ICON_COPY + '<span class="copy-label"></span></button>' +
          (r.custom ? '<button type="button" class="del-rank">&times;</button>' : '') +
          '</span></div>' +
          '<div class="rank-preview"></div>' +
          '<div class="rank-code" title="click to select the whole code"></div>';
        card.querySelector('.rank-name').textContent = r.label;
        var btn = card.querySelector('.copy-btn');
        btn.querySelector('.copy-label').textContent = t('fonts.copy');
        btn.setAttribute('aria-label', t('a11y.copy') + ' \u2014 ' + r.label);
        fillMcSpans(card.querySelector('.rank-preview'), code);
        // raw code is always visible + single click selects it entirely (manual copy fallback)
        card.querySelector('.rank-code').textContent = code;
        // each button closes over ITS OWN rank's code — copy always matches the clicked card
        btn.addEventListener('click', function () { copyText(code, r.label + ' \u2014 ' + t('toast.copied')); });
        if (r.custom) {
          var del = card.querySelector('.del-rank');
          del.setAttribute('aria-label', t('ranksPage.delRank') + ' \u2014 ' + r.label);
          del.addEventListener('click', function () {
            saveCustomRanks(loadCustomRanks().filter(function (x) { return x.id !== r.id; }));
            renderRanks();
            toast(t('ranksPage.rankDeleted'));
          });
        }
        (grids[r.group] || grids.highranks).appendChild(card);
      });
      if (!list.length) {
        var empty = document.createElement('div');
        empty.className = 'no-results';
        empty.textContent = t('ranksPage.empty');
        grids.highranks.appendChild(empty);
      }
      var countEl = $('#rank-count');
      if (countEl) countEl.textContent = t('ranksPage.countText').replace('{n}', String(list.length));
    }

    /* ---- home page extras: seamless scrolling strip of all ranks (Name shown as IRMC) ---- */
    function initHome() {
      var track = $('#rank-strip-track');
      if (!track) return;
      track.innerHTML = '';
      var list = (DATA && DATA.rankList && DATA.rankList.length) ? DATA.rankList : (window.VOID_RANKS || []);
      // two identical groups + item margins => translateX(-50%) loops perfectly:
      // ranks leave on the left and re-enter from the right without a jump
      for (var pass = 0; pass < 2; pass++) {
        var group = document.createElement('div');
        group.className = 'marquee-group';
        list.forEach(function (r) {
          var s = document.createElement('span');
          s.className = 'marquee-item';
          fillMcSpans(s, r.code.split('Name').join('IRMC'));
          group.appendChild(s);
        });
        track.appendChild(group);
      }
      /* rAF-driven loop instead of a CSS keyframe: works on old laptops and
         low-end phones, auto-slows on weak GPUs and drops to a cheap stepped
         scroll when frames are hopeless. Tab hidden → paused (saves battery). */
      function measure() {
        var g = track.querySelector('.marquee-group');
        if (!g) return 0;
        var w = Math.round(g.getBoundingClientRect().width);
        if (w > 0) track.style.setProperty('--marquee-half', '-' + w + 'px');
        return w;
      }
      var half = measure(), pos = 0, last = performance.now();
      var fpsAcc = 0, fpsN = 0;
      var slow = document.documentElement.classList.contains('perf-low') ? 0.55 : 1;
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return; /* static strip */
      track.classList.add('mq-js'); /* disables the CSS keyframe; rAF owns the transform */
      function stepped() { /* fallback for very old hardware: jump every 3.2s */
        setInterval(function () {
          if (document.hidden) return;
          pos -= half || 240;
          if (half && -pos >= half) pos += half;
          track.style.transform = 'translate3d(' + pos + 'px,0,0)';
        }, 3200);
      }
      function frame(now) {
        var dt = Math.min(now - last, 100);
        last = now;
        if (!document.hidden && half > 0) {
          pos -= 42 * slow * dt / 1000;
          if (-pos >= half) pos += half;
          track.style.transform = 'translate3d(' + pos + 'px,0,0)';
        }
        if (!document.hidden) { /* fps watchdog */
          fpsAcc += dt; fpsN++;
          if (fpsN >= 48) {
            var avg = fpsAcc / fpsN;
            if (avg > 55) { stepped(); return; }               /* < ~18fps → stepped mode */
            if (avg > 30) slow = Math.max(slow * 0.55, 0.25);  /* smooth but slower */
            fpsAcc = 0; fpsN = 0;
          }
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
      setTimeout(measure, 400);
      setTimeout(measure, 1500);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
      window.addEventListener('resize', function () { half = measure(); });
    }

    /* ---- footer connect cards (Telegram + IranMinecraft site) on every page ---- */
    function initFooter() {
      var slot = $('#footer-connect');
      if (!slot || slot.dataset.done) return;
      slot.dataset.done = '1';
      slot.innerHTML =
        '<div class="connect-grid">' +
        '<a class="glass connect-card" href="https://t.me/+ofdb_pUc-VFjMDA0" target="_blank" rel="noopener">' +
        '<svg class="connect-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="#26A5E4" d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91 1.177-1.227 5.204-4.982 5.204-4.982.147-.139.33-.299.242-.475-.095-.18-.338-.155-.543-.096-.26.075-3.72 2.365-5.26 3.378-.384.253-.734.39-1.03.38-.417-.012-1.204-.232-1.793-.424-.72-.235-1.293-.36-1.245-.76.025-.208.312-.422.869-.64 3.404-1.484 5.674-2.464 6.808-2.94 3.252-1.352 3.926-1.587 4.36-1.594z"/></svg>' +
        '<div class="connect-info"><b data-i18n="home.telegramTitle">تلگرام IRMC</b>' +
        '<span class="note-mini" data-i18n="home.telegramSub">عضویت در گروه تلگرام</span></div>' +
        '<span class="connect-go" aria-hidden="true">←</span></a>' +
        '<div class="glass connect-card">' +
        '<a class="connect-link" href="https://iranminecraft.com/" target="_blank" rel="noopener" data-i18n-aria="home.siteTitle">' +
        '<img class="connect-img" src="iran-minecraft.png" alt="IRMC" width="56" height="56" loading="lazy"></a>' +
        '<div class="connect-info"><b data-i18n="home.siteTitle">سایت ایران ماینکرفت</b>' +
        '<span class="ip-row"><code class="ip-chip" dir="ltr">https://iranminecraft.com/</code>' +
        '<button id="copy-site-url" class="mini ok" type="button" data-i18n="home.copyUrl">کپی لینک</button></span></div>' +
        '<span class="connect-go" aria-hidden="true">←</span></div>' +
        '</div>';
      var urlBtn = $('#copy-site-url');
      if (urlBtn) urlBtn.addEventListener('click', function () { copyText('https://iranminecraft.com/', t('toast.copied')); });
    }

    /* ---- IRMC Staff's: auto-sliding team carousel (one card every 3s) ---- */
    var STAFF_ROLE_COLORS = {
      'Owner': '#A259FF', 'Tech Leader': '#22D3EE', 'Manager': '#C85CFF',
      'Senior Admin': '#FF6B6B', 'Head Helper': '#FFA3A3', 'Admin': '#FF4545',
      'Junior Admin': '#FF7B7B', 'Head Mod': '#30D5C8', 'T Dev': '#FF9E2C',
      'Jr Dev': '#FFC933', 'Mod': '#30D5C8', 'Helper': '#3EE84E',
      'Head Builder': '#F5A623', 'Head Media': '#EC4899'
    };
    function staffRgba(hex, a) {
      var v = parseInt(hex.slice(1), 16);
      return 'rgba(' + ((v >> 16) & 255) + ',' + ((v >> 8) & 255) + ',' + (v & 255) + ',' + a + ')';
    }
    function initStaff() {
      var track = $('#staff-track');
      if (!track || !window.VOID_STAFF || !window.VOID_STAFF.length) return;
      var box = $('#staff-carousel');
      if (!box) return;
      var staff = window.VOID_STAFF;
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      function cardFor(m) {
        var card = document.createElement('div');
        card.className = 'staff-card glass';
        var color = m.c || '#A855F7';
        var av = document.createElement('div');
        av.className = 'staff-avatar' + (m.a ? '' : ' no-img');
        av.style.borderColor = staffRgba(color, 0.55);
        av.style.boxShadow = '0 0 14px ' + staffRgba(color, 0.30);
        if (m.a) {
          var img = document.createElement('img');
          img.src = m.a; img.alt = m.n; img.loading = 'lazy'; img.width = 96; img.height = 96;
          img.addEventListener('error', function () { img.remove(); av.classList.add('no-img'); });
          av.appendChild(img);
        }
        var letter = document.createElement('span');
        letter.textContent = m.n.charAt(0);
        letter.style.color = color;
        letter.style.background = staffRgba(color, 0.14);
        av.appendChild(letter);
        var info = document.createElement('div');
        info.className = 'staff-info';
        var name = document.createElement('b');
        name.className = 'staff-name';
        name.textContent = m.n;
        var roles = document.createElement('div');
        roles.className = 'staff-roles';
        String(m.r).split('·').forEach(function (role) {
          var s = document.createElement('span');
          s.textContent = role.trim();
          s.style.color = STAFF_ROLE_COLORS[role.trim()] || color;
          roles.appendChild(s);
        });
        info.appendChild(name);
        info.appendChild(roles);
        card.appendChild(av);
        card.appendChild(info);
        return card;
      }
      track.innerHTML = '';
      staff.forEach(function (m) { track.appendChild(cardFor(m)); });
      if (reduce) return;
      staff.forEach(function (m) { track.appendChild(cardFor(m)); });
      var idx = 0, timer = null;
      function step() {
        var card = track.children[0];
        if (!card) return;
        var gap = parseFloat(getComputedStyle(track).columnGap) || 14;
        idx++;
        track.style.transform = 'translateX(' + (-idx * (card.getBoundingClientRect().width + gap)) + 'px)';
        if (idx >= staff.length) {
          setTimeout(function () {
            track.style.transition = 'none';
            track.style.transform = 'translateX(0)';
            void track.offsetWidth;
            track.style.transition = '';
            idx = 0;
          }, 620);
        }
      }
      function play() { if (!timer) timer = setInterval(step, 3000); }
      function pause() { clearInterval(timer); timer = null; }
      box.addEventListener('mouseenter', pause);
      box.addEventListener('mouseleave', play);
      document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); else play(); });
      play();
    }

    /* ---- mobile navigation (hamburger) ---- */
    function initNav() {
      var btn = $('#nav-toggle'), menu = $('#nav-menu');
      if (!btn || !menu) return;
      function close() {
        document.body.classList.remove('nav-open');
        btn.setAttribute('aria-expanded', 'false');
      }
      btn.addEventListener('click', function () {
        var open = !document.body.classList.contains('nav-open');
        document.body.classList.toggle('nav-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      $$('a', menu).forEach(function (a) { a.addEventListener('click', close); });
      document.addEventListener('click', function (e) {
        if (document.body.classList.contains('nav-open') && !(e.target.closest && e.target.closest('.site-header'))) close();
      });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    }

    /* ---- decorative background particles that flee from the cursor ---- */
    function initParticles() {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var canvas = document.createElement('canvas');
      canvas.className = 'fx-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      var ctx = canvas.getContext('2d');
      var W = 0, H = 0;
      var DPR = Math.min(window.devicePixelRatio || 1, 2);
      var dots = [];
      var mouse = { x: -9999, y: -9999 };
      var R = 110; /* flee radius, px */

      function resize() {
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = Math.round(W * DPR);
        canvas.height = Math.round(H * DPR);
        canvas.style.width = W + 'px';
        canvas.style.height = H + 'px';
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        var want = Math.max(30, Math.min(90, Math.round((W * H) / 16000)));
        while (dots.length > want) dots.pop();
        while (dots.length < want) {
          dots.push({
            x: Math.random() * W, y: Math.random() * H,
            vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5,
            r: 0.8 + Math.random() * 1.6, a: 0.2 + Math.random() * 0.45
          });
        }
      }

      function step() {
        ctx.clearRect(0, 0, W, H);
        var light = document.documentElement.getAttribute('data-theme') === 'light';
        for (var i = 0; i < dots.length; i++) {
          var d = dots[i];
          var dx = d.x - mouse.x, dy = d.y - mouse.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < R && dist > 0.001) {
            var f = (1 - dist / R) * 1.7;
            d.vx += (dx / dist) * f;
            d.vy += (dy / dist) * f;
          }
          d.vx = d.vx * 0.94 + (Math.random() - 0.5) * 0.02;
          d.vy = d.vy * 0.94 + (Math.random() - 0.5) * 0.02;
          d.x += d.vx;
          d.y += d.vy;
          if (d.x < -12) d.x = W + 12; else if (d.x > W + 12) d.x = -12;
          if (d.y < -12) d.y = H + 12; else if (d.y > H + 12) d.y = -12;
          ctx.globalAlpha = Math.min(1, d.a + (dist < R ? (1 - dist / R) * 0.35 : 0));
          ctx.fillStyle = light ? 'rgba(124, 58, 237, 0.8)' : 'rgba(255, 255, 255, 0.9)';
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        requestAnimationFrame(step);
      }

      window.addEventListener('resize', resize);
      window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
      document.addEventListener('mouseleave', function () { mouse.x = -9999; mouse.y = -9999; });
      window.addEventListener('touchmove', function (e) {
        if (e.touches && e.touches[0]) { mouse.x = e.touches[0].clientX; mouse.y = e.touches[0].clientY; }
      }, { passive: true });
      resize();
      requestAnimationFrame(step);
    }

    /* ---- init ---- */
    function init() {
      document.documentElement.setAttribute('data-theme', theme);
      initFooter();
      applyI18n();
      refreshThemeBtn();
      initNav();
      initParticles();
      $('#lang-toggle').addEventListener('click', function () { setLang(lang === 'fa' ? 'en' : 'fa'); });
      $('#theme-toggle').addEventListener('click', function () { setTheme(theme === 'dark' ? 'light' : 'dark'); });
      initTilt();
      var page = document.body.getAttribute('data-page');
      if (page === 'home') { initHome(); initStaff(); }
      if (page === 'fonts') initFonts();
      if (page === 'minecraft') initMinecraft();
      if (page === 'ranks') initRanks();
    }

    /* copy buttons present on the minecraft page (static HTML) */
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('#copy-full, #copy-colors') : null;
      if (!btn) return;
      var box = btn.getAttribute('data-target') === 'colors' ? $('#out-colors') : $('#out-full');
      if (box && box.textContent) copyText(box.textContent, t('toast.copied'));
    });

    /* PWA: offline support (https, localhost) — iOS installs via "Add to Home Screen" */
    if ('serviceWorker' in navigator &&
        (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) { /* ignore */ }
    }

  } else if (typeof module !== 'undefined' && module.exports) {
    module.exports = CORE;
  }
})();
