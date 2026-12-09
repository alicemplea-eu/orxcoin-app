window.ORX_AUDIO = {
  muted: localStorage.getItem("orx_muted") === "1",
  playWelcome: function () {
    if (this.muted) return;
    var el = document.getElementById("audioWelcome");
    if (el) { el.currentTime = 0; el.play().catch(function () {}); }
  },
  playBgm: function () {
    if (this.muted) return;
    var el = document.getElementById("audioBgm");
    if (el) { el.volume = 0.25; el.play().catch(function () {}); }
  },
  stopBgm: function () {
    var el = document.getElementById("audioBgm");
    if (el) { el.pause(); }
  },
  playReward: function () {
    if (this.muted) return;
    var el = document.getElementById("audioReward");
    if (el) { el.currentTime = 0; el.play().catch(function () {}); }
  }
};

window.showToast = function (msg) {
  var box = document.getElementById("toastBox");
  if (!box) return;
  box.textContent = msg;
  box.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(function () {
    box.classList.add("hidden");
  }, 3000);
};

window.hapticPulse = function (type) {
  try {
    if (window.Telegram && Telegram.WebApp && Telegram.WebApp.HapticFeedback) {
      Telegram.WebApp.HapticFeedback.impactOccurred(type || "medium");
    }
  } catch (e) {}
};

try {
  if (window.Telegram && Telegram.WebApp) {
    Telegram.WebApp.ready();
    Telegram.WebApp.expand();
    if (Telegram.WebApp.enableClosingConfirmation) {
      Telegram.WebApp.enableClosingConfirmation();
    }
  }
} catch (e) {}
(function loadLangExtensions() {
  var files = ["i18n-langs-1.js?v=2029", "i18n-langs-2.js?v=2029", "i18n-langs-3.js?v=2029"];
  files.forEach(function (src) {
    var s = document.createElement("script");
    s.src = src;
    s.onload = function () {
      var cur = localStorage.getItem("orx_lang") || "en";
      if (typeof applyLanguage === "function") applyLanguage(cur);
    };
    document.head.appendChild(s);
  });
})();

