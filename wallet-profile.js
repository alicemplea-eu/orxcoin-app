// تهيئة محفظة TON Connect الرسمية
let tonConnectUI = null;
if (typeof TON_CONNECT_UI !== "undefined") {
    tonConnectUI = new TON_CONNECT_UI.TonConnectUI({
        manifestUrl: window.location.origin + "/tonconnect-manifest.json",
        buttonRootId: "ton-connect"
    });
    tonConnectUI.onStatusChange(async (wallet) => {
        if (wallet && wallet.account && USER_ID) {
            userState.wallet_address = wallet.account.address;
            await dbRequest(`users?tg_id=eq.${USER_ID}`, "PATCH", { wallet_address: userState.wallet_address });
            updateProfileUI();
        }
    });
}

// تحديث واجهة الملف الشخصي وشارة التوثيق
function updateProfileUI() {
    const dot = document.getElementById("verifiedIcon");
    const statusTxt = document.getElementById("profileStatusText");
    const verifyBtn = document.getElementById("verifyAccountBtn");

    if (userState.is_verified) {
        if (dot) dot.className = "verified-dot";
        if (statusTxt) {
            statusTxt.innerText = "Verified ✅";
            statusTxt.style.color = "#38bdf8";
        }
        if (verifyBtn) {
            verifyBtn.disabled = true;
            verifyBtn.innerText = "Account Verified ✅";
        }
    }
}

// توثيق الحساب مقابل 0.05 TON (50,000,000 نانوتون)
document.getElementById("verifyAccountBtn").addEventListener("click", async () => {
    if (!USER_ID) return;
    if (!tonConnectUI || !tonConnectUI.wallet) {
        tg.showAlert("Connect your TON Wallet first!");
        return;
    }
    if (userState.is_verified) return;

    const transaction = {
        validUntil: Math.floor(Date.now() / 1000) + 600,
        messages: [{
            address: TREASURY_WALLET,
            amount: "50000000"
        }]
    };

    try {
        await tonConnectUI.sendTransaction(transaction);
        userState.is_verified = true;
        await dbRequest(`users?tg_id=eq.${USER_ID}`, "PATCH", { is_verified: true });
        await logUserAction(USER_ID, "Account Verification (0.05 TON)", 0);
        updateProfileUI();
        tg.showAlert("🎉 Account Verified! Hierarchical referrals & withdrawal unlocked.");
    } catch (e) {
        tg.showAlert("❌ Verification transaction cancelled.");
    }
});

// توزيع مكافآت الإحالة الهرمية (المستوى الأول 10% والمستوى الثاني 5% للموثقين فقط)
async function distributeHierarchicalRewards(tier1Id, minedAmount) {
    if (!tier1Id) return;
    const t1Res = await dbRequest(`users?tg_id=eq.${tier1Id}`);
    if (Array.isArray(t1Res) && t1Res.length > 0) {
        const t1User = t1Res[0];
        if (t1User.is_verified) {
            const reward1 = minedAmount * 0.10;
            const newBal1 = (parseFloat(t1User.balance) || 0) + reward1;
            await dbRequest(`users?tg_id=eq.${tier1Id}`, "PATCH", { balance: newBal1 });
            await logUserAction(tier1Id, "Tier 1 Referral (10%)", reward1);
        }
        if (t1User.referrer_id) {
            const t2Res = await dbRequest(`users?tg_id=eq.${t1User.referrer_id}`);
            if (Array.isArray(t2Res) && t2Res.length > 0 && t2Res[0].is_verified) {
                const reward2 = minedAmount * 0.05;
                const newBal2 = (parseFloat(t2Res[0].balance) || 0) + reward2;
                await dbRequest(`users?tg_id=eq.${t1User.referrer_id}`, "PATCH", { balance: newBal2 });
                await logUserAction(t1User.referrer_id, "Tier 2 Referral (5%)", reward2);
            }
        }
    }
}
// نسخ رابط الإحالة الخاص بالمستخدم
document.getElementById("copyRefBtn").addEventListener("click", () => {
    if (!USER_ID) return;
    const refLink = "https://" + "t.me" + "/ORXcoin_mine_bot/app?startapp=" + USER_ID;
    navigator.clipboard.writeText(refLink);
    tg.showAlert("📋 Invite link copied! Share it to build your network.");
});

