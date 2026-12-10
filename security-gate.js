const ORX_AUDIO = {
  muted: false,
  welcome: null,
  bgm: null,
  reward: null,

  init() {
    try {
      this.welcome = new Audio('welcome.mp3');
      this.bgm = new Audio('bgm.mp3');
      this.reward = new Audio('reward.mp3');
      if (this.bgm) {
        this.bgm.loop = true;
        this.bgm.volume = 0.28;
      }
      if (this.welcome) this.welcome.volume = 0.65;
      if (this.reward) this.reward.volume = 0.65;
    } catch (e) {}
  },

  playEnter() {
    if (this.muted) return;
    if (this.welcome) {
      this.welcome.currentTime = 0;
      this.welcome.play().then(() => {
        setTimeout(() => {
          if (!this.muted && this.bgm) {
            this.bgm.play().catch(() => {});
          }
        }, 2800);
      }).catch(() => {
        if (this.bgm) this.bgm.play().catch(() => {});
      });
    } else if (this.bgm) {
      this.bgm.play().catch(() => {});
    }
  },

  playReward() {
    if (this.muted || !this.reward) return;
    this.reward.currentTime = 0;
    this.reward.play().catch(() => {});
  },

  toggleMute() {
    this.muted = !this.muted;
    const btn = document.getElementById('soundToggleBtn');
    if (btn) {
      btn.classList.toggle('is-muted', this.muted);
      btn.textContent = this.muted ? '🔇' : '🔊';
    }
    if (this.muted) {
      if (this.welcome) this.welcome.pause();
      if (this.bgm) this.bgm.pause();
    } else {
      if (this.bgm) {
        this.bgm.muted = false;
        this.bgm.play().catch(() => {});
      }
    }
  }
};

function getDeviceFingerprint() {
  const nav = window.navigator;
  const scr = window.screen;
  const raw = [
    nav.userAgent || '',
    nav.language || '',
    scr.width + 'x' + scr.height,
    scr.colorDepth || '',
    Intl.DateTimeFormat().resolvedOptions().timeZone || ''
  ].join('|');
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = ((hash << 5) - hash) + raw.charCodeAt(i);
    hash |= 0;
  }
  return 'FP_' + Math.abs(hash).toString(16).toUpperCase();
}

window.enterKingdom = function () {
  const gate = document.getElementById('royalGateOverlay');
  if (gate && !gate.classList.contains('is-opening')) {
    gate.classList.add('is-opening');
    ORX_AUDIO.playEnter();
    setTimeout(() => {
      gate.style.display = 'none';
    }, 1150);
  }
};

window.toggleSound = function () {
  ORX_AUDIO.toggleMute();
};

(function initSecurityAndTelegram() {
  ORX_AUDIO.init();
  window.ORX_DEVICE_FP = getDeviceFingerprint();
  const tg = window.Telegram && window.Telegram.WebApp;
  if (tg) {
    try {
      tg.ready();
      tg.expand();
      if (typeof tg.enableClosingConfirmation === 'function') {
        tg.enableClosingConfirmation();
      }
      if (typeof tg.setHeaderColor === 'function') {
        tg.setHeaderColor('#07090F');
      }
      if (typeof tg.setBackgroundColor === 'function') {
        tg.setBackgroundColor('#07090F');
      }
    } catch (e) {}
  }
})();

window.ORX_AUDIO = ORX_AUDIO;
