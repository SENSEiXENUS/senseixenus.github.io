(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var win = $("#win");
  var startBtn = $("#startBtn");
  var startMenu = $("#startMenu");
  var taskWin = $("#taskWin");
  var closeModal = $("#closeModal");
  var shutdownScreen = $("#shutdownScreen");
  var toastEl = $("#toast");
  var toastTimer = null;
  var content = $("#content");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var isHome = document.body.classList.contains("is-home");

  /* ----------------------------------------------------------
     Taskbar clock
     ---------------------------------------------------------- */

  var timeEl = $("#clockTime");
  var dateEl = $("#clockDate");

  function tick() {
    var now = new Date();
    var time = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
    var date = now.toLocaleDateString("en-US", { month: "numeric", day: "numeric", year: "numeric" });
    if (timeEl) timeEl.textContent = time;
    if (dateEl) {
      dateEl.textContent = date;
      dateEl.title = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    }
  }

  tick();
  window.setInterval(tick, 15000);

  /* ----------------------------------------------------------
     Storm mode + hail canvas
     ---------------------------------------------------------- */

  var themeToggle = $("#themeToggle");
  var hailCanvas = $("#hail");
  var hailCtx = hailCanvas ? hailCanvas.getContext("2d") : null;
  var hailParticles = [];
  var hailRaf = null;
  var hailLast = 0;
  var hailW = 0;
  var hailH = 0;

  function isDark() {
    return document.documentElement.classList.contains("dark");
  }

  function syncThemeButton() {
    if (!themeToggle) return;
    var dark = isDark();
    themeToggle.setAttribute("aria-pressed", dark ? "true" : "false");
    themeToggle.setAttribute("aria-label", dark ? "Switch to daylight mode" : "Switch to storm mode");
    themeToggle.setAttribute("title", dark ? "Daylight mode" : "Storm mode");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#04101c" : "#e8f2fb");
  }

  function storeTheme(dark) {
    try { localStorage.setItem("sensei-theme-v2", dark ? "dark" : "light"); } catch (err) {}
  }

  function hailResize() {
    if (!hailCanvas || !hailCtx) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var rect = hailCanvas.getBoundingClientRect();
    hailW = Math.max(1, rect.width);
    hailH = Math.max(1, rect.height);
    hailCanvas.width = Math.round(hailW * dpr);
    hailCanvas.height = Math.round(hailH * dpr);
    hailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeHailParticle(resetY) {
    var stone = Math.random() < 0.56;
    return {
      x: Math.random() * (hailW + 160) - 80,
      y: resetY ? -20 - Math.random() * 90 : Math.random() * hailH,
      z: 0.5 + Math.random() * 0.85,
      len: 6 + Math.random() * 11,
      speed: 260 + Math.random() * 420,
      wind: -30 - Math.random() * 100,
      alpha: 0.14 + Math.random() * 0.3,
      size: 1.1 + Math.random() * 2.1,
      stone: stone
    };
  }

  function hailSeed() {
    if (!hailW || !hailH) hailResize();
    var count = Math.max(40, Math.min(110, Math.round((hailW * hailH) / 15500)));
    hailParticles = [];
    for (var i = 0; i < count; i++) hailParticles.push(makeHailParticle(false));
  }

  function hailTick(now) {
    if (!hailCtx) return;
    var dt = Math.min(0.05, (now - hailLast) / 1000 || 0.016);
    hailLast = now;
    hailCtx.clearRect(0, 0, hailW, hailH);
    hailCtx.lineCap = "round";
    hailCtx.shadowBlur = 7;
    hailCtx.shadowColor = "rgba(190, 230, 255, .5)";

    for (var i = 0; i < hailParticles.length; i++) {
      var p = hailParticles[i];
      p.y += p.speed * p.z * dt;
      p.x += p.wind * p.z * dt;

      if (p.y > hailH + 30 || p.x < -100 || p.x > hailW + 100) {
        hailParticles[i] = makeHailParticle(true);
        continue;
      }

      if (p.stone) {
        hailCtx.fillStyle = "rgba(196, 232, 255, " + (p.alpha * 0.22) + ")";
        hailCtx.beginPath();
        hailCtx.arc(p.x, p.y, p.size * p.z * 2.1, 0, Math.PI * 2);
        hailCtx.fill();
        hailCtx.fillStyle = "rgba(236, 249, 255, " + p.alpha + ")";
        hailCtx.beginPath();
        hailCtx.arc(p.x, p.y, p.size * p.z, 0, Math.PI * 2);
        hailCtx.fill();
      } else {
        hailCtx.strokeStyle = "rgba(215, 241, 255, " + p.alpha + ")";
        hailCtx.lineWidth = Math.max(0.7, p.size * p.z * 0.8);
        hailCtx.beginPath();
        hailCtx.moveTo(p.x, p.y);
        hailCtx.lineTo(p.x - p.wind * 0.018, p.y - p.len * p.z);
        hailCtx.stroke();

        hailCtx.fillStyle = "rgba(255, 255, 255, " + Math.min(0.72, p.alpha + 0.18) + ")";
        hailCtx.beginPath();
        hailCtx.arc(p.x, p.y, Math.max(0.7, p.size * 0.9), 0, Math.PI * 2);
        hailCtx.fill();
      }
    }

    if (!reduceMotion.matches) hailRaf = window.requestAnimationFrame(hailTick);
  }

  function startHail() {
    if (!hailCanvas || !hailCtx || hailRaf) return;
    hailResize();
    if (!hailParticles.length) hailSeed();
    hailLast = performance.now();
    hailRaf = window.requestAnimationFrame(hailTick);
  }

  function stopHail() {
    if (hailRaf) window.cancelAnimationFrame(hailRaf);
    hailRaf = null;
    if (hailCtx) hailCtx.clearRect(0, 0, hailW, hailH);
  }

  function setTheme(dark, persist) {
    document.documentElement.classList.toggle("dark", dark);
    if (persist) storeTheme(dark);
    syncThemeButton();
    startHail();
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", function () { setTheme(!isDark(), true); });
  }

  reduceMotion.addEventListener("change", function () {
    if (reduceMotion.matches) stopHail();
    else if (isDark()) startHail();
  });

  window.addEventListener("resize", function () {
    hailResize();
    if (reduceMotion.matches && hailCtx) {
      hailLast = performance.now();
      hailTick(hailLast);
      hailRaf = null;
    }
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      stopHail();
    } else {
      startHail();
    }
  });

  syncThemeButton();
  startHail();

  /* ----------------------------------------------------------
     Start menu
     ---------------------------------------------------------- */

  function setStart(open) {
    if (!startMenu || !startBtn) return;
    startMenu.classList.toggle("is-open", open);
    startMenu.setAttribute("aria-hidden", open ? "false" : "true");
    startBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (startBtn) {
    startBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setStart(!startMenu.classList.contains("is-open"));
    });
  }

  document.addEventListener("click", function (e) {
    if (!startMenu || !startMenu.classList.contains("is-open")) return;
    if (startMenu.contains(e.target) || (startBtn && startBtn.contains(e.target))) return;
    setStart(false);
  });

  /* ----------------------------------------------------------
     Window controls
     ---------------------------------------------------------- */

  function setMinimized(min) {
    if (!win) return;
    win.classList.toggle("is-minimized", min);
    if (taskWin) taskWin.classList.toggle("is-open", !min);
    document.body.classList.toggle("window-open", !min);
  }

  function toggleMinimized() {
    if (!win) return;
    setMinimized(!win.classList.contains("is-minimized"));
  }

  function toggleMaximized() {
    var maxed = document.body.classList.toggle("win-max");
    var btn = $("#btnMax");
    if (btn) btn.setAttribute("aria-label", maxed ? "Restore down" : "Maximize");
    if (win && win.classList.contains("is-minimized")) setMinimized(false);
  }

  var btnMin = $("#btnMin");
  var btnMax = $("#btnMax");
  var btnClose = $("#btnClose");

  if (btnMin) btnMin.addEventListener("click", function () { setMinimized(true); });
  if (btnMax) btnMax.addEventListener("click", toggleMaximized);
  if (btnClose) {
    btnClose.addEventListener("click", function () {
      if (!closeModal) return;
      closeModal.classList.add("is-open");
      closeModal.setAttribute("aria-hidden", "false");
      var primary = $("#confirmMin");
      if (primary) primary.focus();
    });
  }

  if (taskWin) taskWin.addEventListener("click", toggleMinimized);

  var showDesktop = $("#showDesktop");
  if (showDesktop) showDesktop.addEventListener("click", function () { setMinimized(true); });

  var titlebar = $("#titlebar");
  if (titlebar) {
    titlebar.addEventListener("dblclick", function (e) {
      if (e.target.closest(".window-controls")) return;
      toggleMaximized();
    });
  }

  /* ----------------------------------------------------------
     Close dialog
     ---------------------------------------------------------- */

  function hideCloseModal() {
    if (!closeModal) return;
    closeModal.classList.remove("is-open");
    closeModal.setAttribute("aria-hidden", "true");
  }

  $$("[data-close-modal]").forEach(function (el) {
    el.addEventListener("click", hideCloseModal);
  });

  if (closeModal) {
    closeModal.addEventListener("click", function (e) {
      if (e.target === closeModal) hideCloseModal();
    });
  }

  var confirmMin = $("#confirmMin");
  if (confirmMin) {
    confirmMin.addEventListener("click", function () {
      hideCloseModal();
      setMinimized(true);
    });
  }

  /* ----------------------------------------------------------
     Toast balloon
     ---------------------------------------------------------- */

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-show");
    }, 3400);
  }

  $$("[data-toast]").forEach(function (el) {
    el.addEventListener("click", function () {
      showToast(el.getAttribute("data-toast"));
    });
  });

  /* ----------------------------------------------------------
     Shut down easter egg
     ---------------------------------------------------------- */

  var shutdownBtn = $("#shutdownBtn");
  var restartBtn = $("#restartBtn");
  var shutdownTimers = [];

  function openShutdown() {
    if (!shutdownScreen) return;
    setStart(false);
    shutdownScreen.classList.add("is-open");
    shutdownScreen.classList.remove("is-done");
    shutdownScreen.setAttribute("aria-hidden", "false");
    var text = $("#shutdownText");
    if (text) text.textContent = "Shutting down\u2026";
    if (restartBtn) restartBtn.hidden = true;

    shutdownTimers.push(window.setTimeout(function () {
      shutdownScreen.classList.add("is-done");
      if (text) text.textContent = "It\u2019s now safe to keep hacking.";
      if (restartBtn) {
        restartBtn.hidden = false;
        restartBtn.focus();
      }
    }, 2200));
  }

  function closeShutdown() {
    if (!shutdownScreen) return;
    shutdownTimers.forEach(window.clearTimeout);
    shutdownTimers = [];
    shutdownScreen.classList.remove("is-open", "is-done");
    shutdownScreen.setAttribute("aria-hidden", "true");
    if (restartBtn) restartBtn.hidden = true;
  }

  if (shutdownBtn) shutdownBtn.addEventListener("click", openShutdown);
  if (restartBtn) {
    restartBtn.addEventListener("click", function () {
      closeShutdown();
      window.location.reload();
    });
  }

  /* ----------------------------------------------------------
     Keyboard support
     ---------------------------------------------------------- */

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (shutdownScreen && shutdownScreen.classList.contains("is-open")) {
        closeShutdown();
        return;
      }
      if (closeModal && closeModal.classList.contains("is-open")) {
        hideCloseModal();
        return;
      }
      setStart(false);
    }
  });

  /* ----------------------------------------------------------
     Homepage date/topic rows
     ---------------------------------------------------------- */

  var MONTHS = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12
  };

  function pad2(n) { return n < 10 ? "0" + n : "" + n; }

  function formatEntryDate(raw) {
    var cleaned = raw
      .replace(/[\[\]]/g, " ")
      .replace(/(\d+)(st|nd|rd|th)/gi, "$1")
      .replace(/\s+/g, " ")
      .trim();
    var match = cleaned.match(/^([A-Za-z]+)\s+(?:(\d{1,2})\s+)?(\d{4})$/);
    if (match) {
      var month = MONTHS[match[1].slice(0, 4).toLowerCase()] || MONTHS[match[1].slice(0, 3).toLowerCase()];
      if (month) {
        var day = match[2] ? parseInt(match[2], 10) : 1;
        return month + "/" + day + "/" + match[3];
      }
    }
    return cleaned;
  }

  function enhanceEntryLists() {
    if (!content || !document.body.classList.contains("is-home")) return;

    Array.prototype.forEach.call(content.querySelectorAll("ul"), function (list) {
      var count = 0;

      Array.prototype.forEach.call(list.children, function (li) {
        if (li.tagName !== "LI") return;

        var link = li.querySelector("a");
        if (!link) return;

        var match = (li.textContent || "").match(/\[\[?([^\]]+?)\]\]?/);
        if (!match || !/\d{4}/.test(match[1])) return;

        var rawDate = match[1].replace(/\s+/g, " ").trim();
        var codes = Array.prototype.slice.call(li.querySelectorAll("code"));

        var date = document.createElement("span");
        date.className = "entry-date";
        date.textContent = formatEntryDate(rawDate);
        date.title = rawDate;

        var name = document.createElement("span");
        name.className = "entry-name";
        var icon = document.createElement("span");
        icon.className = "entry-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.innerHTML = '<svg viewBox="0 0 48 48"><use href="#i-doc"/></svg>';
        name.appendChild(icon);
        name.appendChild(link);

        li.textContent = "";
        li.classList.add("entry");
        li.appendChild(name);
        li.appendChild(date);

        if (codes.length) {
          var tags = document.createElement("span");
          tags.className = "entry-tags";
          codes.forEach(function (code) { tags.appendChild(code); });
          li.appendChild(tags);
        }

        count++;
      });

      if (count) {
        list.classList.add("entry-list");
        var cols = document.createElement("div");
        cols.className = "entry-cols";
        cols.setAttribute("aria-hidden", "true");
        cols.innerHTML = '<span>Name <i class="sort-mark">&#9650;</i></span><span>Date modified</span><span>Topics</span>';
        list.parentNode.insertBefore(cols, list);
      }
    });

    var folderSections = ["notes", "articles", "vulnhub", "tryhackme", "proving-grounds", "hack-the-box", "ctf-competitions", "open-source-research"];
    folderSections.forEach(function (id) {
      var heading = document.getElementById(id);
      if (!heading) return;
      heading.classList.add("folder-head");
      var folder = document.createElement("span");
      folder.className = "section-folder";
      folder.setAttribute("aria-hidden", "true");
      folder.innerHTML = '<svg viewBox="0 0 48 48"><use href="#i-folder"/></svg>';
      heading.insertBefore(folder, heading.firstChild);

      var next = heading.nextElementSibling;
      while (next && !(next.tagName === "UL" && next.classList.contains("entry-list"))) {
        next = next.nextElementSibling;
      }
      if (next) {
        var total = next.querySelectorAll("li.entry").length;
        var badge = document.createElement("span");
        badge.className = "section-count";
        badge.textContent = total + (total === 1 ? " item" : " items");
        heading.appendChild(badge);
      }
    });
  }

  enhanceEntryLists();

  var toTop = $("#toTop");
  if (toTop && content) {
    toTop.addEventListener("click", function () {
      content.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
    });
  }


  /* ----------------------------------------------------------
     Desktop welcome / home navigation
     ---------------------------------------------------------- */

  function openBlog() {
    setStart(false);
    setMinimized(false);
    if (content) content.scrollTo({ top: 0, behavior: "auto" });
    if (window.history.pushState) window.history.pushState(null, "", window.location.pathname);
  }

  function openSection(id) {
    if (!id) { openBlog(); return; }
    setStart(false);
    setMinimized(false);
    if (window.location.hash !== "#" + id && window.history.pushState) {
      window.history.pushState(null, "", "#" + id);
    }
    window.requestAnimationFrame(function () {
      var target = document.getElementById(id);
      if (!target || !content) return;
      var cRect = content.getBoundingClientRect();
      var tRect = target.getBoundingClientRect();
      var top = content.scrollTop + tRect.top - cRect.top - 16;
      content.scrollTo({ top: Math.max(0, top), behavior: reduceMotion.matches ? "auto" : "smooth" });
    });
  }

  if (isHome) {
    $$('a[href^="/#"], a[href^="#"]').forEach(function (link) {
      link.addEventListener("click", function (event) {
        var href = link.getAttribute("href") || "";
        var index = href.indexOf("#");
        if (index < 0) return;
        var id = href.slice(index + 1);
        if (!id) return;
        event.preventDefault();
        openSection(id);
      });
    });

    $$('a[href="/"]').forEach(function (link) {
      link.addEventListener("click", function (event) {
        event.preventDefault();
        openBlog();
      });
    });

    window.addEventListener("hashchange", function () {
      var id = decodeURIComponent(window.location.hash.slice(1));
      if (id) openSection(id);
      else setMinimized(true);
    });

    if (window.location.hash.length > 1) {
      window.setTimeout(function () {
        openSection(decodeURIComponent(window.location.hash.slice(1)));
      }, 80);
    }
  }

  /* ----------------------------------------------------------
     Content enhancements
     ---------------------------------------------------------- */

  $$(".content img").forEach(function (img, i) {
    img.loading = i < 2 ? "eager" : "lazy";
    img.decoding = "async";
  });

  $$(".content a[href^='http']").forEach(function (link) {
    try {
      if (new URL(link.href).hostname !== window.location.hostname) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
    } catch (err) {
      /* ignore malformed URLs */
    }
  });

  /* ----------------------------------------------------------
     Code blocks: language label, highlight.js fallback + copy
     ---------------------------------------------------------- */

  var CODE_LANG_ALIASES = {
    python3: "python", py: "python",
    js: "javascript", node: "javascript", nodejs: "javascript",
    sh: "bash", zsh: "bash", shell: "bash",
    golang: "go", yml: "yaml", conf: "ini",
    pwsh: "powershell", ps1: "powershell",
    cmd: "dos", bat: "dos",
    docker: "dockerfile",
    asm: "x86asm", assembly: "x86asm",
    md: "markdown", html: "xml", htm: "xml",
    sol: "javascript", solidity: "javascript",
    cs: "csharp", ts: "typescript",
    url: "http", ldap: "http",
    sqlite: "sql", sqlite3: "sql",
    prisma: "javascript"
  };

  var CODE_LANG_LABELS = {
    python3: "python", js: "javascript", nodejs: "javascript",
    pwsh: "powershell", ps1: "powershell",
    cmd: "cmd", docker: "dockerfile",
    asm: "asm", assembly: "asm",
    golang: "go", sol: "solidity", solidity: "solidity",
    html: "html", md: "markdown"
  };

  var AUTO_HLJS_SUBSET = [
    "bash", "python", "javascript", "typescript", "php", "sql", "http",
    "powershell", "dockerfile", "json", "yaml", "xml", "css", "java",
    "c", "cpp", "csharp", "ruby", "go", "rust", "nginx", "apache",
    "dos", "x86asm", "markdown", "ini", "makefile", "kotlin", "graphql"
  ];

  var codeHighlightJobs = [];

  function legacyCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (err) { /* ignore */ }
    document.body.removeChild(ta);
  }

  function getCodeLang(el) {
    var match = (el.className || "").match(/language-([a-z0-9_+#.-]+)/i);
    return match ? match[1] : "";
  }

  function normalizeCodeLang(lang) {
    if (!window.hljs || !lang) return "";
    var key = String(lang).toLowerCase().replace(/^language-/, "");
    var mapped = CODE_LANG_ALIASES[key] || key;
    return window.hljs.getLanguage(mapped) ? mapped : "";
  }

  function setCodeLabel(wrap, lang) {
    var raw = String(lang || "").toLowerCase();
    if (!raw || /^(plaintext|text|txt|none|code)$/i.test(raw)) {
      wrap.removeAttribute("data-lang");
      return;
    }
    wrap.setAttribute("data-lang", CODE_LANG_LABELS[raw] || raw);
  }

  function hasInlineTokens(codeEl) {
    return !!codeEl.querySelector("span");
  }

  function applyHljs(wrap, codeEl, requestedLang) {
    if (!window.hljs || hasInlineTokens(codeEl)) return;
    var raw = codeEl.textContent || "";
    if (raw.trim().length < 4 || raw.length > 30000) return;
    var lower = String(requestedLang || "").toLowerCase();
    var isPlain = !lower || /^(plaintext|text|txt|none|code)$/i.test(lower);
    var target = isPlain ? "" : normalizeCodeLang(lower);
    var result = null;
    try {
      if (target) {
        result = window.hljs.highlight(raw, { language: target, ignoreIllegals: true });
      } else {
        result = window.hljs.highlightAuto(raw, AUTO_HLJS_SUBSET);
        if (result && (result.relevance || 0) < 2) result = null;
      }
    } catch (err) {
      result = null;
    }
    if (!result || !result.value) return;
    codeEl.innerHTML = result.value;
    codeEl.classList.add("hljs");
    if (!isPlain && !wrap.hasAttribute("data-lang")) setCodeLabel(wrap, lower);
  }

  function enqueueCodeHighlight(wrap, codeEl, lang) {
    if (!window.hljs || hasInlineTokens(codeEl)) return;
    codeHighlightJobs.push({ wrap: wrap, codeEl: codeEl, lang: lang });
  }

  function attachCodeChrome(wrap, codeEl, lang) {
    var plain = !lang || /^(plaintext|text|txt|none|code)$/i.test(lang);
    if (!plain) setCodeLabel(wrap, lang);
    wrap.classList.add("code-block", "has-copy");

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "code-copy";
    btn.setAttribute("aria-label", "Copy code to clipboard");
    btn.title = "Copy";
    btn.innerHTML =
      '<svg class="cc-clip" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path fill="currentColor" d="M9 3h6a2 2 0 0 1 2 2v1h1.5A1.5 1.5 0 0 1 20 7.5v12A1.5 1.5 0 0 1 18.5 21h-13A1.5 1.5 0 0 1 4 19.5v-12A1.5 1.5 0 0 1 5.5 6H7V5a2 2 0 0 1 2-2zm0 3h6V5H9v1z"/></svg>' +
      '<svg class="cc-check" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M20 6L9 17l-5-5"/></svg>';

    var timer = null;
    btn.addEventListener("click", function () {
      var text = codeEl.innerText;
      var done = function () {
        btn.classList.add("is-copied");
        btn.setAttribute("aria-label", "Copied");
        btn.title = "Copied";
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          btn.classList.remove("is-copied");
          btn.setAttribute("aria-label", "Copy code to clipboard");
          btn.title = "Copy";
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text, done); });
      } else {
        legacyCopy(text, done);
      }
    });

    wrap.appendChild(btn);
  }

  /* Rouge-highlighted blocks:
     <div class="language-bash highlighter-rouge"><div class="highlight"><pre>... */
  $$(".content div.highlighter-rouge").forEach(function (block) {
    var codeEl = block.querySelector("code");
    if (!codeEl) return;
    var lang = getCodeLang(block) || getCodeLang(codeEl);
    attachCodeChrome(block, codeEl, lang);
    enqueueCodeHighlight(block, codeEl, lang);
  });

  /* Fence languages Rouge doesn't know are emitted as a bare
     <pre><code class="language-xxx">; wrap them so they get the
     same language label + copy button and highlight.js tokens. */
  $$(".content pre > code[class*='language-']").forEach(function (codeEl) {
    var pre = codeEl.parentNode;
    if (!pre || pre.closest(".highlighter-rouge")) return;
    var wrap = document.createElement("div");
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);
    var lang = getCodeLang(codeEl);
    attachCodeChrome(wrap, codeEl, lang);
    enqueueCodeHighlight(wrap, codeEl, lang);
  });

  function runHljsJob(job) {
    try { applyHljs(job.wrap, job.codeEl, job.lang); } catch (err) { /* ignore */ }
  }

  if (window.hljs && codeHighlightJobs.length) {
    window.hljs.configure({ ignoreUnescapedHTML: true });
    if ("IntersectionObserver" in window && content) {
      var pendingHljs = new Map();
      var hljsObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var job = pendingHljs.get(entry.target);
          if (!job) return;
          pendingHljs.delete(entry.target);
          hljsObserver.unobserve(entry.target);
          runHljsJob(job);
        });
      }, { root: content, rootMargin: "900px 0px" });
      codeHighlightJobs.forEach(function (job) {
        pendingHljs.set(job.wrap, job);
        hljsObserver.observe(job.wrap);
      });
    } else {
      var hljsIndex = 0;
      var hljsStep = function () {
        var end = Math.min(codeHighlightJobs.length, hljsIndex + 4);
        for (; hljsIndex < end; hljsIndex++) runHljsJob(codeHighlightJobs[hljsIndex]);
        if (hljsIndex < codeHighlightJobs.length) {
          if (window.requestIdleCallback) window.requestIdleCallback(hljsStep, { timeout: 300 });
          else window.setTimeout(hljsStep, 20);
        }
      };
      hljsStep();
    }
  }
})();
