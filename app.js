(function () {
  "use strict";

  var DATA = (window.MACROS || []).slice();

  /* ---------- i18n ---------- */
  var I18N = {
    pt: {
      htmlLang: "pt",
      subtitle: "Busca de siglas de patologia",
      placeholder: "Buscar por código ou termo clínico…",
      hint: "Digite um código (ex.: 336, ATYP, PNI) ou um termo (ex.: gleason, intraductal).",
      skip: "Pular para a busca",
      all: "Todas",
      results: function (n) { return n === 1 ? "1 sigla" : n + " siglas"; },
      noResults: "Nenhuma sigla encontrada.",
      copyCode: "Copiar código",
      copyText: "Copiar descrição",
      copiedCode: "Código copiado!",
      copiedText: "Descrição copiada!",
      footerSource: "Fonte:",
      footerCodes: "siglas",
      disclaimer: "Ferramenta de consulta de uso interno. As descrições são reproduzidas do documento original em inglês."
    },
    en: {
      htmlLang: "en",
      subtitle: "Pathology macro finder",
      placeholder: "Search by code or clinical term…",
      hint: "Type a code (e.g. 336, ATYP, PNI) or a term (e.g. gleason, intraductal).",
      skip: "Skip to search",
      all: "All",
      results: function (n) { return n === 1 ? "1 macro" : n + " macros"; },
      noResults: "No macros found.",
      copyCode: "Copy code",
      copyText: "Copy description",
      copiedCode: "Code copied!",
      copiedText: "Description copied!",
      footerSource: "Source:",
      footerCodes: "macros",
      disclaimer: "Internal reference tool. Descriptions are reproduced from the original English document."
    }
  };

  // Display names for the 6 main categories (interface translation only).
  var CAT_LABELS = {
    "PROSTATE":  { pt: "Próstata",  en: "Prostate" },
    "BLADDER":   { pt: "Bexiga",    en: "Bladder" },
    "KIDNEY":    { pt: "Rim",       en: "Kidney" },
    "TESTICLE":  { pt: "Testículo", en: "Testicle" },
    "ADRENAL":   { pt: "Adrenal",   en: "Adrenal" },
    "GENERAL":   { pt: "Geral",     en: "General" }
  };

  var CATEGORY_ORDER = [];
  DATA.forEach(function (m) {
    if (CATEGORY_ORDER.indexOf(m.category) === -1) CATEGORY_ORDER.push(m.category);
  });

  var lang = (function () {
    var saved = localStorage.getItem("gu-lang");
    if (saved === "pt" || saved === "en") return saved;
    return (navigator.language || "pt").toLowerCase().indexOf("pt") === 0 ? "pt" : "en";
  })();

  function t() { return I18N[lang]; }
  function catLabel(cat) {
    return (CAT_LABELS[cat] && CAT_LABELS[cat][lang]) || cat;
  }

  /* ---------- normalization & search index ---------- */
  function norm(s) {
    return (s || "")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // strip accents
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  DATA.forEach(function (m) {
    m._code = norm(m.code);
    m._desc = norm(m.description);
    m._cat = norm(m.category) + " " + norm(catLabel(m.category));
    m._all = m._code + " " + m._desc + " " + norm(m.subcategory) + " " + m._cat;
  });

  /* ---------- DOM ---------- */
  var $search = document.getElementById("search");
  var $clear = document.getElementById("clear-btn");
  var $filters = document.getElementById("filters");
  var $results = document.getElementById("results");
  var $empty = document.getElementById("empty");
  var $count = document.getElementById("result-count");
  var $toast = document.getElementById("toast");

  var activeCategory = "ALL";
  var query = "";

  /* ---------- rendering ---------- */
  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Highlight query terms in a plain string.
  function highlight(text, terms) {
    var safe = escapeHtml(text);
    if (!terms.length) return safe;
    var pattern = terms
      .filter(Boolean)
      .map(function (term) { return term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); })
      .sort(function (a, b) { return b.length - a.length; })
      .join("|");
    if (!pattern) return safe;
    try {
      var re = new RegExp("(" + pattern + ")", "gi");
      return safe.replace(re, "<mark>$1</mark>");
    } catch (e) { return safe; }
  }

  function scoreMatch(m, terms) {
    // Returns null if not all terms match; otherwise a sortable score (lower = better).
    var score = 0;
    for (var i = 0; i < terms.length; i++) {
      var term = terms[i];
      if (m._all.indexOf(term) === -1) return null;
      if (m._code === term) score += 0;
      else if (m._code.indexOf(term) === 0) score += 1;
      else if (m._code.indexOf(term) !== -1) score += 2;
      else if ((" " + m._desc).indexOf(" " + term) !== -1) score += 4; // word-start in desc
      else score += 6;
    }
    return score;
  }

  function cardHtml(m, terms) {
    var codeHtml = highlight(m.code, terms);
    var descHtml = highlight(m.description, terms);
    var subBadge = m.subcategory
      ? '<span class="badge">' + escapeHtml(m.subcategory) + "</span>"
      : "";
    return (
      '<article class="card">' +
        '<div class="card-code-col">' +
          '<span class="code-pill"><span class="bs">\\</span>' + codeHtml + "</span>" +
          '<button type="button" class="copy-code-btn" data-copy-code="' + escapeHtml(m.code) + '" title="' + t().copyCode + '">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>' +
            "<span>" + t().copyCode + "</span>" +
          "</button>" +
        "</div>" +
        '<div class="card-body">' +
          '<p class="card-desc">' + descHtml + "</p>" +
          '<div class="card-meta">' +
            '<span class="badge">' + escapeHtml(catLabel(m.category)) + "</span>" +
            subBadge +
            '<button type="button" class="copy-text-link" data-copy-text="' + encodeURIComponent(m.description) + '">' + t().copyText + "</button>" +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function render() {
    var terms = query ? query.split(" ").filter(Boolean) : [];

    // 1) category filter
    var pool = DATA.filter(function (m) {
      return activeCategory === "ALL" || m.category === activeCategory;
    });

    // 2) search
    var list;
    if (terms.length) {
      list = [];
      pool.forEach(function (m) {
        var s = scoreMatch(m, terms);
        if (s !== null) list.push({ m: m, s: s });
      });
      list.sort(function (a, b) {
        if (a.s !== b.s) return a.s - b.s;
        return a.m.code.localeCompare(b.m.code);
      });
      list = list.map(function (x) { return x.m; });
    } else {
      list = pool;
    }

    $count.textContent = t().results(list.length);

    if (!list.length) {
      $results.innerHTML = "";
      $empty.hidden = false;
      return;
    }
    $empty.hidden = true;

    var html;
    if (terms.length) {
      // flat ranked list while searching
      html = list.map(function (m) { return cardHtml(m, terms); }).join("");
    } else {
      // grouped browse view
      html = "";
      CATEGORY_ORDER.forEach(function (cat) {
        if (activeCategory !== "ALL" && cat !== activeCategory) return;
        var inCat = list.filter(function (m) { return m.category === cat; });
        if (!inCat.length) return;
        html += '<section class="cat-group">';
        html += '<h2 class="cat-heading">' + escapeHtml(catLabel(cat)) +
                ' <span class="cat-n">' + inCat.length + "</span></h2>";
        var subs = [];
        inCat.forEach(function (m) {
          var key = m.subcategory || "";
          if (subs.indexOf(key) === -1) subs.push(key);
        });
        subs.forEach(function (sub) {
          if (sub) html += '<h3 class="subcat-heading">' + escapeHtml(sub) + "</h3>";
          html += '<div class="results">';
          inCat.filter(function (m) { return (m.subcategory || "") === sub; })
               .forEach(function (m) { html += cardHtml(m, []); });
          html += "</div>";
        });
        html += "</section>";
      });
    }
    $results.innerHTML = html;
  }

  /* ---------- filters ---------- */
  function buildFilters() {
    var counts = {};
    DATA.forEach(function (m) { counts[m.category] = (counts[m.category] || 0) + 1; });
    var html = '<button type="button" class="filter-btn" data-cat="ALL">' +
               t().all + ' <span class="count">' + DATA.length + "</span></button>";
    CATEGORY_ORDER.forEach(function (cat) {
      html += '<button type="button" class="filter-btn" data-cat="' + escapeHtml(cat) + '">' +
              escapeHtml(catLabel(cat)) + ' <span class="count">' + (counts[cat] || 0) + "</span></button>";
    });
    $filters.innerHTML = html;
    updateFilterStates();
  }
  function updateFilterStates() {
    Array.prototype.forEach.call($filters.querySelectorAll(".filter-btn"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-cat") === activeCategory ? "true" : "false");
    });
  }

  /* ---------- i18n application ---------- */
  function applyLang() {
    document.documentElement.lang = t().htmlLang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      var val = t()[key];
      if (typeof val === "string") {
        if (el.hasAttribute("data-i18n-attr")) {
          el.setAttribute(el.getAttribute("data-i18n-attr"), val);
        } else {
          el.textContent = val;
        }
      }
    });
    document.querySelectorAll(".lang-btn").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-lang") === lang ? "true" : "false");
    });
    document.getElementById("total-count").textContent = DATA.length;
    buildFilters();
    render();
  }

  /* ---------- copy + toast ---------- */
  var toastTimer;
  function showToast(msg) {
    $toast.textContent = msg;
    $toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $toast.classList.remove("show"); }, 1600);
  }
  function copy(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast(msg); }, fallbackCopy.bind(null, text, msg));
    } else {
      fallbackCopy(text, msg);
    }
  }
  function fallbackCopy(text, msg) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); showToast(msg); } catch (e) {}
    document.body.removeChild(ta);
  }

  /* ---------- events ---------- */
  var debounceTimer;
  $search.addEventListener("input", function () {
    $clear.hidden = !$search.value;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      query = norm($search.value);
      render();
    }, 90);
  });
  $clear.addEventListener("click", function () {
    $search.value = ""; query = ""; $clear.hidden = true; $search.focus(); render();
  });
  $filters.addEventListener("click", function (e) {
    var btn = e.target.closest(".filter-btn");
    if (!btn) return;
    activeCategory = btn.getAttribute("data-cat");
    updateFilterStates();
    render();
  });
  $results.addEventListener("click", function (e) {
    var codeBtn = e.target.closest("[data-copy-code]");
    if (codeBtn) { copy("\\" + codeBtn.getAttribute("data-copy-code"), t().copiedCode); return; }
    var textBtn = e.target.closest("[data-copy-text]");
    if (textBtn) { copy(decodeURIComponent(textBtn.getAttribute("data-copy-text")), t().copiedText); }
  });
  document.querySelector(".lang-toggle").addEventListener("click", function (e) {
    var btn = e.target.closest(".lang-btn");
    if (!btn) return;
    lang = btn.getAttribute("data-lang");
    localStorage.setItem("gu-lang", lang);
    applyLang();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && document.activeElement !== $search) {
      e.preventDefault(); $search.focus(); $search.select();
    } else if (e.key === "Escape" && document.activeElement === $search) {
      $search.value = ""; query = ""; $clear.hidden = true; render();
    }
  });

  /* ---------- init ---------- */
  applyLang();
  $search.focus();
})();
