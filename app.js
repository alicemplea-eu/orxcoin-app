const tg = window.Telegram.WebApp;
tg.expand();

// إعدادات التعدين والإعلانات (99 مليون عملة - جلسة 8 ساعات)
const SESSION_SECONDS = 8 * 3600;
const BASE_RATE_PER_HOUR = 0.10;
const MAX_DAILY_ADS = 30;
const AD_BOOST_PERCENT = 0.05;

// ضع رقم Block ID الخاص بك من AdsGram مكان كلمة YOUR_BLOCK_ID
const AdController = window.Adsgram ? window.Adsgram.init({ blockId: "YOUR_BLOCK_ID" }) : null;

// التحقق من بيئة تليجرام (مكافحة المزارع والحسابات الخارجية)
const isTelegramEnv = Boolean(tg.initDataUnsafe && tg.initDataUnsafe.user);
if (isTelegramEnv && tg.initDataUnsafe.user.first_name) {
    document.getElementById("userName").innerText = tg.initDataUnsafe.user.first_name;
}

// استرجاع البيانات المحفوظة
let balance = parseFloat(localStorage.getItem("orx_balance")) || 0.0;
let sessionStart = parseInt(localStorage.getItem("orx_session_start")) || 0;
let boostCount = parseInt(localStorage.getItem("orx_boost_count")) || 0;
let currentLang = localStorage.getItem("orx_lang") || "en";

// ضبط عداد الإعلانات اليومي وتصفيره تلقائياً عند بداية يوم جديد
const todayKey = new Date().toDateString();
let dailyAds = JSON.parse(localStorage.getItem("orx_daily_ads")) || { date: todayKey, count: 0 };
if (dailyAds.date !== todayKey) {
    dailyAds = { date: todayKey, count: 0 };
    localStorage.setItem("orx_daily_ads", JSON.stringify(dailyAds));
}

// حساب السرعة الحالية للساعة الواحدة
function getCurrentHourlyRate() {
    return BASE_RATE_PER_HOUR * (1 + boostCount * AD_BOOST_PERCENT);
}

// تنسيق الوقت (ساعات:دقائق:ثواني)
function formatTime(sec) {
    const h = String(Math.floor(sec / 3600)).padStart(2, "0");
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
}

// التنقل بين التبويبات
function switchTab(tabName) {
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    document.getElementById("tab-" + tabName).classList.add("active");
    event.currentTarget.classList.add("active");
}

// تحديث الواجهة كل ثانية
function updateDashboard() {
    const dict = translations[currentLang] || translations.en;
    const rate = getCurrentHourlyRate();
    document.getElementById("rateVal").innerText = rate.toFixed(3);
    document.getElementById("adsLeft").innerText = MAX_DAILY_ADS - dailyAds.count;

    const btnStatus = document.getElementById("btnStatus");
    const reactor = document.getElementById("mineBtn");

    if (sessionStart === 0) {
        document.getElementById("balance").innerText = balance.toFixed(4);
        document.getElementById("timerDisplay").innerText = "08:00:00";
        btnStatus.innerText = dict.start;
        reactor.classList.remove("mining");
    } else {
        const elapsed = Math.floor((Date.now() - sessionStart) / 1000);
        if (elapsed >= SESSION_SECONDS) {
            const earned = rate * 8;
            document.getElementById("balance").innerText = (balance + earned).toFixed(4);
            document.getElementById("timerDisplay").innerText = "00:00:00";
            btnStatus.innerText = dict.claim;
            reactor.classList.remove("mining");
        } else {
            const remaining = SESSION_SECONDS - elapsed;
            const liveEarned = (rate / 3600) * elapsed;
            document.getElementById("balance").innerText = (balance + liveEarned).toFixed(4);
            document.getElementById("timerDisplay").innerText = formatTime(remaining);
            btnStatus.innerText = dict.mining;
            reactor.classList.add("mining");
        }
    }
}
