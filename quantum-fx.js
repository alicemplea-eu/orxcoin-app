window.ORX_FX = {
  soundEnabled: true,
  isMining: false,
  audioCtx: null,
  slices: [],
  coinImg: new Image(),
  imgReady: false,

  init() {
    this.setupTelegramShell();
    this.coinImg.onload = () => {
      this.imgReady = true;
      this.buildImageSlices();
    };
    this.coinImg.src = "logo.png.jpg";
    this.setupCanvas();
    this.bindGateAndSound();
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

  bindGateAndSound() {
    const enterBtn = document.getElementById("enterWorldBtn");
    const gate = document.getElementById("royalGate");
    if (enterBtn && gate) {
      enterBtn.onclick = () => {
        this.haptic("medium");
        this.playAmbientWelcome();
        gate.classList.add("gate-hidden");
      };
    }
    const toggleBtn = document.getElementById("soundToggleBtn");
    if (toggleBtn) {
      toggleBtn.onclick = () => {
        this.soundEnabled = !this.soundEnabled;
        toggleBtn.textContent = this.soundEnabled ? "🔊" : "🔇";
        this.playTone(520, 0.08, "sine");
      };
    }
  },

  playAmbientWelcome() {
    if (!this.soundEnabled) return;
    this.ensureAudio();
    this.playPadChord([261.63, 329.63, 392.0, 493.88], 3.2);
    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance("Welcome to the world of ORX. Good luck.");
        utter.lang = "en-US";
        utter.rate = 0.92;
        utter.pitch = 1.1;
        const voices = window.speechSynthesis.getVoices();
        const female = voices.find(v => /female|samantha|zira|victoria|google us english/i.test(v.name) && v.lang.includes("en"));
        if (female) utter.voice = female;
        window.speechSynthesis.speak(utter);
      }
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
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.5);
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

  buildImageSlices() {
    this.slices = [];
    const grid = 14;
    const radius = 84;
    const step = (radius * 2) / grid;
    for (let gx = 0; gx < grid; gx++) {
      for (let gy = 0; gy < grid; gy++) {
        const rx = -radius + gx * step;
        const ry = -radius + gy * step;
        const dist = Math.hypot(rx + step / 2, ry + step / 2);
        if (dist <= radius) {
          const angle = Math.atan2(ry, rx);
          const force = 18 + Math.random() * 28;
          this.slices.push({
            rx, ry, step,
            sx: (gx / grid) * this.coinImg.naturalWidth,
            sy: (gy / grid) * this.coinImg.naturalHeight,
            sw: this.coinImg.naturalWidth / grid,
            sh: this.coinImg.naturalHeight / grid,
            vx: Math.cos(angle) * force,
            vy: Math.sin(angle) * force
          });
        }
      }
    }
  },

  setupCanvas() {
    const canvas = document.getElementById("quantumCoinCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = 84;
    let phase = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!this.isMining || !this.imgReady || this.slices.length === 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.clip();
        if (this.imgReady) {
          ctx.drawImage(this.coinImg, cx - radius, cy - radius, radius * 2, radius * 2);
        } else {
          ctx.fillStyle = "#ffb800";
          ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
        }
        ctx.restore();
      } else {
        phase += 0.025;
        const wave = Math.pow(Math.max(0, Math.sin(phase)), 1.6);
        for (let i = 0; i < this.slices.length; i++) {
          const s = this.slices[i];
          const dx = cx + s.rx + s.vx * wave;
          const dy = cy + s.ry + s.vy * wave;
          ctx.drawImage(this.coinImg, s.sx, s.sy, s.sw, s.sh, dx, dy, s.step - 0.5, s.step - 0.5);
        }
      }
      requestAnimationFrame(render);
    };
    render();
  }
};

document.addEventListener("DOMContentLoaded", () => window.ORX_FX.init());
