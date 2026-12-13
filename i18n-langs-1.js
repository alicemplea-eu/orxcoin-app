// =========================================================================
// ORXcoin ($ORX) - Internationalization Engine & Languages Part 1/3 (v4.5)
// Core Translator + Languages: EN, AR, RU, FA
// =========================================================================

window.ORX_I18N = window.ORX_I18N || {};
window.currentLang = localStorage.getItem('orx_lang_chosen') || 'en';

window.t = function (key, fallback) {
    const dict = window.ORX_I18N[window.currentLang] || window.ORX_I18N.en || {};
    if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
    const enDict = window.ORX_I18N.en || {};
    if (Object.prototype.hasOwnProperty.call(enDict, key)) return enDict[key];
    return fallback || key;
};

window.setLanguage = async function (langCode, persistToServer) {
    const code = (langCode && window.ORX_I18N[langCode]) ? langCode : 'en';
    window.currentLang = code;
    localStorage.setItem('orx_lang_chosen', code);

    const isRtl = (code === 'ar' || code === 'fa');
    document.documentElement.lang = code;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.body.classList.toggle('rtl-mode', isRtl);

    const badgeEl = document.getElementById('currentLangCode');
    if (badgeEl) badgeEl.textContent = code.toUpperCase();

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
        const key = el.getAttribute('data-i18n');
        if (key) el.textContent = window.t(key, el.textContent);
    });

    if (typeof window.renderAllRoyalTasks === 'function') window.renderAllRoyalTasks();
    if (typeof window.renderWalletStatusUI === 'function') window.renderWalletStatusUI();
    if (typeof window.loadReferralHierarchy === 'function') window.loadReferralHierarchy();
    if (typeof window.updateUI === 'function') window.updateUI();

    if (persistToServer !== false && window.sbClient && window.currentUser && window.currentUser.tg_id) {
        try {
            await window.sbClient.from('users').update({ lang: code }).eq('tg_id', window.currentUser.tg_id);
            window.currentUser.lang = code;
        } catch (e) {}
    }
};

window.ORX_I18N.en = {
    nav_home: 'Home', nav_earn: 'Earn', nav_friends: 'Friends', nav_economy: 'Economy', nav_wallet: 'Wallet', nav_profile: 'Profile',
    start_mining: 'START MINING', mining_active_now: 'Mining Active Now', claim_mined_orx: 'CLAIM MINED $ORX',
    boost_speed: 'Boost Speed (+1.5%)', session_output_lbl: 'Current Session Output',
    daily_checkin_title: 'Daily Royal Check-In', daily_checkin_sub: 'Claim consecutive daily $ORX rewards',
    vision_title: 'Royal Vision Reward', vision_sub: 'Watch a short sponsor message for +0.01 $ORX', watch_earn: 'WATCH & EARN',
    tasks_daily_header: 'Daily HODL Tasks', tasks_partner_header: 'Partner Tasks', tasks_community_header: 'Community & Extra Tasks',
    hodl_t1: 'Hold 1.00 $ORX', hodl_t2: 'Hold 5.00 $ORX', hodl_t3: 'Hold 10.00 $ORX', hodl_t4: 'Hold 25.00 $ORX', hodl_t5: 'Hold 50.00 $ORX',
    task_partner_ton: 'Explore TON Ecosystem Portal', task_partner_wallet: 'Discover Tonkeeper Web3 Wallet', task_partner_nft: 'Visit Getgems TON Marketplace',
    task_comm_channel: 'Join Official ORXcoin Channel', task_comm_share: 'Share ORXcoin Bot with Allies', task_comm_protocol: 'Read ORX Transparency Vision',
    claim: 'CLAIM', claimed: 'Claimed', completed: 'Done', start_task: 'GO', daily_bonus: 'Daily Bonus', partner_verified: 'Partner Task', community_task: 'Community',
    connect_wallet: 'Connect TON Wallet', disconnect_wallet: 'Disconnect Wallet', verify_identity: 'Verify Sovereign Identity (0.05 TON)',
    verified_sovereign: 'Verified Sovereign Pioneer', unverified_pioneer: 'Unverified Pioneer',
    you_commander: 'You (Commander)', direct_allies: 'Direct Allies', network_allies: 'Network Allies',
    verified_short: 'Verified', pending_short: 'Pending', no_allies_yet: 'No invited allies yet. Share your royal link to build your network.',
    copied_success: 'Copied!', copy_invite: 'Copy Invite Link', share_telegram: 'Share on Telegram',
    economy_page_title: 'Economy & Future Vision', economy_chart_title: 'Proposed Token Allocation',
    eco_mining_pct: 'Community Mining (70%)', eco_liq_pct: 'Liquidity & Markets (15%)', eco_dev_pct: 'Development & Security (10%)', eco_mkt_pct: 'Marketing & Partners (5%)',
    eco_disclaimer: 'Transparent Notice: This allocation is a proposed initial framework. Final supply and distribution will be verified on-chain upon official TON smart contract deployment.',
    vis_1_title: '1. ORX Mining (Current Foundation)', vis_1_desc: 'Active server-secured mining and reward system.',
    vis_2_title: '2. ORX Token (Future Milestone)', vis_2_desc: 'Real verifiable Jetton token on the TON blockchain.',
    vis_3_title: '3. ORX Transparency (Future Milestone)', vis_3_desc: 'Public dashboard for supply, wallets, and on-chain proofs.',
    vis_4_title: '4. ORX Community (Future Milestone)', vis_4_desc: 'Decentralized governance, proposals, voting, and alliances.'
};