// مهمة تسجيل الدخول اليومي المتجددة
document.getElementById("checkinBtn").addEventListener("click", async () => {
    if (!USER_ID) return;
    const todayStr = new Date().toDateString();
    if (userState.last_checkin === todayStr) {
        tg.showAlert("✅ Daily check-in already claimed today!");
        return;
    }
    const newStreak = (userState.streak_days || 0) + 1;
    const reward = Math.min(0.05 * newStreak, 0.50);
    userState.balance = (parseFloat(userState.balance) || 0) + reward;
    userState.last_checkin = todayStr;
    userState.streak_days = newStreak;

    await dbRequest(`users?tg_id=eq.${USER_ID}`, "PATCH", {
        balance: userState.balance,
        last_checkin: todayStr,
        streak_days: newStreak
    });
    await logUserAction(USER_ID, `Daily Check-in (Day ${newStreak})`, reward);
    updateMiningDashboard();
    tg.showAlert(`🎉 Day ${newStreak} Check-in claimed: +${reward.toFixed(2)} $ORX!`);
});

// مهمة دعم صندوق السيولة (مشاهدة 5 إعلانات اختيارية في اليوم)
document.getElementById("adTaskBtn").addEventListener("click", async () => {
    if (!USER_ID) return;
    if (userState.daily_ads_count < 5) {
        tg.showAlert(`Watch at least 5 optional ads today (${userState.daily_ads_count}/5).`);
        return;
    }
    const reward = 0.25;
    userState.balance = (parseFloat(userState.balance) || 0) + reward;
    await dbRequest(`users?tg_id=eq.${USER_ID}`, "PATCH", { balance: userState.balance });
    await logUserAction(USER_ID, "Liquidity Support Task", reward);
    updateMiningDashboard();
    tg.showAlert("🎉 +0.25 $ORX Liquidity Support bonus added!");
});

// زر طلب السحب (الحد الأدنى 50.00 $ORX للحسابات الموثقة فقط)
document.getElementById("withdrawBtn").addEventListener("click", () => {
    if (!userState.is_verified) {
        tg.showAlert("❌ Account not verified! Verify with 0.05 TON first.");
        return;
    }
    if ((parseFloat(userState.balance) || 0) < 50) {
        tg.showAlert("❌ Minimum withdrawal is 50.00 $ORX.");
        return;
    }
    tg.showAlert("⏳ Withdrawals unlock automatically at official DEX Listing (TGE) to protect liquidity.");
});

// تحميل بيانات الفريق ولوحة الشرف للموثقين
async function loadTeamAndLeaderboard() {
    if (!USER_ID) return;
    const t1List = await dbRequest(`users?referrer_id=eq.${USER_ID}&select=tg_id`);
    const count1 = Array.isArray(t1List) ? t1List.length : 0;
    document.getElementById("t1Count").innerText = count1;

    const topUsers = await dbRequest("users?is_verified=eq.true&order=balance.desc&limit=10");
    const boardEl = document.getElementById("leaderboardList");
    if (boardEl && Array.isArray(topUsers)) {
        boardEl.innerHTML = topUsers.map((u, idx) =>
            `<div class="log-row"><span>#${idx + 1} ${u.username || "Miner"} ✅</span><strong>${parseFloat(u.balance).toFixed(2)} $ORX</strong></div>`
        ).join("");
    }
}

// تحميل سجل النشاطات والسحوبات في الملف الشخصي
async function loadUserLogs() {
    if (!USER_ID) return;
    const logs = await dbRequest(`user_logs?tg_id=eq.${USER_ID}&order=id.desc&limit=15`);
    const logsEl = document.getElementById("logsList");
    if (logsEl && Array.isArray(logs)) {
        logsEl.innerHTML = logs.map(l =>
            `<div class="log-row"><span>${l.action_type}</span><strong>+${parseFloat(l.amount).toFixed(3)} $ORX</strong></div>`
        ).join("");
    }
}
