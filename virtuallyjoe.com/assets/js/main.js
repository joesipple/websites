/* ==========================================================================
   VIRTUALLY JOE — phosphor terminal
   boot · rain · glitch · shell · konami
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isHome = document.body.classList.contains("home");

  /* ------------------------------------------------------------------ */
  /* sound — square-wave blips, like a piezo speaker on a ISA card      */
  /* ------------------------------------------------------------------ */
  var audioCtx = null;
  var soundOn = false;

  function beep(freq, dur, gain) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var t = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      osc.type = "square";
      osc.frequency.value = freq || 1200;
      g.gain.setValueAtTime(gain || 0.018, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.045));
      osc.connect(g).connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + (dur || 0.045) + 0.01);
    } catch (e) { /* no speaker, no shame */ }
  }

  /* ------------------------------------------------------------------ */
  /* theme — P1 green / P3 amber                                        */
  /* ------------------------------------------------------------------ */
  var themeBtn = $("#themeToggle");

  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem("vj-theme", t); } catch (e) {}
    if (themeBtn) themeBtn.textContent = t === "p3" ? "P3" : "P1";
    if (window.__rainColors) window.__rainColors();
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "p3" ? "p1" : "p3";
      applyTheme(next);
      beep(next === "p3" ? 880 : 1320, 0.06);
    });
  }

  /* ------------------------------------------------------------------ */
  /* boot — POST sequence                                                */
  /* ------------------------------------------------------------------ */
  var BOOT_LINES = [
    "PHOSPHOR SYSTEMS BIOS — REV 2.6",
    "COPYRIGHT (C) 1987 PHOSPHOR SYSTEMS INC.",
    "",
    "CPU0 ............ 486DX2 @ 66MHZ ...... OK",
    "COPROCESSOR ...... 487SX @ 40MHZ ...... OK",
    "MEMORY TEST ..... 640K ............... OK",
    "VIDEO ........... CRT / PHOSPHOR ..... OK",
    "AUDIO ........... SOUND BLASTER 16 ... OK",
    "SPEAKERS ........ TWO, ONE CRACKLING . OK",
    "TAPE0 ........... IBM 6252 .......... READY",
    "DETECTING ....... CURIOSITY ......... FOUND",
    "MOUNTING ........ /dev/motd .......... OK",
    "LOADING ......... nostalgia.ko ....... OK",
    "LOADING ......... packets.ko ......... OK",
    "NETWORK ......... LINK UP ........... 100MBIT/HALF-DUPLEX",
    "STARTING ........ httpd .............. OK",
    "",
    "READY."
  ];

  function initBoot() {
    var boot = $("#boot");
    if (!boot) return;
    /* once per browser — the POST is a first-visit thing */
    try {
      if (localStorage.getItem("vj-booted") === "1") return;
    } catch (e) {}
    var log = $("#bootLog");
    var prompt = $("#bootPrompt");
    var phase = "typing"; /* typing → ready → gone */
    var full = BOOT_LINES.join("\n");

    boot.classList.add("active");

    function enter() {
      if (phase !== "ready") return;
      phase = "gone";
      try { localStorage.setItem("vj-booted", "1"); } catch (e) {}
      beep(660, 0.07, 0.02);
      boot.classList.add("done");
      document.body.style.overflow = "";
      setTimeout(function () { boot.remove(); }, 500);
    }

    function skip() {
      if (phase !== "typing") return;
      phase = "ready";
      log.textContent = full;
      prompt.hidden = false;
    }

    function onInput(e) {
      if (e && e.key === "Tab") return;
      if (phase === "typing") skip();
      else enter();
    }

    window.addEventListener("keydown", onInput);
    boot.addEventListener("click", onInput);
    boot.addEventListener("touchstart", onInput, { passive: true });

    if (reducedMotion) { skip(); return; }

    document.body.style.overflow = "hidden";
    var li = 0;

    function typeLine() {
      if (phase !== "typing" || li >= BOOT_LINES.length) {
        if (phase === "typing" && li >= BOOT_LINES.length) skip();
        return;
      }
      var line = BOOT_LINES[li];
      var ci = 0;
      (function typeChar() {
        if (phase !== "typing") return;
        ci++;
        log.textContent = BOOT_LINES.slice(0, li).join("\n") + (li ? "\n" : "") + line.slice(0, ci);
        if (ci < line.length) {
          setTimeout(typeChar, 2 + Math.random() * 5);
        } else {
          li++;
          setTimeout(typeLine, 26 + Math.random() * 90);
        }
      })();
    }

    setTimeout(typeLine, 350);
  }

  if (isHome) initBoot();

  /* ------------------------------------------------------------------ */
  /* matrix rain — the canvas behind the hero                            */
  /* ------------------------------------------------------------------ */
  var rainApi = { set: function () {} };

  (function initRain() {
    var canvas = $("#rain");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var GLYPHS = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEF<>*+=$%&";
    var FONT = 15;
    var w = 0, h = 0, cols = 0, drops = [];
    var raf = null, last = 0, visible = true;
    var mode = "low"; /* off | low | high */
    var C = { head: "#d2ffe3", tail: "#3fff7f" };

    window.__rainColors = function () {
      var cs = getComputedStyle(document.documentElement);
      C.head = cs.getPropertyValue("--ph-hi").trim() || C.head;
      C.tail = cs.getPropertyValue("--ph").trim() || C.tail;
    };
    window.__rainColors();

    function resize() {
      var r = canvas.parentElement.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, r.width);
      h = Math.max(1, r.height);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / FONT);
      drops = [];
      for (var i = 0; i < cols; i++) {
        drops.push({ y: Math.random() * (-h / FONT), v: 0.45 + Math.random() });
      }
      if (mode === "off" || reducedMotion) drawStatic();
    }

    function step(t) {
      raf = requestAnimationFrame(step);
      if (t - last < 33) return;
      last = t;
      var boost = mode === "high" ? 2.4 : 1;
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.075)";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
      ctx.font = FONT + "px monospace";
      for (var i = 0; i < cols; i++) {
        var d = drops[i];
        var ch = GLYPHS[(Math.random() * GLYPHS.length) | 0];
        ctx.fillStyle = Math.random() < 0.09 ? C.head : C.tail;
        ctx.fillText(ch, i * FONT, d.y * FONT);
        d.y += d.v * boost;
        if (d.y * FONT > h && Math.random() > 0.972) {
          d.y = Math.random() * -8;
          d.v = 0.45 + Math.random();
        }
      }
    }

    function drawStatic() {
      ctx.clearRect(0, 0, w, h);
      ctx.font = FONT + "px monospace";
      for (var i = 0; i < cols; i++) {
        var len = 4 + ((Math.random() * 10) | 0);
        var top = (Math.random() * h) | 0;
        for (var j = 0; j < len; j++) {
          ctx.fillStyle = j === len - 1 ? C.head : C.tail;
          ctx.globalAlpha = 0.25 + (j / len) * 0.75;
          ctx.fillText(GLYPHS[(Math.random() * GLYPHS.length) | 0], i * FONT, top + j * FONT);
        }
      }
      ctx.globalAlpha = 1;
    }

    function start() {
      if (raf === null && visible && mode !== "off" && !reducedMotion) {
        raf = requestAnimationFrame(step);
      }
    }
    function stop() {
      if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
    }

    rainApi.set = function (m) {
      mode = m;
      canvas.style.opacity = m === "off" ? "0" : m === "high" ? "0.85" : "0.4";
      if (m === "off") stop();
      else if (reducedMotion) drawStatic();
      else start();
    };

    if ("ResizeObserver" in window) {
      new ResizeObserver(resize).observe(canvas.parentElement);
    } else {
      window.addEventListener("resize", resize);
    }
    resize();

    /* only run while the hero is on screen */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        visible ? start() : stop();
      }, { threshold: 0.05 }).observe(canvas);
    }
    document.addEventListener("visibilitychange", function () {
      document.hidden ? stop() : start();
    });

    if (reducedMotion) drawStatic();
  })();

  /* ------------------------------------------------------------------ */
  /* shell overlay — ` drops you in, esc lets you out                    */
  /* ------------------------------------------------------------------ */
  var shellOpen = false;
  var shellLastFocus = null;

  function openShell() {
    var sh = $("#shell");
    if (!sh || shellOpen) return;
    shellLastFocus = document.activeElement;
    sh.hidden = false;
    void sh.offsetWidth; /* reflow so the transition plays */
    sh.classList.add("on");
    document.body.classList.add("shell-open");
    shellOpen = true;
    beep(520, 0.06);
    setTimeout(function () { beep(1040, 0.05); }, 110);
    setTimeout(function () {
      var input = $("#termInput");
      if (input) input.focus({ preventScroll: true });
    }, 140);
  }

  function closeShell() {
    if (!shellOpen) return;
    shellOpen = false;
    var sh = $("#shell");
    sh.classList.remove("on");
    document.body.classList.remove("shell-open");
    setTimeout(function () { if (!shellOpen) sh.hidden = true; }, 300);
    if (shellLastFocus && shellLastFocus.focus) shellLastFocus.focus({ preventScroll: true });
    beep(1040, 0.05);
    setTimeout(function () { beep(520, 0.06); }, 100);
  }

  (function initShellOverlay() {
    var sh = $("#shell");
    if (!sh) return;

    $$("[data-shell-open]").forEach(function (el) {
      el.addEventListener("click", function () { openShell(); });
    });

    var closeBtn = $("#termClose");
    if (closeBtn) closeBtn.addEventListener("click", closeShell);

    /* focus stays in the console: tab cycles input ⇄ close */
    sh.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var items = [$("#termInput"), $("#termClose")];
      var i = items.indexOf(document.activeElement);
      e.preventDefault();
      var next = e.shiftKey
        ? (i <= 0 ? items.length - 1 : i - 1)
        : (i === -1 || i === items.length - 1 ? 0 : i + 1);
      items[next].focus({ preventScroll: true });
    });

    /* ` opens from anywhere, esc closes */
    document.addEventListener("keydown", function (e) {
      var t = e.target;
      var typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if (e.key === "Escape" && shellOpen) {
        closeShell();
        return;
      }
      if ((e.key === "`" || e.key === "~") && !shellOpen && !typing) {
        e.preventDefault();
        openShell();
      }
    });
  })();

  /* ------------------------------------------------------------------ */
  /* header — scrolled state + scrollspy                                 */
  /* ------------------------------------------------------------------ */
  var header = $("#siteHeader");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("scrolled", window.scrollY > 40);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  if ("IntersectionObserver" in window) {
    var navLinks = {};
    $$("[data-spy]").forEach(function (a) { navLinks[a.getAttribute("data-spy")] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var link = navLinks[en.target.id];
        if (!link) return;
        if (en.isIntersecting) {
          Object.keys(navLinks).forEach(function (k) { navLinks[k].classList.remove("active"); });
          link.classList.add("active");
        }
      });
    }, { rootMargin: "-35% 0px -55% 0px" });
    ["whoami", "tinkering", "transmissions"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) spy.observe(el);
    });

    /* reveal on scroll */
    var revealables = $$(".section-head, .mod, .tx, .about-card");
    revealables.forEach(function (el, i) {
      el.classList.add("reveal");
      el.style.transitionDelay = ((i % 5) * 60) + "ms";
    });
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          revealer.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    revealables.forEach(function (el) { revealer.observe(el); });
  }

  /* ------------------------------------------------------------------ */
  /* typewriter section titles                                           */
  /* ------------------------------------------------------------------ */
  if (!reducedMotion && "IntersectionObserver" in window) {
    $$("[data-type]").forEach(function (el) {
      var text = el.textContent;
      el.textContent = "";
      el.style.borderRight = "2px solid var(--ph)";
      var done = false;
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting || done) return;
        done = true;
        io.disconnect();
        var i = 0;
        (function tick() {
          el.textContent = text.slice(0, ++i);
          if (i < text.length) setTimeout(tick, 42);
          else setTimeout(function () { el.style.borderRight = "none"; }, 900);
        })();
      }, { threshold: 0.6 });
      io.observe(el);
    });
  }

  /* ------------------------------------------------------------------ */
  /* clock · uptime · visits                                             */
  /* ------------------------------------------------------------------ */
  var clockEl = $("#heroClock");
  var uptimeEl = $("#uptime");
  var SINCE = new Date(1987, 0, 1).getTime();

  function pad(n) { return String(n).padStart(2, "0"); }

  function uptimeString() {
    var s = Math.floor((Date.now() - SINCE) / 1000);
    var days = Math.floor(s / 86400);
    var years = Math.floor(days / 365.2425);
    var remD = days - Math.floor(years * 365.2425);
    var h = Math.floor((s % 86400) / 3600);
    var m = Math.floor((s % 3600) / 60);
    var ss = s % 60;
    return years + "y " + remD + "d " + pad(h) + ":" + pad(m) + ":" + pad(ss);
  }

  function tick() {
    if (clockEl) {
      var d = new Date();
      clockEl.textContent = pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
    }
    if (uptimeEl) uptimeEl.textContent = uptimeString();
  }
  tick();
  setInterval(tick, 1000);

  var visitsEl = $("#visits");
  if (visitsEl) {
    var visits = 1336;
    try {
      visits = (parseInt(localStorage.getItem("vj-visits") || "1336", 10) || 1336) + 1;
      localStorage.setItem("vj-visits", String(visits));
    } catch (e) {}
    visitsEl.textContent = String(visits).padStart(6, "0");
  }

  /* ------------------------------------------------------------------ */
  /* the rabbit — konami code                                            */
  /* ------------------------------------------------------------------ */
  var KONAMI = ["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];
  var kbuf = [];
  var rabbitTimer = null;

  function rabbit(ms) {
    document.body.classList.add("rabbit");
    rainApi.set("high");
    try {
      console.log("%c  follow the white rabbit…  ", "background:#080502;color:#ffb000;font-family:monospace;font-size:14px;padding:4px 8px;");
    } catch (e) {}
    clearTimeout(rabbitTimer);
    rabbitTimer = setTimeout(function () {
      document.body.classList.remove("rabbit");
      rainApi.set("low");
    }, ms || 6500);
  }

  document.addEventListener("keydown", function (e) {
    kbuf.push(e.key);
    if (kbuf.length > KONAMI.length) kbuf.shift();
    if (kbuf.length === KONAMI.length && KONAMI.every(function (k, i) { return kbuf[i] === k; })) {
      kbuf = [];
      rabbit();
    }
  });

  /* ------------------------------------------------------------------ */
  /* the shell                                                           */
  /* ------------------------------------------------------------------ */
  (function initShell() {
    var term = $("#term");
    if (!term) return;

    var out = $("#termOut");
    var input = $("#termInput");
    var body = $("#termBody");
    var soundBtn = $("#soundToggle");
    var history = [];
    var hIdx = -1;

    var FORTUNES = [
      "The best way to learn a machine is to break it twice.",
      "640K ought to be enough for anybody. — someone, probably",
      "The network is down. It's always the cable.",
      "0 = OK. 1 = exhausted. 2 = aborted. 3 = aborted by checkpoint.",
      "Everything escalates to L3 eventually.",
      "The cloud is just someone else's beige tower.",
      "Follow the white rabbit."
    ];

    var NEOFETCH = [
      "        ┌───────────────────────────────┐",
      "        │   ┌─────────────────────────┐ │",
      "        │   │ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒ │ │",
      "        │   │ ▒▒  joe@virtuallyjoe  ▒▒ │ │",
      "        │   │ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒ │ │",
      "        │   └─────────────────────────┘ │",
      "        │              ▐▛▜▌             │",
      "        └───────────────────────────────┘"
    ];
    var NEO_INFO = [
      "joe@virtuallyjoe",
      "──────────────────",
      "NAME     joe sipple",
      "ROLE     L3 support specialist",
      "CO       service express, since 2011",
      "BASE     Howell, MI",
      "FOLDING  team 734 — 2,627 WU",
      "PKEY     ML-KEM-1024 (FIPS 203)",
      "UPTIME   " + uptimeString(),
      "SHELL    bash (this one)",
      "DE       Phosphor"
    ];

    var FILESYSTEM = {
      whoami: [
        "joe sipple — L3 support specialist.",
        "service express, 2011–present: IBM servers,",
        "mainframes, tape libraries, managed storage.",
        "",
        "born 1987. first computer, 1994.",
        "folding@home: team 734, 2,627 WU.",
        "",
        "→ /whoami above, or `cat transmissions`"
      ],
      tinkering: [
        "MOD-01  FOLDING@HOME    ● FOLDING    — team 734, 16.8M points",
        "MOD-02  STATUS CODES    ● WARM       — 0 = OK/cracked",
        "MOD-03  THE MANUALS     ● IDLE       — 6252 · 5075 · SC 5.5",
        "MOD-04  GITHUB          ● ONLINE     — joesipple, 1 repo",
        "MOD-05  UNASSIGNED      ● RESERVED   — awaiting expansion"
      ],
      transmissions: [
        "2026.12.13  virtuallyjoe.com goes live",
        "2026.12.04  2,627",
        "2026.08.17  The IBM 6252, on Scribd"
      ],
      pubkey: [function () {
        var pre = document.getElementById("pubkey");
        return pre ? pre.textContent.split("\n") : ["(no key on this page)"];
      }],
      motd: [function () { return ["MOTD", "──────────────", FORTUNES[(Math.random() * FORTUNES.length) | 0]]; }],
      ".secrets": [
        "the good stuff.",
        "ask joe — he'll tell you."
      ]
    };

    var COMMANDS = {
      help: function () {
        return [
          ["t-ph", "AVAILABLE COMMANDS"],
          ["", "  whoami               about joe"],
          ["", "  ls                   list the home directory"],
          ["", "  cat FILE             whoami | tinkering | pubkey | motd |"],
          ["", "                       transmissions | .secrets"],
          ["", "  neofetch             system printout"],
          ["", "  fortune              a fortune"],
          ["", "  uptime               time since 1987"],
          ["", "  date                 current date & time"],
          ["", "  theme [P1|P3]        switch phosphor"],
          ["", "  matrix [OFF|LOW|HIGH]  rain intensity"],
          ["", "  sound [ON|OFF]       speaker beeps"],
          ["", "  contact              how to reach joe"],
          ["", "  rabbit               follow the white rabbit"],
          ["", "  echo · history · clear · sudo"],
          ["", "  exit · quit · logout · close   leave the shell"],
          ["t-dim", "──────────────────────────────────────────────"],
          ["t-dim", "hint: TAB completes · ↑/↓ walks history"],
          ["t-dim", "hint: ` opens the shell from anywhere · esc closes"],
          ["t-dim", "hint: rumor of a konami code somewhere in this page…"]
        ];
      },
      whoami: function () { return FILESYSTEM.whoami; },
      ls: function () {
        return [
          ["", "drwxr-xr-x  joe  whoami/"],
          ["", "drwxr-xr-x  joe  tinkering/"],
          ["", "drwxr-xr-x  joe  transmissions/"],
          ["", "drwxr-xr-x  joe  shell/"],
          ["t-dim", "-rw-r--r--  joe  motd"],
          ["t-dim", "-rw-r--r--  joe  pubkey.pem"],
          ["t-dim", "-rw-------  joe  .secrets"]
        ];
      },
      cat: function (args) {
        var f = (args[0] || "").toLowerCase();
        var file = FILESYSTEM[f];
        if (!file) return [["t-err", "cat: " + (args[0] || "") + ": no such file or directory"], ["t-dim", "try: ls"]];
        var lines = typeof file[0] === "function" ? file[0]() : file;
        return lines.map(function (l) { return ["", l]; });
      },
      neofetch: function () {
        var lines = [];
        for (var i = 0; i < Math.max(NEOFETCH.length, NEO_INFO.length); i++) {
          var art = NEOFETCH[i] || "";
          var info = NEO_INFO[i] || "";
          lines.push([i < NEOFETCH.length ? "t-ph" : "", art + "   " + info]);
        }
        return lines;
      },
      fortune: function () {
        return [["t-hi", FORTUNES[(Math.random() * FORTUNES.length) | 0]]];
      },
      uptime: function () {
        return [["", "up " + uptimeString() + ", 1 user, load average: 0.42, 0.39, 0.31"],
                ["t-dim", "since 1987"]];
      },
      date: function () {
        return [["", new Date().toString()]];
      },
      theme: function (args) {
        var a = (args[0] || "").toLowerCase();
        if (a === "p1" || a === "green") applyTheme("p1");
        else if (a === "p3" || a === "amber") applyTheme("p3");
        else applyTheme(document.documentElement.getAttribute("data-theme") === "p3" ? "p1" : "p3");
        return [["t-dim", "phosphor → " + document.documentElement.getAttribute("data-theme").toUpperCase()]];
      },
      matrix: function (args) {
        var a = (args[0] || "").toLowerCase();
        if (a !== "off" && a !== "low" && a !== "high") {
          a = a === "off" ? "low" : a === "low" ? "high" : "off";
        }
        rainApi.set(a);
        return [["t-dim", "rain → " + a.toUpperCase()]];
      },
      sound: function (args) {
        var a = (args[0] || "").toLowerCase();
        soundOn = a === "on" ? true : a === "off" ? false : !soundOn;
        if (soundBtn) soundBtn.textContent = "SND:" + (soundOn ? "ON" : "OFF");
        if (soundOn) beep(1200, 0.05);
        return [["t-dim", "speaker → " + (soundOn ? "ON" : "OFF")]];
      },
      contact: function () {
        return [
          ["t-ph", "email    " + siteEmail],
          ["t-ph", "github   " + siteGithub],
          ["t-ph", "linkedin " + siteLinkedin]
        ];
      },
      rabbit: function () {
        rabbit();
        return [["t-dim", "follow the white rabbit. (look at the rain.)"]];
      },
      echo: function (args) { return [["", args.join(" ") || ""]]; },
      history: function () {
        return history.map(function (h, i) {
          return ["t-dim", "  " + String(i + 1).padStart(3) + "  " + h];
        });
      },
      clear: function () { out.innerHTML = ""; return []; },
      exit: function () { closeShell(); return [["t-dim", "logging out — see you around"]]; },
      quit: function () { closeShell(); return [["t-dim", "logging out — see you around"]]; },
      logout: function () { closeShell(); return [["t-dim", "logging out — see you around"]]; },
      close: function () { closeShell(); return [["t-dim", "logging out — see you around"]]; },
      sudo: function (args) {
        if (!args.length) return [["t-err", "usage: sudo <something>"]];
        return [["t-err", "joe is not in the sudoers file. This incident will be reported."]];
      }
    };

    var siteEmail = (document.body.getAttribute("data-email")) || "joe@virtuallyjoe.com";
    var siteGithub = (document.body.getAttribute("data-github")) || "github.com/joesipple";
    var siteLinkedin = (document.body.getAttribute("data-linkedin")) || "www.linkedin.com/in/joesipple";

    function print(lines) {
      if (!lines || !lines.length) return;
      var frag = document.createDocumentFragment();
      lines.forEach(function (l) {
        var div = document.createElement("div");
        if (l[0]) div.className = l[0];
        div.textContent = l[1];
        frag.appendChild(div);
      });
      out.appendChild(frag);
      body.scrollTop = body.scrollHeight;
    }

    function run(raw) {
      var line = raw.trim();
      print([["", promptText() + line]]);
      if (!line) return;
      history.push(line);
      hIdx = history.length;
      var parts = line.split(/\s+/);
      var cmd = parts[0].toLowerCase();
      var args = parts.slice(1);
      if (COMMANDS[cmd]) {
        print(COMMANDS[cmd](args));
      } else {
        print([["t-err", "bash: " + cmd + ": command not found"], ["t-dim", "try `help`"]]);
      }
    }

    function promptText() { return "joe@virtuallyjoe:~$ "; }

    input.addEventListener("keydown", function (e) {
      if (soundOn && e.key.length === 1) beep(1400, 0.02, 0.012);
      if (e.key === "Enter") {
        beep(900, 0.05);
        run(input.value);
        input.value = "";
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (hIdx > 0) input.value = history[--hIdx];
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (hIdx < history.length - 1) input.value = history[++hIdx];
        else { hIdx = history.length; input.value = ""; }
      } else if (e.key === "Tab") {
        e.preventDefault();
        var cur = input.value.trim();
        if (!cur) return;
        var pool = Object.keys(COMMANDS);
        var matches = pool.filter(function (c) { return c.indexOf(cur.toLowerCase()) === 0; });
        if (matches.length === 1) {
          input.value = matches[0] + " ";
          e.stopPropagation();
        } else if (matches.length > 1) {
          print([["t-dim", matches.join("   ")]]);
          e.stopPropagation();
        }
      }
    });

    term.addEventListener("click", function (e) {
      if (window.getSelection().toString()) return;
      input.focus({ preventScroll: true });
    });

    /* greeting */
    print([
      ["t-ph", "PhosphorOS [tty1] — virtuallyjoe shell"],
      ["t-dim", "Last login: " + new Date().toDateString() + " from 127.0.0.1"],
      ["t-dim", "type `help` for commands · esc or `exit` closes the shell"]
    ]);
  })();

  /* the header SND button shares the shell's speaker state */
  (function initSoundBtn() {
    var btn = $("#soundToggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      soundOn = !soundOn;
      btn.textContent = "SND:" + (soundOn ? "ON" : "OFF");
      beep(1200, 0.05);
    });
  })();

  /* the public key block: copy the whole PEM to the clipboard */
  (function initKey() {
    var btn = document.querySelector("[data-copy-key]");
    var pre = document.getElementById("pubkey");
    if (!btn || !pre) return;
    btn.addEventListener("click", function () {
      var text = pre.textContent;
      function done() {
        btn.textContent = "COPIED";
        beep(660, 0.06, 0.03);
        window.setTimeout(function () { btn.textContent = "COPY"; }, 1600);
      }
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta);
        done();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }
    });
  })();

  /* apply saved theme early (inline script already set data-theme; sync button) */
  if (themeBtn) {
    themeBtn.textContent = document.documentElement.getAttribute("data-theme") === "p3" ? "P3" : "P1";
  }
})();