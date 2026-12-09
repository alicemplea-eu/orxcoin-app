window.ORX_FX = {
  soundEnabled: true,
  isMining: false,
  welcomePlayed: false,
  audioCtx: null,
  particles: [],
  coinImg: new Image(),

  init() {
    this.coinImg.src = "logo.png.jpg";
    this.setupTelegramShell();
    this.setupCanvas();
    this.bindAudioTriggers();
  },

  setupTelegramShell() {
    const tg = window.Telegram && window.Telegram.WebApp;
    if (!tg) return;
    tg.ready();
    tg.expand();
    if (tg.setHeaderColor) tg.setHeaderColor("#05070f");
    if (tg.setBackgroundColor) tg.setBackgroundColor("#05070f");
    if (tg.enableClosingConfirmation) tg.enableClosingConfirmation();
  },

  haptic(style = "light") {
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg && tg.HapticFeedback) {
      tg.HapticFeedback.impactOccurred(style);
    }
  },

  ensureAudio() {
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this.audioCtx = new Ctx();
    }
    if (this.audioCtx && this.audioCtx.state === "suspended") {
      this.audioCtx.resume().catch(() => {});
    }
  },
  bindAudioTriggers() {
    const toggleBtn = document.getElementById("soundToggleBtn");
    if (toggleBtn) {
      toggleBtn.onclick = () => {
        this.soundEnabled = !this.soundEnabled;
        toggleBtn.textContent = this.soundEnabled ? "🔊" : "🔇";
        this.playTone(520, 0.08, "sine");
      };
    }

    const launchWelcome = () => {
      if (this.welcomePlayed || !this.soundEnabled) return;
      this.welcomePlayed = true;
      this.playAmbientWelcome();
    };

    window.addEventListener("load", () => setTimeout(launchWelcome, 350));
    document.addEventListener("pointerdown", launchWelcome, { once: true });
    document.addEventListener("touchstart", launchWelcome, { once: true });
  },

  playAmbientWelcome() {
    if (!this.soundEnabled) return;
    this.ensureAudio();
    this.playPadChord([261.63, 329.63, 392.0, 493.88], 2.8);

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance("Welcome to the world of ORX. Good luck.");
      utter.lang = "en-US";
      utter.rate = 0.92;
      utter.pitch = 1.08;
      const voices = window.speechSynthesis.getVoices();
      const female = voices.find(v => /female|samantha|zira|victoria|google us english/i.test(v.name) && v.lang.includes("en"));
      if (female) utter.voice = female;
      window.speechSynthesis.speak(utter);
    }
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
      gain.gain.exponentialRampToValueAtTime(0.03, now + 0.5);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration);
    });
  },

  playTone(freq = 440, dur = 0.12, type = "triangle") {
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
  setupCanvas() {
    const canvas = document.getElementById("quantumCoinCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = 84;

    for (let x = -radius; x <= radius; x += 8) {
      for (let y = -radius; y <= radius; y += 8) {
        if (x * x + y * y <= radius * radius) {
          this.particles.push({
            ox: cx + x,
            oy: cy + y,
            x: cx + x,
            y: cy + y,
            dx: (Math.random() - 0.5) * 90,
            dy: (Math.random() - 0.5) * 90,
            size: 5,
            gold: Math.random() > 0.25
          });
        }
      }
    }

    let phase = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!this.isMining) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.clip();
        if (this.coinImg.complete && this.coinImg.naturalWidth > 0) {
          ctx.drawImage(this.coinImg, cx - radius, cy - radius, radius * 2, radius * 2);
        } else {
          ctx.fillStyle = "#ffb800";
          ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
        }
        ctx.restore();
      } else {
        phase += 0.032;
        const spread = Math.max(0, Math.sin(phase));
        for (let i = 0; i < this.particles.length; i++) {
          const p = this.particles[i];
          const px = p.ox + p.dx * spread;
          const py = p.oy + p.dy * spread;
          ctx.fillStyle = p.gold ? "#ffb800" : "#00f0ff";
          ctx.fillRect(px, py, p.size, p.size);
        }
      }
      requestAnimationFrame(render);
    };
    render();
  }
};

window.addEventListener("DOMContentLoaded", () => window.ORX_FX.init());
