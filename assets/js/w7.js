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
    if (meta) meta.setAttribute("content", dark ? "#04101c" : "#0a1a33");
  }

  function storeTheme(dark) {
    try { localStorage.setItem("sensei-theme", dark ? "dark" : "light"); } catch (err) {}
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

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (event) {
    var saved = null;
    try { saved = localStorage.getItem("sensei-theme"); } catch (err) {}
    if (!saved) setTheme(event.matches, false);
  });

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
     Toolbar navigation
     ---------------------------------------------------------- */

  var btnBack = $("#btnBack");
  var btnFwd = $("#btnFwd");
  var btnReload = $("#btnReload");

  if (btnBack) {
    btnBack.disabled = window.history.length <= 1;
    btnBack.addEventListener("click", function () { window.history.back(); });
  }
  if (btnFwd) btnFwd.addEventListener("click", function () { window.history.forward(); });
  if (btnReload) btnReload.addEventListener("click", function () { window.location.reload(); });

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
        return match[3] + "." + pad2(month) + "." + pad2(day);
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

        var title = document.createElement("span");
        title.className = "entry-title";
        title.appendChild(link);

        li.textContent = "";
        li.classList.add("entry");
        li.appendChild(date);
        li.appendChild(title);

        if (codes.length) {
          var tags = document.createElement("span");
          tags.className = "entry-tags";
          codes.forEach(function (code) { tags.appendChild(code); });
          li.appendChild(tags);
        }

        count++;
      });

      if (count) list.classList.add("entry-list");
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
     Desktop command prompt
     ---------------------------------------------------------- */

  var desktopCmd = $("#desktopCmd");
  var cmdForm = $("#cmdForm");
  var cmdInput = $("#cmdInput");
  var cmdOutput = $("#cmdOutput");
  var cmdHistory = [];
  var cmdHistoryIndex = -1;

  function cmdScroll() {
    if (cmdOutput) cmdOutput.scrollTop = cmdOutput.scrollHeight;
  }

  function cmdPrint(text, cls) {
    if (!cmdOutput) return;
    var line = document.createElement("p");
    if (cls) line.className = cls;
    line.textContent = text;
    cmdOutput.appendChild(line);
    cmdScroll();
  }

  function cmdClear() {
    if (cmdOutput) cmdOutput.textContent = "";
  }

  function openBlog() {
    setStart(false);
    setMinimized(false);
    if (cmdInput) cmdInput.blur();
    if (content) content.scrollTo({ top: 0, behavior: "auto" });
    if (window.history.pushState) window.history.pushState(null, "", window.location.pathname);
  }

  function openSection(id) {
    if (!id) { openBlog(); return; }
    setStart(false);
    setMinimized(false);
    if (cmdInput) cmdInput.blur();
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

  function cmdHelp() {
    cmdPrint("Available commands:");
    cmdPrint("  blog       open the archive");
    cmdPrint("  writeups   jump to the CTF writeups");
    cmdPrint("  notes      jump to field notes");
    cmdPrint("  articles   jump to long reads");
    cmdPrint("  whoami     who is sensei?");
    cmdPrint("  resume     open the resume");
    cmdPrint("  start      open the Start menu");
    cmdPrint("  dir        list the archive");
    cmdPrint("  date       show the current date");
    cmdPrint("  cls        clear the screen");
    cmdPrint("  exit       try it");
  }

  function cmdWhoami() {
    cmdPrint("SENSEIXENUS");
    cmdPrint("Ayejuyo Andrew Olumide");
    cmdPrint("CTF / Ethical Hacking / Penetration Testing");
  }

  function cmdDir() {
    cmdPrint(" Volume in drive C has no label.");
    cmdPrint(" Volume Serial Number is 5EED-C47");
    cmdPrint("");
    cmdPrint(" Directory of C:\\Users\\sensei");
    cmdPrint("");
    cmdPrint("08/01/2024  10:00 AM    <DIR>          notes");
    cmdPrint("08/01/2024  10:00 AM    <DIR>          articles");
    cmdPrint("08/14/2024  10:00 AM    <DIR>          tryhackme");
    cmdPrint("09/03/2024  10:00 AM    <DIR>          hackthebox");
    cmdPrint("09/11/2024  10:00 AM    <DIR>          proving-grounds");
    cmdPrint("08/01/2024  10:00 AM    <DIR>          vulnhub");
    cmdPrint("09/18/2024  10:00 AM    <DIR>          ctf");
    cmdPrint("06/11/2025  10:00 AM             4,096 readme.txt");
    cmdPrint("               7 Dir(s)   1,337,000,000 bytes free");
  }

  function runCommand(raw) {
    var line = (raw || "").trim();
    if (!line) return;

    cmdHistory.push(line);
    cmdHistoryIndex = cmdHistory.length;
    cmdPrint("C:\\Users\\sensei> " + line, "cmd-echo");

    var parts = line.split(/\s+/);
    var cmd = parts[0].toLowerCase();
    var rest = parts.slice(1).join(" ");

    switch (cmd) {
      case "help":
        cmdHelp();
        break;
      case "blog":
      case "open":
        cmdPrint("Opening the archive...");
        window.setTimeout(openBlog, 120);
        break;
      case "writeups":
      case "ctf":
        cmdPrint("Opening the CTF writeups...");
        window.setTimeout(function () { openSection("tryhackme"); }, 120);
        break;
      case "notes":
        cmdPrint("Opening field notes...");
        window.setTimeout(function () { openSection("notes"); }, 120);
        break;
      case "articles":
        cmdPrint("Opening long reads...");
        window.setTimeout(function () { openSection("articles"); }, 120);
        break;
      case "whoami":
        cmdWhoami();
        break;
      case "resume":
        cmdPrint("Opening resume.pdf...");
        window.open("/Andrew_Olumide_Ayejuyo-6.pdf", "_blank", "noopener");
        break;
      case "start":
        cmdPrint("Opening the Start menu...");
        setStart(true);
        break;
      case "date":
        cmdPrint(new Date().toString());
        break;
      case "dir":
      case "ls":
        cmdDir();
        break;
      case "cls":
      case "clear":
        cmdClear();
        break;
      case "echo":
        cmdPrint(rest);
        break;
      case "sudo":
        cmdPrint("sensei is not in the sudoers file. This incident has been reported.", "cmd-error");
        break;
      case "exit":
        cmdPrint("There is no exit. Only root.");
        break;
      default:
        cmdPrint("'" + parts[0] + "' is not recognized as an internal or external command,", "cmd-error");
        cmdPrint("operable program or batch file.", "cmd-error");
    }
  }

  if (cmdForm && cmdInput) {
    cmdForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var value = cmdInput.value;
      cmdInput.value = "";
      runCommand(value);
    });

    cmdInput.addEventListener("keydown", function (event) {
      if (event.key === "ArrowUp") {
        if (!cmdHistory.length) return;
        event.preventDefault();
        cmdHistoryIndex = Math.max(0, cmdHistoryIndex - 1);
        cmdInput.value = cmdHistory[cmdHistoryIndex] || "";
      } else if (event.key === "ArrowDown") {
        if (!cmdHistory.length) return;
        event.preventDefault();
        cmdHistoryIndex = Math.min(cmdHistory.length, cmdHistoryIndex + 1);
        cmdInput.value = cmdHistory[cmdHistoryIndex] || "";
      }
    });
  }

  if (desktopCmd) {
    desktopCmd.addEventListener("click", function (event) {
      if (event.target.closest("button, a, input, label, form")) return;
      if (cmdInput) cmdInput.focus();
    });
  }

  $$("[data-cmd]").forEach(function (el) {
    el.addEventListener("click", function (event) {
      event.preventDefault();
      runCommand(el.getAttribute("data-cmd"));
    });
  });

  /* Home ↔ archive navigation */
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
})();
