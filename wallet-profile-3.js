/* ORXcoin ($ORX) - Visual & i18n Integrity Patch (v4.9) */
(function () {
  'use strict';

  function enforceRoyalBrandLogos() {
    var logoUrl = 'logo.png.jpg?v=4.9';
    var badges = document.querySelectorAll('.header-logo-badge, .avatar-circle, #profileAvatar, .user-avatar-letter');
    badges.forEach(function (el) {
      if (el.tagName === 'IMG') {
        el.src = logoUrl;
      } else {
        el.textContent = '';
        el.style.backgroundImage = 'url("' + logoUrl + '")';
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
        el.style.color = 'transparent';
      }
    });
  }

  function applySafeTranslation(lang) {
    var dicts = [
      window.ORX_I18N_1 || {},
      window.ORX_I18N_2 || {},
      window.ORX_I18N_3 || {},
      window.translations || {}
    ];
    var merged = {};
    dicts.forEach(function (d) {
      if (d && d[lang]) {
        Object.assign(merged, d[lang]);
      }
    });

    if (!Object.keys(merged).length) return;

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (!key || !merged[key]) return;
      var innerSpans = Array.from(el.querySelectorAll('span[dir="ltr"], .keep-ltr'));
      if (innerSpans.length === 0) {
        el.textContent = merged[key];
      } else {
        var textNode = Array.from(el.childNodes).find(function (n) {
          return n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0;
        });
        if (textNode) {
          textNode.textContent = merged[key] + ' ';
        }
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      var pKey = el.getAttribute('data-i18n-placeholder');
      if (pKey && merged[pKey]) {
        el.setAttribute('placeholder', merged[pKey]);
      }
    });
  }

  function wrapSetLanguageSafely() {
    if (typeof window.setLanguage === 'function' && !window.setLanguage.__orxWrapped) {
      var origSetLang = window.setLanguage;
      window.setLanguage = function (lang) {
        var res = origSetLang.apply(this, arguments);
        applySafeTranslation(lang);
        enforceRoyalBrandLogos();
        return res;
      };
      window.setLanguage.__orxWrapped = true;
    }
  }
  async function syncOnChainOrxHodlBalance() {
    var walletAddr = window.connectedWalletAddress || localStorage.getItem('orx_ton_wallet') || '';
    var onChainOrx = 0;

    if (walletAddr && walletAddr.length > 20) {
      try {
        var apiUrl = 'https://tonapi.io/v2/accounts/' + encodeURIComponent(walletAddr) + '/jettons';
        var resp = await fetch(apiUrl);
        if (resp.ok) {
          var data = await resp.json();
          var balances = data.balances || [];
          var orxJetton = balances.find(function (j) {
            var sym = (j.jetton && j.jetton.symbol ? j.jetton.symbol : '').toUpperCase();
            return sym === 'ORX' || sym === '$ORX';
          });
          if (orxJetton && orxJetton.balance) {
            var decimals = (orxJetton.jetton && orxJetton.jetton.decimals) || 9;
            onChainOrx = Number(orxJetton.balance) / Math.pow(10, decimals);
          }
        }
      } catch (e) {
        onChainOrx = 0;
      }
    }

    window.ORX_ONCHAIN_BALANCE = onChainOrx;
    document.querySelectorAll('[data-hodl-target]').forEach(function (card) {
      var target = parseFloat(card.getAttribute('data-hodl-target') || '0');
      var progressEl = card.querySelector('.hodl-progress-badge, .task-progress');
      if (progressEl && target > 0) {
        progressEl.setAttribute('dir', 'ltr');
        progressEl.textContent = onChainOrx.toFixed(2) + ' / ' + target + ' $ORX';
      }
    });
  }

  function initOrxVisualPatch() {
    enforceRoyalBrandLogos();
    wrapSetLanguageSafely();
    var savedLang = localStorage.getItem('orx_lang_chosen') || 'en';
    applySafeTranslation(savedLang);
    syncOnChainOrxHodlBalance();
    setInterval(enforceRoyalBrandLogos, 1500);
    setInterval(syncOnChainOrxHodlBalance, 25000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initOrxVisualPatch);
  } else {
    initOrxVisualPatch();
  }
})();
