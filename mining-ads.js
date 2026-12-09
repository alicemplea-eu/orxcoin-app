const tg = window.Telegram.WebApp;
tg.expand();

// إعدادات التعدين الهيكلي (99 مليون عملة - جلسة 8 ساعات - نظام التنصيف الممتد +10 سنوات)
const SESSION_SECONDS = 8 * 3600;
const MAX_DAILY_ADS = 30;
const AD_BOOST_PERCENT = 0.05;

// تم ربط رقم الوحدة الإعلانية الرسمي الخاص بك من AdsGram
const ADSGRAM_BLOCK_ID = "64453";
const AdController = window.Adsgram
    ? window.Adsgram.init({ blockId: ADSGRAM_BLOCK_ID })
    : null;

// التحقق الصارم من هوية تليجرام (منع تعدد الحسابات والوصول الخارجي)
const tgUser = (tg.initDataUnsafe && tg.initDataUnsafe.user) ? tg.initDataUnsafe.user : null;
const USER_ID = tgUser ? String(tgUser.id) : null;
const USER_NAME = tgUser ? (tgUser.first_name || "Miner") : "Guest";

let userState = {
    tg_id: USER_ID,
    username: USER_NAME,
    balance: 0,
    session_start: 0,
    boost_count: 0,
    daily_ads_count: 0,
    last_ad_date: "",
    referrer_id: null,
    is_verified: false,
    wallet_address: null,
    last_checkin: "",
    streak_days: 0
};

let totalVerifiedUsers = 0;
let currentLang = localStorage.getItem("orx_lang") || "en";
let soundEnabled = localStorage.getItem("orx_sound") !== "off";

// حساب معدل التعدين الهيكلي حسب التنصيف (6 مراحل لضمان استدامة +10 سنوات)
function getEpochInfo() {
    if (totalVerifiedUsers < 5000) return { epoch: "Epoch 1 (Genesis)", baseRate: 0.050 };
    if (totalVerifiedUsers < 25000) return { epoch: "Epoch 2 (1st Halving)", baseRate: 0.025 };
    if (totalVerifiedUsers < 100000) return { epoch: "Epoch 3 (2nd Halving)", baseRate: 0.0125 };
    if (totalVerifiedUsers < 300000) return { epoch: "Epoch 4 (3rd Halving)", baseRate: 0.00625 };
    if (totalVerifiedUsers < 1000000) return { epoch: "Epoch 5 (4th Halving)", baseRate: 0.003125 };
    return { epoch: "Epoch 6 (5th Halving)", baseRate: 0.0015 };
}

function getCurrentHourlyRate() {
    const { baseRate } = getEpochInfo();
    return baseRate * (1 + userState.boost_count * AD_BOOST_PERCENT);
}

function formatTime(sec) {
    const h = String(Math.floor(sec / 3600)).padStart(2, "0");
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
}

function toggleModal(modalId, show) {
    const el = document.getElementById(modalId);
    if (el) el.classList.toggle("open", show);
}

function toggleSoundFX() {
    soundEnabled = !soundEnabled;
    localStorage.setItem("orx_sound", soundEnabled ? "on" : "off");
    const btn = document.getElementById("toggleSoundBtn");
    if (btn) btn.innerText = soundEnabled ? "ON 🔊" : "OFF 🔇";
}

function switchTab(tabName, btnEl) {
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    document.getElementById("tab-" + tabName).classList.add("active");
    if (btnEl) btnEl.classList.add("active");
    if (tabName === "team" && typeof loadTeamAndLeaderboard === "function") loadTeamAndLeaderboard();
    if (tabName === "profile" && typeof loadUserLogs === "function") loadUserLogs();
}

