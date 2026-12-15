/* ORXcoin ($ORX) - Royal Security Gate & Full Smooth Opening (v4.9) */
(function () {
  'use strict';

  function initTelegramWebAppSecurity() {
    try {
      var tg = window.Telegram && window.Telegram.WebApp;
      if (tg) {
        tg.ready();
        if (typeof tg.expand === 'function') tg.expand();
        if (typeof tg.enableClosingConfirmation === 'function') {
          tg.enableClosingConfirmation();
        }
        if (typeof tg.disableVerticalSwipes === 'function') {
          tg.disableVerticalSwipes();
        }
      }
    } catch (e) {}
  }

  function openRoyalGateFull() {
    var gate = document.getElementById('royalGateOverlay');
    if (!gate || gate.dataset.opened === '1') return;
    gate.dataset.opened = '1';

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        gate.classList.add('gate-doors-open');
      });
    });

    setTimeout(function () {
      gate.style.display = 'none';
      gate.style.pointerEvents = 'none';
    }, 2450);
  }

  window.logRoyalUserAction = async function (tgId, actionType, amountValue) {
    try {
      if (!window.supabaseClient || !tgId) return;
      var payload = {
        tg_id: Number(tgId),
        action_type: String(actionType || 'unknown_action'),
        amount: Number(amountValue || 0)
      };
      await window.supabaseClient.from('user_logs').insert([payload]);
    } catch (err) {}
  };

  window.checkMultiAccountStrict = async function (tgId, deviceHash) {
    try {
      if (!window.supabaseClient || !tgId) return false;
      var res = await window.supabaseClient
        .from('users')
        .select('tg_id', { count: 'exact', head: true })
        .eq('device_hash', String(deviceHash || ''));
      var total = res && typeof res.count === 'number' ? res.count : 0;
      if (total > 1) {
        window.ORX_MULTI_ACCOUNT_FLAG = true;
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  };
  var captchaFailCount = 0;
  var captchaLockUntil = 0;

  window.guardRoyalAction = function (actionName, onSuccessCallback) {
    var now = Date.now();
    if (now < captchaLockUntil) {
      var waitSec = Math.ceil((captchaLockUntil - now) / 1000);
      alert('Security cooldown active. Please wait ' + waitSec + 's.');
      return;
    }

    if (navigator.webdriver) {
      alert('Automation detected. Access restricted.');
      return;
    }

    var a = Math.floor(Math.random() * 9) + 2;
    var b = Math.floor(Math.random() * 9) + 1;
    var expected = a + b;

    var answer = window.prompt('Royal Security Check (' + actionName + '): What is ' + a + ' + ' + b + ' ?');
    if (answer === null) return;

    if (parseInt(String(answer).trim(), 10) === expected) {
      captchaFailCount = 0;
      if (typeof onSuccessCallback === 'function') {
        onSuccessCallback();
      }
    } else {
      captchaFailCount += 1;
      if (captchaFailCount >= 3) {
        captchaLockUntil = Date.now() + 30000;
        captchaFailCount = 0;
        alert('3 failed attempts. Security lock activated for 30 seconds.');
      } else {
        alert('Incorrect answer. Attempts left: ' + (3 - captchaFailCount));
      }
    }
  };

  function bootRoyalSecurityGate() {
    initTelegramWebAppSecurity();
    setTimeout(openRoyalGateFull, 250);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootRoyalSecurityGate);
  } else {
    bootRoyalSecurityGate();
  }
})();
