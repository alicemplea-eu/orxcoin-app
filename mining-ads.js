// =================================================================
// ORXcoin ($ORX) - Mining Engine, Session Counter & Royal Audio (v4.4)
// =================================================================

(function () {
  window.ORX_AUDIO = {
    bgm: null,
    bgmPlaying: false,
    ctx: null,
    getCtx: function () {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return this.ctx;
    },
    playGateRoar: function () {
      try {
        const ctx = this.getCtx();
        if (!ctx) return;
        const now = ctx.currentTime;

        const drum = ctx.createOscillator();
        const drumGain = ctx.createGain();
        drum.type = 'sine';
        drum.frequency.setValueAtTime(110, now);
        drum.frequency.exponentialRampToValueAtTime(38, now + 0.85);
        drumGain.gain.setValueAtTime(0.001, now);
        drumGain.gain.linearRampToValueAtTime(0.32, now + 0.04);
        drumGain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
        drum.connect(drumGain);
        drumGain.connect(ctx.destination);
        drum.start(now);
        drum.stop(now + 1.4);

        const chordFreqs = [130.81, 196.00, 261.63, 329.63];
        chordFreqs.forEach(function (freq, i) {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + 0.12);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(680, now + 0.12);
          const start = now + 0.12 + i * 0.05;
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.linearRampToValueAtTime(0.09, start + 0.35);
          gain.gain.exponentialRampToValueAtTime(0.0008, start + 2.3);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 2.35);
        });
      } catch (e) {}
    },
    playTaskClick: function () {
      try {
        const ctx = this.getCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.08);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.095);
      } catch (e) {}
    },
    playCoinCollect: function () {
      try {
        const ctx = this.getCtx();
        if (!ctx) return;
        const notes = [987.77, 1318.51, 1567.98];
        notes.forEach(function (freq, idx) {
          const start = ctx.currentTime + idx * 0.065;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.18, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.3);
        });
      } catch (e) {}
    },
    toggleBgm: function () {
      if (!this.bgm) {
        this.bgm = new Audio('bgm.mp3?v=' + window.APP_VERSION);
        this.bgm.loop = true;
        this.bgm.volume = 0.35;
      }
      const btn = document.getElementById('musicToggleBtn') || document.getElementById('bgmBtn');
      if (this.bgmPlaying) {
        this.bgm.pause();
        this.bgmPlaying = false;
        if (btn) btn.classList.remove('active', 'playing');
      } else {
        this.bgm.play().catch(function () {});
        this.bgmPlaying = true;
        if (btn) btn.classList.add('active', 'playing');
      }
    }
  };
  window.getEffectiveHourlyRate = function () {
    const cfg = window.ORX_CONFIG;
    const st = window.ORX_STATE;
    const now = Date.now();
    const activeBoosts = st.boostReset > now ? Number(st.boostCount || 0) : 0;
    const boostMult = activeBoosts * cfg.BOOST_PERCENT_PER_AD;
    const hodlMult = window.getHodlSpeedBonus(st.balance);
    return cfg.BASE_RATE_PER_HOUR * (1 + boostMult + hodlMult);
  };

  window.getSessionEarnedAmount = function () {
    const cfg = window.ORX_CONFIG;
    const st = window.ORX_STATE;
    const endMs = Number(st.miningEnd || 0);
    if (endMs <= 0) return 0;
    const startMs = endMs - cfg.SESSION_MS;
    const now = Date.now();
    const elapsedMs = Math.max(0, Math.min(cfg.SESSION_MS, now - startMs));
    const hours = elapsedMs / 3600000;
    return hours * window.getEffectiveHourlyRate();
  };

  window.formatDurationHMS = function (ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
    const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    const s = String(totalSec % 60).padStart(2, '0');
    return h + ':' + m + ':' + s;
  };

  window.updateMiningDisplay = function () {
    const cfg = window.ORX_CONFIG;
    const st = window.ORX_STATE;
    const now = Date.now();
    const endMs = Number(st.miningEnd || 0);

    const counterEl = document.getElementById('miningCounter') || document.getElementById('mainBalanceCounter');
    const rateEl = document.getElementById('miningRateDisplay') || document.getElementById('hourlyRateText');
    const timerEl = document.getElementById('miningTimer') || document.getElementById('sessionTimer');
    const mainBtn = document.getElementById('startMiningBtn') || document.getElementById('mineActionBtn');
    const boostBtn = document.getElementById('boostSpeedBtn') || document.getElementById('boostBtn');

    const rate = window.getEffectiveHourlyRate();
    if (rateEl) {
      rateEl.setAttribute('dir', 'ltr');
      rateEl.textContent = rate.toFixed(4) + ' $ORX/h';
    }

    const activeBoosts = st.boostReset > now ? Number(st.boostCount || 0) : 0;
    if (boostBtn) {
      boostBtn.textContent = window.t('boost_speed', 'Boost Speed (+1.5%)') + ' [' + activeBoosts + '/' + cfg.MAX_DAILY_BOOSTS + ']';
    }

    if (endMs <= 0) {
      if (counterEl) counterEl.textContent = '0.000000';
      if (timerEl) timerEl.textContent = '08:00:00';
      if (mainBtn) {
        mainBtn.textContent = window.t('start_mining', 'START MINING');
        mainBtn.disabled = false;
        mainBtn.classList.remove('claim-ready', 'mining-running');
      }
      if (boostBtn) boostBtn.style.display = '';
    } else if (now < endMs) {
      const earned = window.getSessionEarnedAmount();
      if (counterEl) counterEl.textContent = earned.toFixed(6);
      if (timerEl) timerEl.textContent = window.formatDurationHMS(endMs - now);
      if (mainBtn) {
        mainBtn.textContent = window.t('mining_active', 'MINING ACTIVE');
        mainBtn.disabled = true;
        mainBtn.classList.add('mining-running');
        mainBtn.classList.remove('claim-ready');
      }
      if (boostBtn) boostBtn.style.display = '';
    } else {
      const fullEarned = window.getSessionEarnedAmount();
      if (counterEl) counterEl.textContent = fullEarned.toFixed(6);
      if (timerEl) timerEl.textContent = '00:00:00';
      if (mainBtn) {
        mainBtn.textContent = window.t('claim_mined', 'CLAIM MINED $ORX') + ' (+' + fullEarned.toFixed(4) + ')';
        mainBtn.disabled = false;
        mainBtn.classList.add('claim-ready');
        mainBtn.classList.remove('mining-running');
      }
      if (boostBtn) boostBtn.style.display = 'none';
    }
  };
  window.handleMainMiningButton = function () {
    const st = window.ORX_STATE;
    const now = Date.now();
    const endMs = Number(st.miningEnd || 0);

    if (endMs > 0 && now < endMs) return;

    window.verifyRoyalCaptcha(async function () {
      const sb = window.initOrxSupabase();
      if (endMs <= 0) {
        window.ORX_AUDIO.playTaskClick();
        const newEnd = Date.now() + window.ORX_CONFIG.SESSION_MS;
        st.miningEnd = newEnd;
        st.notified = false;
        window.updateMiningDisplay();
        if (sb && st.tgId && !st.isGuest) {
          await sb.from('users').update({
            mining_end: newEnd,
            notified: false,
            updated_at: new Date().toISOString()
          }).eq('tg_id', st.tgId);
          await sb.from('user_logs').insert({
            tg_id: st.tgId,
            action_type: 'start_mining',
            amount: 0
          });
        }
      } else if (now >= endMs) {
        const claimedAmount = Number(window.getSessionEarnedAmount().toFixed(6));
        const newBalance = Number((Number(st.balance || 0) + claimedAmount).toFixed(6));
        const newSessions = Number(st.completedSessions || 0) + 1;
        window.ORX_AUDIO.playCoinCollect();
        st.balance = newBalance;
        st.miningEnd = 0;
        st.notified = false;
        st.completedSessions = newSessions;
        window.updateMiningDisplay();
        if (typeof window.refreshAllUI === 'function') window.refreshAllUI();
        if (sb && st.tgId && !st.isGuest) {
          await sb.from('users').update({
            balance: newBalance,
            mining_end: 0,
            notified: false,
            completed_sessions: newSessions,
            updated_at: new Date().toISOString()
          }).eq('tg_id', st.tgId);
          await sb.from('user_logs').insert({
            tg_id: st.tgId,
            action_type: 'claim_mining',
            amount: claimedAmount
          });
        }
      }
    });
  };

  window.showAdsGramRewarded = function () {
    return new Promise(function (resolve) {
      try {
        if (window.Adsgram && typeof window.Adsgram.init === 'function') {
          const AdController = window.Adsgram.init({ blockId: String(window.ORX_CONFIG.ADSGRAM_BLOCK_ID) });
          AdController.show().then(function (result) {
            resolve(Boolean(result && result.done !== false));
          }).catch(function () {
            resolve(false);
          });
          return;
        }
      } catch (e) {}
      resolve(false);
    });
  };

  window.handleBoostMining = async function () {
    const cfg = window.ORX_CONFIG;
    const st = window.ORX_STATE;
    const now = Date.now();
    window.ORX_AUDIO.playTaskClick();
    if (st.boostReset <= now) {
      st.boostCount = 0;
      st.boostReset = now + 86400000;
    }
    if (st.boostCount >= cfg.MAX_DAILY_BOOSTS) return;
    const watched = await window.showAdsGramRewarded();
    if (!watched) return;
    window.ORX_AUDIO.playCoinCollect();
    st.boostCount += 1;
    window.updateMiningDisplay();
    const sb = window.initOrxSupabase();
    if (sb && st.tgId && !st.isGuest) {
      await sb.from('users').update({
        boost_count: st.boostCount,
        boost_reset: st.boostReset,
        updated_at: new Date().toISOString()
      }).eq('tg_id', st.tgId);
    }
  };

  setInterval(window.updateMiningDisplay, 1000);
})();