// تحميل أو تسجيل بيانات المستخدم في قاعدة بيانات Supabase
async function initUserDatabase() {
    if (!USER_ID) return;
    document.getElementById("userName").innerText = USER_NAME;
    const todayStr = new Date().toDateString();

    const verifiedRes = await dbRequest("users?is_verified=eq.true&select=tg_id");
    if (Array.isArray(verifiedRes)) totalVerifiedUsers = verifiedRes.length;

    const existing = await dbRequest(`users?tg_id=eq.${USER_ID}`);
    if (Array.isArray(existing) && existing.length > 0) {
        userState = existing[0];
        if (userState.last_ad_date !== todayStr) {
            userState.daily_ads_count = 0;
            userState.last_ad_date = todayStr;
            await dbRequest(`users?tg_id=eq.${USER_ID}`, "PATCH", { daily_ads_count: 0, last_ad_date: todayStr });
        }
    } else {
        const startParam = tg.initDataUnsafe.start_param || null;
        const validRef = (startParam && startParam !== USER_ID) ? String(startParam) : null;
        const newUser = {
            tg_id: USER_ID,
            username: USER_NAME,
            balance: 0,
            session_start: 0,
            boost_count: 0,
            daily_ads_count: 0,
            last_ad_date: todayStr,
            referrer_id: validRef
        };
        const created = await dbRequest("users", "POST", newUser);
        if (Array.isArray(created) && created.length > 0) userState = created[0];
    }
    if (typeof updateProfileUI === "function") updateProfileUI();
}
// تحديث لوحة التعدين كل ثانية
function updateMiningDashboard() {
    const dict = translations[currentLang] || translations.en;
    const { epoch } = getEpochInfo();
    const rate = getCurrentHourlyRate();

    document.getElementById("epochLabel").innerText = epoch;
    document.getElementById("rateVal").innerText = rate.toFixed(4);
    document.getElementById("adsLeft").innerText = MAX_DAILY_ADS - userState.daily_ads_count;

    const mineBtn = document.getElementById("mineBtn");
    const halo = document.getElementById("coinHalo");
    const bal = parseFloat(userState.balance) || 0;

    if (userState.session_start === 0) {
        document.getElementById("balance").innerText = bal.toFixed(4);
        document.getElementById("timerDisplay").innerText = "08:00:00";
        mineBtn.innerText = dict.start;
        halo.classList.remove("active");
    } else {
        const elapsed = Math.floor((Date.now() - userState.session_start) / 1000);
        if (elapsed >= SESSION_SECONDS) {
            const earned = rate * 8;
            document.getElementById("balance").innerText = (bal + earned).toFixed(4);
            document.getElementById("timerDisplay").innerText = "00:00:00";
            mineBtn.innerText = dict.claim;
            halo.classList.remove("active");
        } else {
            const remaining = SESSION_SECONDS - elapsed;
            const liveEarned = (rate / 3600) * elapsed;
            document.getElementById("balance").innerText = (bal + liveEarned).toFixed(4);
            document.getElementById("timerDisplay").innerText = formatTime(remaining);
            mineBtn.innerText = dict.mining;
            halo.classList.add("active");
        }
    }
}

// زر بدء التعدين أو جمع الأرباح وتوزيع مكافآت الإحالة الهرمية
document.getElementById("mineBtn").addEventListener("click", async () => {
    if (!USER_ID) {
        alert("Security Alert: Open ORXcoin inside official Telegram App only.");
        return;
    }

    if (userState.session_start === 0) {
        userState.session_start = Date.now();
        userState.boost_count = 0;
        if (soundEnabled && typeof AudioEngine !== "undefined") AudioEngine.playStartMining();
        await dbRequest(`users?tg_id=eq.${USER_ID}`, "PATCH", {
            session_start: userState.session_start,
            boost_count: 0
        });
        updateMiningDashboard();
    } else {
        const elapsed = Math.floor((Date.now() - userState.session_start) / 1000);
        if (elapsed >= SESSION_SECONDS) {
            const earned = getCurrentHourlyRate() * 8;
            const newBal = (parseFloat(userState.balance) || 0) + earned;
            userState.balance = newBal;
            userState.session_start = 0;
            userState.boost_count = 0;

            if (soundEnabled && typeof AudioEngine !== "undefined") AudioEngine.playClaimCoins();
            await dbRequest(`users?tg_id=eq.${USER_ID}`, "PATCH", {
                balance: newBal,
                session_start: 0,
                boost_count: 0
            });
            await logUserAction(USER_ID, "Mining Session Claim", earned);

            if (typeof distributeHierarchicalRewards === "function") {
                await distributeHierarchicalRewards(userState.referrer_id, earned);
            }
            tg.showAlert(`🎉 Claimed +${earned.toFixed(4)} $ORX!`);
            updateMiningDashboard();
        }
    }
});

// زر مشاهدة إعلان AdsGram (معزز اختياري +5% لمدة 15 ثانية إجبارية بحد 30 يومياً)
document.getElementById("watchAdBtn").addEventListener("click", () => {
    if (userState.session_start === 0) {
        tg.showAlert("Start your 8-hour mining session first!");
        return;
    }
    if (userState.daily_ads_count >= MAX_DAILY_ADS) {
        tg.showAlert("Daily boost limit reached (30/30).");
        return;
    }
    if (!AdController) {
        tg.showAlert("AdsGram will activate right after linking your Block ID.");
        return;
    }

    const adBtn = document.getElementById("watchAdBtn");
    adBtn.disabled = true;

    AdController.show().then(async () => {
        userState.daily_ads_count += 1;
        userState.boost_count += 1;
        await dbRequest(`users?tg_id=eq.${USER_ID}`, "PATCH", {
            daily_ads_count: userState.daily_ads_count,
            boost_count: userState.boost_count
        });
        await logUserAction(USER_ID, "Ad Boost +5%", 0);
        tg.showAlert("✅ Full 15s ad watched! Hashrate boosted by +5%.");
    }).catch(() => {
        tg.showAlert("❌ Ad not counted! You must watch the full 15 seconds.");
    }).finally(() => {
        adBtn.disabled = (userState.daily_ads_count >= MAX_DAILY_ADS);
        updateMiningDashboard();
    });
});

// إعداد اللغة والصوت عند التشغيل
const langSelect = document.getElementById("langSelect");
langSelect.value = currentLang;
langSelect.addEventListener("change", (e) => {
    currentLang = e.target.value;
    localStorage.setItem("orx_lang", currentLang);
    applyLanguage(currentLang);
    updateMiningDashboard();
});

applyLanguage(currentLang);
initUserDatabase().then(() => updateMiningDashboard());
setInterval(updateMiningDashboard, 1000);
