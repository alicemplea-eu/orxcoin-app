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
// زر بدء جلسة التعدين (8 ساعات) أو جمع الأرباح عند الانتهاء
document.getElementById("mineBtn").addEventListener("click", () => {
    if (!isTelegramEnv) {
        alert("Security Alert: Open ORXcoin inside official Telegram App only.");
        return;
    }

    if (sessionStart === 0) {
        sessionStart = Date.now();
        boostCount = 0;
        localStorage.setItem("orx_session_start", sessionStart);
        localStorage.setItem("orx_boost_count", boostCount);
        if (tg.HapticFeedback) tg.HapticFeedback.impactOccurred("medium");
        updateDashboard();
    } else {
        const elapsed = Math.floor((Date.now() - sessionStart) / 1000);
        if (elapsed >= SESSION_SECONDS) {
            const earned = getCurrentHourlyRate() * 8;
            balance += earned;
            sessionStart = 0;
            boostCount = 0;
            localStorage.setItem("orx_balance", balance);
            localStorage.setItem("orx_session_start", 0);
            localStorage.setItem("orx_boost_count", 0);
            if (tg.HapticFeedback) tg.HapticFeedback.notificationOccurred("success");
            tg.showAlert(`🎉 Claimed +${earned.toFixed(4)} $ORX!`);
            updateDashboard();
        }
    }
});

// زر مشاهدة إعلان AdsGram (إجبارية 15 ثانية بحد أقصى 30 إعلاناً يومياً)
document.getElementById("watchAdBtn").addEventListener("click", () => {
    if (sessionStart === 0) {
        tg.showAlert("Start your 8-hour mining session first!");
        return;
    }

    if (dailyAds.count >= MAX_DAILY_ADS) {
        tg.showAlert("Daily limit reached (30/30 ads). Come back tomorrow!");
        return;
    }

    if (!AdController) {
        tg.showAlert("AdsGram Block ID is missing.");
        return;
    }

    const adBtn = document.getElementById("watchAdBtn");
    adBtn.disabled = true;

    // تشغيل الإعلان - لا يحتسب إلا إذا أكمل المستخدم الـ 15 ثانية كاملة
    AdController.show().then(() => {
        dailyAds.count += 1;
        boostCount += 1;
        localStorage.setItem("orx_daily_ads", JSON.stringify(dailyAds));
        localStorage.setItem("orx_boost_count", boostCount);
        tg.showAlert("✅ Ad completed (15s)! Mining speed increased by +5%.");
    }).catch(() => {
        tg.showAlert("❌ Ad not counted! You must watch the full 15 seconds.");
    }).finally(() => {
        adBtn.disabled = (dailyAds.count >= MAX_DAILY_ADS);
        updateDashboard();
    });
});

// تغيير اللغة الفوري
const langSelect = document.getElementById("langSelect");
langSelect.value = currentLang;
langSelect.addEventListener("change", (e) => {
    currentLang = e.target.value;
    localStorage.setItem("orx_lang", currentLang);
    applyLanguage(currentLang);
    updateDashboard();
});

// تشغيل التحديث التلقائي كل ثانية
applyLanguage(currentLang);
updateDashboard();
setInterval(updateDashboard, 1000);
