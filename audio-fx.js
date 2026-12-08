const AudioEngine = {
    ctx: null,
    gateOpened: false,

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === "suspended") {
            this.ctx.resume();
        }
    },

    playTone(freq, type, duration, delay = 0, vol = 0.25) {
        this.init();
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
        gain.gain.setValueAtTime(vol, this.ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(this.ctx.currentTime + delay);
        osc.stop(this.ctx.currentTime + delay + duration);
    },

    playGateIntro() {
        // جنريك دخول ملكي عند انفتاح البوابة
        this.playTone(110, "sawtooth", 1.2, 0.0, 0.2);
        this.playTone(220, "sine", 0.8, 0.1, 0.25);
        this.playTone(330, "triangle", 0.9, 0.25, 0.25);
        this.playTone(440, "sine", 1.1, 0.4, 0.3);

        // الترحيب الصوتي بالإنجليزية: Welcome to the world of ORX
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
            const msg = new SpeechSynthesisUtterance("Welcome to the world of ORX");
            msg.lang = "en-US";
            msg.rate = 0.92;
            msg.pitch = 0.85;
            window.speechSynthesis.speak(msg);
        }
    },

    playStartMining() {
        // مؤثر تشغيل المفاعل وبدء التعدين
        this.playTone(180, "sine", 0.3, 0.0, 0.3);
        this.playTone(360, "triangle", 0.4, 0.12, 0.3);
        this.playTone(540, "sine", 0.5, 0.24, 0.25);
    },

    playClaimCoins() {
        // مؤثر رنين العملات الذهبية عند الجمع
        this.playTone(987.77, "sine", 0.25, 0.0, 0.3);
        this.playTone(1318.51, "sine", 0.45, 0.12, 0.35);
        this.playTone(1567.98, "triangle", 0.5, 0.25, 0.25);
    }
};

function openRoyalGate() {
    if (AudioEngine.gateOpened) return;
    AudioEngine.gateOpened = true;
    const gate = document.getElementById("royalGate");
    if (!gate) return;
    AudioEngine.playGateIntro();
    gate.classList.add("open");
    setTimeout(() => {
        gate.classList.add("hidden");
    }, 1650);
}

window.addEventListener("load", () => {
    setTimeout(openRoyalGate, 400);
});
