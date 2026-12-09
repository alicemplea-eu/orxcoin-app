window.ORX_FX = {
  soundEnabled: true,
  isMining: false,
  gateOpened: false,
  audioCtx: null,
  coinImg: new Image(),
  imgReady: false,

  init() {
    this.setupTelegramShell();
    this.coinImg.onload = () => { this.imgReady = true; };
    this.coinImg.src = "logo.png.jpg";
    this.setupHologramCanvas();

    const toggleBtn = document.getElementById("soundToggleBtn");
    if (toggleBtn) {
      toggleBtn.onclick = () => {
        this.soundEnabled = !this.soundEnabled;
        toggleBtn.textContent = this.soundEnabled ? "🔊" : "🔇";
        this.playTone(520, 0.08, "sine");
      };
    }

    setTimeout(() => {
      if (!this.gateOpened) window.openOttomanGate();
    }, 2600);
  },

  setupTelegramShell() {
    try {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (!tg) return;
      tg.ready();
      tg.expand();
      if (tg.setHeaderColor) tg.setHeaderColor("#05070f");
      if (tg.setBackgroundColor) tg.setBackgroundColor("#05070f");
      if (tg.enableClosingConfirmation) tg.enableClosingConfirmation();
    } catch (e) {}
  },

  haptic(style = "light") {
    try {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (tg && tg.HapticFeedback) tg.HapticFeedback.impactOccurred(style);
    } catch (e) {}
  },

  ensureAudio() {
    try {
      if (!this.audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) this.audioCtx = new Ctx();
      }
      if (this.audioCtx && this.audioCtx.state === "suspended") {
        this.audioCtx.resume().catch(() => {});
      }
    } catch (e) {}
  },
  playRoyalWelcome() {
    if (!this.soundEnabled) return;
    this.ensureAudio();
    this.playPadChord([220.0, 277.18, 329.63, 440.0, 554.37], 3.5);
    try {
      const voiceUrl = "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=Welcome+to+the+world+of+ORX.+Good+luck.";
      const audio = new Audio(voiceUrl);
      audio.volume = 1.0;
      audio.play().catch(() => {
        if ("speechSynthesis" in window) {
          const u = new SpeechSynthesisUtterance("Welcome to the world of ORX. Good luck.");
          u.lang = "en-US";
          u.rate = 0.92;
          u.pitch = 1.1;
          window.speechSynthesis.speak(u);
        }
      });
    } catch (e) {}
  },

  playPadChord(freqs, duration) {
    if (!this.audioCtx || !this.soundEnabled) return;
    const now = this.audioCtx.currentTime;
    freqs.forEach(f => {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.032, now + 0.6);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration);
    });
  },

  playTone(freq = 440, dur = 0.12, type = "sine") {
    if (!this.soundEnabled) return;
    this.ensureAudio();
    if (!this.audioCtx) return;
    const now = this.audioCtx.currentTime;
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur);
  },

  playIgnition() {
    this.haptic("heavy");
    this.playTone(220, 0.15, "sawtooth");
    setTimeout(() => this.playTone(440, 0.2, "sine"), 90);
    setTimeout(() => this.playTone(880, 0.3, "sine"), 180);
  },

  playReward() {
    this.haptic("medium");
    this.playTone(587.33, 0.12, "sine");
    setTimeout(() => this.playTone(880, 0.25, "sine"), 100);
  },

  setupHologramCanvas() {
    const canvas = document.getElementById("quantumCoinCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = 68;
    let angle = 0;

    const orbs = Array.from({ length: 18 }, (_, i) => ({
      a: (i / 18) * Math.PI * 2,
      r: 82 + (i % 3) * 10,
      speed: 0.015 + (i % 4) * 0.006,
      gold: i % 2 === 0
    }));

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      angle += this.isMining ? 0.03 : 0.006;

      if (this.isMining) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.strokeStyle = "rgba(0, 240, 255, 0.75)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([28, 14]);
        ctx.beginPath();
        ctx.arc(0, 0, radius + 16, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(-angle * 2.2);
        ctx.strokeStyle = "rgba(255, 184, 0, 0.85)";
        ctx.lineWidth = 2;
        ctx.setLineDash([16, 12]);
        ctx.beginPath();
        ctx.arc(0, 0, radius + 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        orbs.forEach(o => {
          o.a += o.speed;
          const ox = cx + Math.cos(o.a) * o.r;
          const oy = cy + Math.sin(o.a) * o.r;
          ctx.fillStyle = o.gold ? "#ffb800" : "#00f0ff";
          ctx.beginPath();
          ctx.arc(ox, oy, 2.6, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      const pulse = this.isMining ? 1 + Math.sin(angle * 3) * 0.04 : 1;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.clip();
      if (this.imgReady) {
        ctx.drawImage(this.coinImg, -radius, -radius, radius * 2, radius * 2);
      } else {
        ctx.fillStyle = "#ffb800";
        ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
      }
      ctx.restore();

      requestAnimationFrame(render);
    };
    render();
  }
};

window.openOttomanGate = function() {
  if (window.ORX_FX.gateOpened) return;
  window.ORX_FX.gateOpened = true;
  const gate = document.getElementById("ottomanGate");
  if (gate) gate.classList.add("opened");
  window.ORX_FX.haptic("heavy");
  window.ORX_FX.playRoyalWelcome();
};

document.addEventListener("DOMContentLoaded", () => window.ORX_FX.init());
