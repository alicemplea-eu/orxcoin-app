const translations = {
    en: {
        balance: "Total Balance",
        speed: "Rate:",
        start: "START MINING",
        mining: "MINING ACTIVE...",
        claim: "CLAIM $ORX",
        remaining: "Session Timer:",
        watchAd: "Watch Ad (15s) +5% Speed",
        adsLeft: "Daily Ads Left:",
        wpTitle: "ORXcoin Whitepaper",
        supplyTitle: "Tokenomics (99M Fixed)",
        roadTitle: "Roadmap (TON Network)",
        navMine: "⛏️ Mine",
        navInfo: "📄 Whitepaper"
    },
    ar: {
        balance: "الرصيد الإجمالي",
        speed: "السرعة:",
        start: "ابدأ التعدين",
        mining: "جاري التعدين...",
        claim: "اجمع الأرباح $ORX",
        remaining: "وقت الجلسة المتبقي:",
        watchAd: "شاهد إعلان (15ث) +5% سرعة",
        adsLeft: "الإعلانات المتبقية اليوم:",
        wpTitle: "الورقة البيضاء ORXcoin",
        supplyTitle: "اقتصاد العملة (99 مليون ثابت)",
        roadTitle: "خارطة الطريق (شبكة TON)",
        navMine: "⛏️ التعدين",
        navInfo: "📄 الورقة البيضاء"
    },
    ru: {
        balance: "Общий баланс",
        speed: "Скорость:",
        start: "НАЧАТЬ МАЙНИНГ",
        mining: "МАЙНИНГ АКТИВЕН...",
        claim: "ЗАБРАТЬ $ORX",
        remaining: "Таймер сессии:",
        watchAd: "Реклама (15с) +5% Скорость",
        adsLeft: "Осталось рекламы:",
        wpTitle: "Белая книга ORXcoin",
        supplyTitle: "Токеномика (99M Фикс)",
        roadTitle: "Дорожная карта (Сеть TON)",
        navMine: "⛏️ Майнинг",
        navInfo: "📄 Документация"
    },
    es: {
        balance: "Balance Total",
        speed: "Velocidad:",
        start: "INICIAR MINERÍA",
        mining: "MINANDO...",
        claim: "RECLAMAR $ORX",
        remaining: "Tiempo de sesión:",
        watchAd: "Ver Anuncio (15s) +5% Vel.",
        adsLeft: "Anuncios diarios:",
        wpTitle: "Libro Blanco ORXcoin",
        supplyTitle: "Tokenomics (99M Fijo)",
        roadTitle: "Hoja de Ruta (Red TON)",
        navMine: "⛏️ Minar",
        navInfo: "📄 Whitepaper"
    }
};

function applyLanguage(lang) {
    const dict = translations[lang] || translations.en;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(el => {
        const key = el.getAttribute("data-i18n");
        if (dict[key]) el.innerText = dict[key];
    });
}