window.ORX_I18N.ar = {
    nav_home: 'الرئيسية', nav_earn: 'المهام', nav_friends: 'الأصدقاء', nav_economy: 'الاقتصاد', nav_wallet: 'المحفظة', nav_profile: 'حسابي',
    start_mining: 'بدء التعدين', mining_active_now: 'التعدين نشط الآن', claim_mined_orx: 'جمع $ORX المعدّن',
    boost_speed: 'تسريع التعدين (+1.5%)', session_output_lbl: 'ناتج جلسة التعدين الحالية',
    daily_checkin_title: 'تسجيل الحضور الملكي اليومي', daily_checkin_sub: 'اجمع مكافآت $ORX اليومية المتتالية',
    vision_title: 'مكافأة الرؤية الملكية', vision_sub: 'شاهد رسالة راعٍ قصيرة مقابل +0.01 $ORX', watch_earn: 'شاهد واربح',
    tasks_daily_header: 'المهام اليومية (HODL)', tasks_partner_header: 'مهام الشركاء', tasks_community_header: 'مهام إضافية ومجتمعية',
    hodl_t1: 'احتفظ بـ 1.00 $ORX', hodl_t2: 'احتفظ بـ 5.00 $ORX', hodl_t3: 'احتفظ بـ 10.00 $ORX', hodl_t4: 'احتفظ بـ 25.00 $ORX', hodl_t5: 'احتفظ بـ 50.00 $ORX',
    task_partner_ton: 'استكشف بوابة نظام TON البيئي', task_partner_wallet: 'تعرّف على محفظة Tonkeeper', task_partner_nft: 'زيارة سوق Getgems على TON',
    task_comm_channel: 'الانضمام للقناة الرسمية لـ ORXcoin', task_comm_share: 'مشاركة بوت ORXcoin مع الأصدقاء', task_comm_protocol: 'قراءة رؤية الشفافية والاقتصاد',
    claim: 'جمع', claimed: 'تم الجمع', completed: 'مكتمل', start_task: 'انطلق', daily_bonus: 'مكافأة يومية', partner_verified: 'مهمة شريك', community_task: 'مجتمعية',
    connect_wallet: 'ربط محفظة TON', disconnect_wallet: 'قطع اتصال المحفظة', verify_identity: 'توثيق الهوية السيادية (0.05 TON)',
    verified_sovereign: 'رائد سيادي موثّق', unverified_pioneer: 'رائد غير موثّق',
    you_commander: 'أنت (القائد)', direct_allies: 'حلفاء مباشرون', network_allies: 'شبكة الحلفاء',
    verified_short: 'موثّق', pending_short: 'معلّق', no_allies_yet: 'لا يوجد حلفاء مدعوون بعد. شارك رابطك الملكي لبناء شبكتك.',
    copied_success: 'تم النسخ!', copy_invite: 'نسخ رابط الدعوة', share_telegram: 'مشاركة عبر تليجرام',
    economy_page_title: 'الاقتصاد والرؤية المستقبلية', economy_chart_title: 'التوزيع المقترح للعملة',
    eco_mining_pct: 'التعدين المجتمعي (70%)', eco_liq_pct: 'السيولة والأسواق (15%)', eco_dev_pct: 'التطوير والأمن (10%)', eco_mkt_pct: 'التسويق والشراكات (5%)',
    eco_disclaimer: 'تنويه شفاف: هذا التوزيع هو إطار أولي مقترح، وسيتم تثبيت المعروض وإثبات التوزيع فعلياً على البلوكشين عند إطلاق العقد الذكي الرسمي على TON.',
    vis_1_title: '1. ORX Mining (الأساس الحالي)', vis_1_desc: 'نظام التعدين والمكافآت الحالي المؤمّن على الخادم.',
    vis_2_title: '2. ORX Token (مستقبلي)', vis_2_desc: 'عملة فعلية قابلة للتحقق على شبكة TON.',
    vis_3_title: '3. ORX Transparency (مستقبلي)', vis_3_desc: 'منصة عامة لعرض المعروض والتوزيع والمحافظ والمعاملات.',
    vis_4_title: '4. ORX Community (مستقبلي)', vis_4_desc: 'حوكمة ومقترحات وتصويت وسفراء وشراكات مجتمعية.'
};
window.ORX_I18N.ru = {
    nav_home: 'Главная', nav_earn: 'Задания', nav_friends: 'Друзья', nav_economy: 'Экономика', nav_wallet: 'Кошелёк', nav_profile: 'Профиль',
    start_mining: 'НАЧАТЬ МАЙНИНГ', mining_active_now: 'Майнинг активен', claim_mined_orx: 'ЗАБРАТЬ $ORX',
    boost_speed: 'Ускорить (+1.5%)', session_output_lbl: 'Добыто за текущую сессию',
    daily_checkin_title: 'Ежедневный королевский вход', daily_checkin_sub: 'Получайте ежедневные награды $ORX',
    vision_title: 'Награда Royal Vision', vision_sub: 'Посмотрите сообщение спонсора за +0.01 $ORX', watch_earn: 'СМОТРЕТЬ',
    tasks_daily_header: 'Ежедневные задания (HODL)', tasks_partner_header: 'Задания партнёров', tasks_community_header: 'Задания сообщества',
    hodl_t1: 'Держать 1.00 $ORX', hodl_t2: 'Держать 5.00 $ORX', hodl_t3: 'Держать 10.00 $ORX', hodl_t4: 'Держать 25.00 $ORX', hodl_t5: 'Держать 50.00 $ORX',
    task_partner_ton: 'Изучить экосистему TON', task_partner_wallet: 'Открыть кошелёк Tonkeeper', task_partner_nft: 'Посетить маркетплейс Getgems',
    task_comm_channel: 'Подписаться на канал ORXcoin', task_comm_share: 'Поделиться ботом с друзьями', task_comm_protocol: 'Изучить экономику и прозрачность',
    claim: 'ЗАБРАТЬ', claimed: 'Получено', completed: 'Готово', start_task: 'ПЕРЕЙТИ', daily_bonus: 'Ежедневно', partner_verified: 'Партнёр', community_task: 'Сообщество',
    connect_wallet: 'Подключить TON кошелёк', disconnect_wallet: 'Отключить кошелёк', verify_identity: 'Суверенная верификация (0.05 TON)',
    verified_sovereign: 'Верифицированный пионер', unverified_pioneer: 'Неверифицированный пионер',
    you_commander: 'Вы (Командир)', direct_allies: 'Прямые союзники', network_allies: 'Сеть союзников',
    verified_short: 'Подтверждён', pending_short: 'Ожидает', no_allies_yet: 'Пока нет приглашённых друзей. Поделитесь ссылкой!',
    copied_success: 'Скопировано!', copy_invite: 'Копировать ссылку', share_telegram: 'Поделиться в Telegram',
    economy_page_title: 'Экономика и Видение', economy_chart_title: 'Предлагаемое распределение',
    eco_mining_pct: 'Майнинг сообщества (70%)', eco_liq_pct: 'Ликвидность (15%)', eco_dev_pct: 'Разработка и безопасность (10%)', eco_mkt_pct: 'Маркетинг и партнёры (5%)',
    eco_disclaimer: 'Прозрачное уведомление: данное распределение является предварительным и будет подтверждено в сети TON при запуске смарт-контракта.',
    vis_1_title: '1. ORX Mining (Текущая основа)', vis_1_desc: 'Защищённая система майнинга и наград.',
    vis_2_title: '2. ORX Token (Будущий этап)', vis_2_desc: 'Реальный проверяемый токен в сети TON.',
    vis_3_title: '3. ORX Transparency (Будущий этап)', vis_3_desc: 'Публичная панель эмиссии, кошельков и транзакций.',
    vis_4_title: '4. ORX Community (Будущий этап)', vis_4_desc: 'Управление, предложения, голосования и партнёрства.'
};
window.ORX_I18N.fa = {
    nav_home: 'خانه', nav_earn: 'وظایف', nav_friends: 'دوستان', nav_economy: 'اقتصاد', nav_wallet: 'کیف پول', nav_profile: 'پروفایل',
    start_mining: 'شروع استخراج', mining_active_now: 'استخراج فعال است', claim_mined_orx: 'دریافت $ORX استخراج‌شده',
    boost_speed: 'افزایش سرعت (+1.5%)', session_output_lbl: 'خروجی جلسه استخراج فعلی',
    daily_checkin_title: 'ورود روزانه سلطنتی', daily_checkin_sub: 'پاداش‌های روزانه متوالی $ORX را دریافت کنید',
    vision_title: 'پاداش بینش سلطنتی', vision_sub: 'پیام کوتاه حامی را ببینید و +0.01 $ORX بگیرید', watch_earn: 'تماشا و پاداش',
    tasks_daily_header: 'وظایف روزانه (HODL)', tasks_partner_header: 'وظایف شرکا', tasks_community_header: 'وظایف انجمن و اضافی',
    hodl_t1: 'نگهداری 1.00 $ORX', hodl_t2: 'نگهداری 5.00 $ORX', hodl_t3: 'نگهداری 10.00 $ORX', hodl_t4: 'نگهداری 25.00 $ORX', hodl_t5: 'نگهداری 50.00 $ORX',
    task_partner_ton: 'کاوش در اکوسیستم TON', task_partner_wallet: 'آشنایی با کیف پول Tonkeeper', task_partner_nft: 'بازدید از بازار Getgems',
    task_comm_channel: 'عضویت در کانال رسمی ORXcoin', task_comm_share: 'اشتراک‌گذاری ربات با دوستان', task_comm_protocol: 'مطالعه چشم‌انداز شفافیت و اقتصاد',
    claim: 'دریافت', claimed: 'دریافت شد', completed: 'انجام شد', start_task: 'شروع', daily_bonus: 'پاداش روزانه', partner_verified: 'شریک تجاری', community_task: 'انجمن',
    connect_wallet: 'اتصال کیف پول TON', disconnect_wallet: 'قطع اتصال کیف پول', verify_identity: 'تأیید هویت حاکمیتی (0.05 TON)',
    verified_sovereign: 'پیشگام تأییدشده', unverified_pioneer: 'پیشگام تأییدنشده',
    you_commander: 'شما (فرمانده)', direct_allies: 'متحدان مستقیم', network_allies: 'شبکه متحدان',
    verified_short: 'تأییدشده', pending_short: 'در انتظار', no_allies_yet: 'هنوز دوستی دعوت نشده است. لینک سلطنتی خود را به اشتراک بگذارید.',
    copied_success: 'کپی شد!', copy_invite: 'کپی لینک دعوت', share_telegram: 'اشتراک در تلگرام',
    economy_page_title: 'اقتصاد و چشم‌انداز آینده', economy_chart_title: 'توزیع پیشنهادی توکن',
    eco_mining_pct: 'استخراج انجمن (70%)', eco_liq_pct: 'نقدینگی و بازارها (15%)', eco_dev_pct: 'توسعه و امنیت (10%)', eco_mkt_pct: 'بازاریابی و شرکا (5%)',
    eco_disclaimer: 'اطلاعیه شفاف: این توزیع یک چارچوب اولیه پیشنهادی است و عرضه نهایی پس از استقرار قرارداد هوشمند در TON تأیید خواهد شد.',
    vis_1_title: '1. ORX Mining (پایه فعلی)', vis_1_desc: 'سیستم استخراج و پاداش فعلی ایمن‌شده در سرور.',
    vis_2_title: '2. ORX Token (هدف آینده)', vis_2_desc: 'توکن واقعی و قابل راستی‌آزمایی در شبکه TON.',
    vis_3_title: '3. ORX Transparency (هدف آینده)', vis_3_desc: 'پلتفرم عمومی نمایش عرضه، توزیع، کیف پول‌ها و تراکنش‌ها.',
    vis_4_title: '4. ORX Community (هدف آینده)', vis_4_desc: 'حاکمیت، پیشنهادها، رأی‌گیری و شراکت‌های انجمن.'
};