document.addEventListener("DOMContentLoaded", function () {
  var gate = document.getElementById("ottomanGate");
  var gateOpened = false;
  function unlockOttomanGate() {
    if (gateOpened || !gate) return;
    gateOpened = true;
    gate.classList.add("opened");
    window.hapticPulse("heavy");
    window.ORX_AUDIO.playWelcome();
    setTimeout(function () {
      window.ORX_AUDIO.playBgm();
    }, 1800);
  }
  if (gate) {
    gate.addEventListener("click", unlockOttomanGate);
    setTimeout(unlockOttomanGate, 2200);
  }

  var btnAudio = document.getElementById("btnAudio");
  if (btnAudio) {
    btnAudio.textContent = window.ORX_AUDIO.muted ? "🔇" : "🔊";
    btnAudio.addEventListener("click", function () {
      window.ORX_AUDIO.muted = !window.ORX_AUDIO.muted;
      localStorage.setItem("orx_muted", window.ORX_AUDIO.muted ? "1" : "0");
      btnAudio.textContent = window.ORX_AUDIO.muted ? "🔇" : "🔊";
      if (window.ORX_AUDIO.muted) {
        window.ORX_AUDIO.stopBgm();
      } else {
        window.ORX_AUDIO.playBgm();
      }
    });
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      window.ORX_AUDIO.stopBgm();
    } else if (gateOpened && !window.ORX_AUDIO.muted) {
      window.ORX_AUDIO.playBgm();
    }
  });

  var allNavBtns = document.querySelectorAll(".dock-mine-btn, .nav-item");
  var tabViews = document.querySelectorAll(".tab-view");
  allNavBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = btn.getAttribute("data-target");
      allNavBtns.forEach(function (n) { n.classList.remove("active"); });
      tabViews.forEach(function (v) { v.classList.remove("active"); });
      btn.classList.add("active");
      var activeTab = document.getElementById(target);
      if (activeTab) activeTab.classList.add("active");
      window.hapticPulse("light");
    });
  });

  var docPills = document.querySelectorAll(".doc-pill");
  var docPanels = document.querySelectorAll(".doc-panel");
  docPills.forEach(function (pill) {
    pill.addEventListener("click", function () {
      var docKey = pill.getAttribute("data-doc");
      docPills.forEach(function (p) { p.classList.remove("active"); });
      docPanels.forEach(function (panel) { panel.classList.remove("active"); });
      pill.classList.add("active");
      var targetId = "doc" + docKey.charAt(0).toUpperCase() + docKey.slice(1);
      var targetPanel = document.getElementById(targetId);
      if (targetPanel) targetPanel.classList.add("active");
    });
  });

  var themeBtns = document.querySelectorAll(".theme-btn");
  var savedTheme = localStorage.getItem("orx_theme") || "dark";
  if (savedTheme === "light") document.body.classList.add("light-mode");
  themeBtns.forEach(function (tb) {
    if (tb.getAttribute("data-theme") === savedTheme) tb.classList.add("active");
    else tb.classList.remove("active");
    tb.addEventListener("click", function () {
      var th = tb.getAttribute("data-theme");
      localStorage.setItem("orx_theme", th);
      themeBtns.forEach(function (x) { x.classList.remove("active"); });
      tb.classList.add("active");
      if (th === "light") document.body.classList.add("light-mode");
      else document.body.classList.remove("light-mode");
    });
  });
  var langs = [
    { code: "en", label: "English" },
    { code: "ar", label: "العربية" },
    { code: "fr", label: "Français" },
    { code: "es", label: "Español" },
    { code: "ru", label: "Русский" },
    { code: "zh", label: "中文" },
    { code: "hi", label: "हिन्दी" },
    { code: "pt", label: "Português" },
    { code: "tr", label: "Türkçe" },
    { code: "fa", label: "فارسی" },
    { code: "id", label: "Indonesia" },
    { code: "de", label: "Deutsch" }
  ];
  var langGrid = document.getElementById("langGrid");
  var savedLang = localStorage.getItem("orx_lang") || "en";
  if (langGrid) {
    langGrid.innerHTML = "";
    langs.forEach(function (item) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "lang-btn" + (item.code === savedLang ? " active" : "");
      b.dataset.lang = item.code;
      b.textContent = item.label;
      b.addEventListener("click", function () {
        document.querySelectorAll(".lang-btn").forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active");
        applyLanguage(item.code);
        langGrid.classList.add("hidden");
        var arr = document.getElementById("langArrow");
        if (arr) arr.textContent = "▼";
        window.showToast("Language: " + item.label);
      });
      langGrid.appendChild(b);
    });
  }
  applyLanguage(savedLang);

  function syncMiningVisuals() {
    var st = document.getElementById("statusText");
    var dot = document.getElementById("statusDot");
    var core = document.getElementById("gyroCore");
    if (!st) return;
    var txt = (st.textContent || "").trim().toUpperCase();
    var isMining = txt !== "IDLE" && txt !== "" && !txt.includes("IDLE");
    if (dot) {
      dot.classList.toggle("active", isMining);
      dot.classList.toggle("idle", !isMining);
    }
    if (core) {
      core.classList.toggle("mining-active", isMining);
    }
  }
  syncMiningVisuals();
  setInterval(syncMiningVisuals, 600);
  var btnInviteShare = document.getElementById("btnInviteShare");
  var btnCopyInvite = document.getElementById("btnCopyInvite");
  function getOrxInviteUrl() {
    var uid = "";
    try {
      if (window.Telegram && Telegram.WebApp && Telegram.WebApp.initDataUnsafe && Telegram.WebApp.initDataUnsafe.user) {
        uid = String(Telegram.WebApp.initDataUnsafe.user.id);
      }
    } catch (e) {}
    return uid ? ("https://t.me/ORXcoin_mine_bot/app?startapp=" + uid) : "https://t.me/ORXcoin_mine_bot/app";
  }

  if (btnInviteShare) {
    btnInviteShare.addEventListener("click", function () {
      var link = getOrxInviteUrl();
      var text = "Join ORXcoin ($ORX) Quantum Mining on TON! Fixed 99M Supply. Mine & Earn 10% + 5% Crew Rewards:";
      var shareUrl = "https://t.me/share/url?url=" + encodeURIComponent(link) + "&text=" + encodeURIComponent(text);
      window.hapticPulse("medium");
      try {
        if (window.Telegram && Telegram.WebApp && Telegram.WebApp.openTelegramLink) {
          Telegram.WebApp.openTelegramLink(shareUrl);
        } else {
          window.open(shareUrl, "_blank");
        }
      } catch (e) {
        window.open(shareUrl, "_blank");
      }
    });
  }

  if (btnCopyInvite) {
    btnCopyInvite.addEventListener("click", function () {
      var link = getOrxInviteUrl();
      window.hapticPulse("light");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(function () {
          window.showToast("Invite link copied!");
        }).catch(function () {});
      }
    });
  }
});

function applyLanguage(code) {
  localStorage.setItem("orx_lang", code);
  var isRtl = (code === "ar" || code === "fa");
  document.documentElement.setAttribute("lang", code);
  var dict = {};
  if (window.I18N && window.I18N[code]) Object.assign(dict, window.I18N[code]);
  if (window.I18N_EXTRA && window.I18N_EXTRA[code]) Object.assign(dict, window.I18N_EXTRA[code]);
  if (window.I18N_EXTRA2 && window.I18N_EXTRA2[code]) Object.assign(dict, window.I18N_EXTRA2[code]);
  if (window.ORX_FULL_DICT && window.ORX_FULL_DICT[code]) Object.assign(dict, window.ORX_FULL_DICT[code]);
  document.querySelectorAll("[data-i18n]").forEach(function (el) {
    var key = el.getAttribute("data-i18n");
    if (dict[key]) {
      el.textContent = dict[key];
      el.style.direction = isRtl ? "rtl" : "ltr";
    }
  });
  var lbl = document.getElementById("currentLangLabel");
  var activeBtn = document.querySelector('#langGrid .lang-btn[data-lang="' + code + '"]');
  if (lbl && activeBtn) lbl.textContent = "🌐 " + activeBtn.textContent;
}
