// =========================================================================
// ORXcoin ($ORX) - Internationalization Engine & Languages Part 1/3 (v4.6)
// Complete Unabridged Dictionaries: EN, AR, RU, FA + Dynamic UI Refresh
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

    if (typeof window.renderDailySevenDaysGrid === 'function') window.renderDailySevenDaysGrid();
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
    current_tier_lbl: 'Your Current Tier', session_output_lbl: 'Current Session Output',
    start_mining: 'START MINING', mining_active_now: 'Mining Active Now', claim_mined_orx: 'CLAIM MINED $ORX',
    boost_speed: 'Boost Speed (+1.5%)',
    daily_checkin_title: 'Daily Royal Check-In', daily_checkin_sub: 'Claim consecutive 7-day $ORX rewards', day_word: 'Day',
    vision_title: 'Royal Vision Reward', vision_sub: 'Watch a short sponsor message for +0.01 $ORX', watch_earn: 'WATCH & EARN',
    tasks_daily_header: 'Daily HODL Tasks', tasks_partner_header: 'Partner Tasks', tasks_community_header: 'Community & Extra Tasks',
    coming_soon_dots: 'Coming soon...', leaderboard_title: 'Royal Leaderboard', leaderboard_coming_sub: 'Coming soon... Global miner rankings will be unveiled here.',
    hodl_t1: 'Hold 1.00 $ORX', hodl_t2: 'Hold 5.00 $ORX', hodl_t3: 'Hold 10.00 $ORX', hodl_t4: 'Hold 25.00 $ORX', hodl_t5: 'Hold 50.00 $ORX',
    claim: 'CLAIM', claimed: 'Claimed', completed: 'Done', start_task: 'GO', daily_bonus: 'Daily Bonus', partner_verified: 'Partner Task', community_task: 'Community',
    ambassador_title: 'Royal Ambassador Program', ambassador_sub: 'Earn rewards when your invited allies complete Sovereign Verification and their first mining cycle.',
    invited_friends_lbl: 'Invited Friends', verified_allies_lbl: 'Verified',
    you_commander: 'You (Commander)', direct_allies: 'Direct Allies', network_allies: 'Network Allies',
    verified_short: 'Verified', pending_short: 'Pending', sessions_label: 'Sessions',
    no_allies_yet: 'No invited allies yet. Share your royal link to build your network.',
    copied_success: 'Copied!', copy_invite: 'Copy Invite Link', share_telegram: 'Share on Telegram',
    share_invite_msg: 'Join ORXcoin ($ORX) Royal Protocol on TON and mine $ORX together!',
    confirmed_balance_lbl: 'Confirmed Stacked Balance', confirmed_balance_sub: 'Accumulated from completed mining sessions & verified rewards',
    sovereign_status_lbl: 'Sovereign Status', connect_wallet: 'Connect TON Wallet', disconnect_wallet: 'Disconnect Wallet',
    verify_identity: 'Verify Sovereign Identity (0.05 TON)', verified_sovereign: 'Verified Sovereign Pioneer', unverified_pioneer: 'Unverified Pioneer',
    hodl_mult_title: 'HODL Mining Speed Multiplier', hodl_mult_sub: 'Permanent mining speed boost based on your confirmed $ORX balance',
    sovereign_withdraw_title: 'Sovereign $ORX Withdrawal',
    withdraw_locked_msg: 'Locked: Connect your TON wallet and complete Sovereign Verification (0.05 TON) to unlock withdrawals.',
    request_withdrawal_btn: 'REQUEST WITHDRAWAL', fee_label: 'Fee (5%)', net_label: 'Net',
    withdraw_limits_note: 'Min: 10.00 $ORX | Max: 200.00 $ORX | Network Fee: 5% | Processing: Up to 24h',
    gross_label: 'Gross', no_withdrawals_yet: 'No withdrawal requests yet.',
    security_notice_msg: 'Security Notice: Multiple accounts detected on this device/network. Referral rewards are restricted.',
    doc_whitepaper: 'Whitepaper', doc_roadmap: 'Roadmap', doc_tokenomics: 'Tokenomics', doc_terms: 'Terms & Rules',
    economy_page_title: 'Economy & Future Vision', economy_chart_title: 'Proposed Token Allocation',
    eco_mining_pct: 'Community Mining (70%)', eco_liq_pct: 'Liquidity & Markets (15%)', eco_dev_pct: 'Development & Security (10%)', eco_mkt_pct: 'Marketing & Partners (5%)',
    eco_disclaimer: 'Transparent Notice: This allocation is a proposed initial framework. Final supply and distribution will be verified on-chain upon official TON smart contract deployment.',
    vis_1_title: '1. ORX Mining (Current Foundation)', vis_1_desc: 'Active server-secured mining and reward system.',
    vis_2_title: '2. ORX Token (Future Milestone)', vis_2_desc: 'Real verifiable Jetton token on the TON blockchain.',
    vis_3_title: '3. ORX Transparency (Future Milestone)', vis_3_desc: 'Public dashboard for supply, wallets, and on-chain proofs.',
    vis_4_title: '4. ORX Community (Future Milestone)', vis_4_desc: 'Decentralized governance, proposals, voting, and alliances.',
    conn_error: 'Connection error. Please reload inside Telegram.',
    task_conn_err: 'Connection error. Unable to verify task.',
    task_insufficient_err: 'Insufficient $ORX balance for this task.',
    task_already_claimed_err: 'This daily task was already claimed today.',
    task_already_done_err: 'This task has already been completed.',
    task_failed_err: 'Failed to complete task. Please try again.',
    boost_failed: 'Boost ad failed to load. Please try again.',
    boost_limit_reached: 'Maximum 30 daily boosts reached.',
    ad_unavailable: 'Sponsor ad service unavailable right now.',
    vision_failed: 'Sponsor message failed to load. Please try again.',
    vision_cooldown: 'Royal Vision reward is on cooldown.',
    checkin_already_done: 'Daily check-in already claimed today.',
    checkin_failed: 'Daily check-in failed. Please retry.',
    change_avatar_btn: 'Change Avatar',
    hodl_bonus_lbl: 'HODL Bonus',
    save_btn: 'Save',
    nickname_placeholder: 'Nickname',
    docs_section_title: 'ORX Protocol Documentation',
    tasks_video_header: 'Royal Video & Boost Tasks',
    boost_task_title: 'Boost Mining Speed',
    boost_task_sub: 'Watch sponsor videos to boost mining speed (+1.5% each)',
    task_status_available: 'Available',
    task_status_cooldown: 'Cooldown',
    task_status_completed: 'Completed',
    remaining_views_lbl: 'Remaining',
    watch_boost_btn: 'Boost +1.5%'
};
window.ORX_I18N.ar = {
    nav_home: 'الرئيسية', nav_earn: 'المهام', nav_friends: 'الأصدقاء', nav_economy: 'الاقتصاد', nav_wallet: 'المحفظة', nav_profile: 'حسابي',
    current_tier_lbl: 'مستواك الحالي', session_output_lbl: 'ناتج جلسة التعدين الحالية',
    start_mining: 'بدء التعدين', mining_active_now: 'التعدين نشط الآن', claim_mined_orx: 'جمع $ORX المعدّن',
    boost_speed: 'تسريع التعدين (+1.5%)',
    daily_checkin_title: 'تسجيل الحضور الملكي اليومي', daily_checkin_sub: 'اجمع مكافآت الـ 7 أيام المتتالية من $ORX', day_word: 'يوم',
    vision_title: 'مكافأة الرؤية الملكية', vision_sub: 'شاهد رسالة راعٍ قصيرة مقابل +0.01 $ORX', watch_earn: 'شاهد واربح',
    tasks_daily_header: 'المهام اليومية (HODL)', tasks_partner_header: 'مهام الشركاء', tasks_community_header: 'مهام إضافية ومجتمعية',
    coming_soon_dots: 'قريباً...', leaderboard_title: 'لوحة الصدارة الملكية', leaderboard_coming_sub: 'قريباً... سيتم الكشف عن ترتيب كبار المعدّنين هنا.',
    hodl_t1: 'احتفظ بـ 1.00 $ORX', hodl_t2: 'احتفظ بـ 5.00 $ORX', hodl_t3: 'احتفظ بـ 10.00 $ORX', hodl_t4: 'احتفظ بـ 25.00 $ORX', hodl_t5: 'احتفظ بـ 50.00 $ORX',
    claim: 'جمع', claimed: 'تم الجمع', completed: 'مكتمل', start_task: 'انطلق', daily_bonus: 'مكافأة يومية', partner_verified: 'مهمة شريك', community_task: 'مجتمعية',
    ambassador_title: 'برنامج السفراء الملكي', ambassador_sub: 'اربح المكافآت عندما يُكمل حلفاؤك المدعوون التوثيق السيادي وأول دورة تعدين لهم.',
    invited_friends_lbl: 'الأصدقاء المدعوون', verified_allies_lbl: 'الموثّقون',
    you_commander: 'أنت (القائد)', direct_allies: 'حلفاء مباشرون', network_allies: 'شبكة الحلفاء',
    verified_short: 'موثّق', pending_short: 'معلّق', sessions_label: 'الجلسات',
    no_allies_yet: 'لا يوجد حلفاء مدعوون بعد. شارك رابطك الملكي لبناء شبكتك.',
    copied_success: 'تم النسخ!', copy_invite: 'نسخ رابط الدعوة', share_telegram: 'مشاركة عبر تليجرام',
    share_invite_msg: 'انضم إلى بروتوكول ORXcoin ($ORX) الملكي على شبكة TON ولنعدّن $ORX معاً!',
    confirmed_balance_lbl: 'الرصيد المتراكم المؤكد', confirmed_balance_sub: 'متراكم من جلسات التعدين المكتملة والمكافآت الموثقة',
    sovereign_status_lbl: 'حالة التوثيق السيادي', connect_wallet: 'ربط محفظة TON', disconnect_wallet: 'قطع اتصال المحفظة',
    verify_identity: 'توثيق الهوية السيادية (0.05 TON)', verified_sovereign: 'رائد سيادي موثّق', unverified_pioneer: 'رائد غير موثّق',
    hodl_mult_title: 'مضاعف سرعة التعدين (HODL)', hodl_mult_sub: 'زيادة دائمة في سرعة التعدين بناءً على رصيدك المؤكد من $ORX',
    sovereign_withdraw_title: 'السحب السيادي لعملة $ORX',
    withdraw_locked_msg: 'مقفل: اربط محفظة TON وأكمل التوثيق السيادي (0.05 TON) لفتح السحب.',
    request_withdrawal_btn: 'طلب سحب الرصيد', fee_label: 'الرسوم (5%)', net_label: 'الصافي',
    withdraw_limits_note: 'الحد الأدنى: 10.00 $ORX | الأقصى: 200.00 $ORX | رسوم الشبكة: 5% | المعالجة: حتى 24 ساعة',
    gross_label: 'الإجمالي', no_withdrawals_yet: 'لا توجد طلبات سحب حتى الآن.',
    security_notice_msg: 'تنبيه أمني: تم رصد تعدد حسابات على هذا الجهاز أو الشبكة. تم تقييد مكافآت الإحالة.',
    doc_whitepaper: 'الورقة البيضاء', doc_roadmap: 'خارطة الطريق', doc_tokenomics: 'اقتصاد العملة', doc_terms: 'الشروط والقواعد',
    economy_page_title: 'الاقتصاد والرؤية المستقبلية', economy_chart_title: 'التوزيع المقترح للعملة',
    eco_mining_pct: 'التعدين المجتمعي (70%)', eco_liq_pct: 'السيولة والأسواق (15%)', eco_dev_pct: 'التطوير والأمن (10%)', eco_mkt_pct: 'التسويق والشراكات (5%)',
    eco_disclaimer: 'تنويه شفاف: هذا التوزيع هو إطار أولي مقترح، وسيتم تثبيت المعروض وإثبات التوزيع فعلياً على البلوكشين عند إطلاق العقد الذكي الرسمي على TON.',
    vis_1_title: '1. ORX Mining (الأساس الحالي)', vis_1_desc: 'نظام التعدين والمكافآت الحالي المؤمّن على الخادم.',
    vis_2_title: '2. ORX Token (مستقبلي)', vis_2_desc: 'عملة فعلية قابلة للتحقق على شبكة TON.',
    vis_3_title: '3. ORX Transparency (مستقبلي)', vis_3_desc: 'منصة عامة لعرض المعروض والتوزيع والمحافظ والمعاملات.',
    vis_4_title: '4. ORX Community (مستقبلي)', vis_4_desc: 'حوكمة ومقترحات وتصويت وسفراء وشراكات مجتمعية.',
    conn_error: 'خطأ في الاتصال. يرجى إعادة فتح التطبيق داخل تليجرام.',
    task_conn_err: 'خطأ في الاتصال. تعذّر التحقق من المهمة.',
    task_insufficient_err: 'رصيد $ORX غير كافٍ لإتمام هذه المهمة.',
    task_already_claimed_err: 'تم جمع مكافأة هذه المهمة اليومية بالفعل اليوم.',
    task_already_done_err: 'تم إكمال هذه المهمة مسبقاً.',
    task_failed_err: 'فشل إتمام المهمة. يرجى المحاولة مرة أخرى.',
    boost_failed: 'فشل تحميل إعلان التسريع. يرجى المحاولة مجدداً.',
    boost_limit_reached: 'تم الوصول للحد الأقصى (30 تسريعاً يومياً).',
    ad_unavailable: 'خدمة الإعلانات غير متاحة حالياً.',
    vision_failed: 'فشل تحميل رسالة الراعي. يرجى المحاولة مجدداً.',
    vision_cooldown: 'مكافأة الرؤية الملكية في فترة انتظار.',
    checkin_already_done: 'تم تسجيل الحضور اليومي بالفعل اليوم.',
    checkin_failed: 'فشل تسجيل الحضور اليومي. يرجى المحاولة مجدداً.',
    change_avatar_btn: 'تغيير الصورة',
    hodl_bonus_lbl: 'مكافأة HODL',
    save_btn: 'حفظ',
    nickname_placeholder: 'الاسم المستعار',
    docs_section_title: 'وثائق بروتوكول ORX',
    tasks_video_header: 'مهام الفيديو والتسريع الملكية',
    boost_task_title: 'تسريع التعدين (+1.5%)',
    boost_task_sub: 'شاهد فيديوهات الراعي لرفع سرعة التعدين (+1.5% لكل مشاهدة)',
    task_status_available: 'متاحة',
    task_status_cooldown: 'فترة انتظار',
    task_status_completed: 'مكتملة',
    remaining_views_lbl: 'المتبقي',
    watch_boost_btn: 'تسريع +1.5%'
};
window.ORX_I18N.ru = {
    nav_home: 'Главная', nav_earn: 'Задания', nav_friends: 'Друзья', nav_economy: 'Экономика', nav_wallet: 'Кошелёк', nav_profile: 'Профиль',
    current_tier_lbl: 'Ваш текущий уровень', session_output_lbl: 'Добыто за текущую сессию',
    start_mining: 'НАЧАТЬ МАЙНИНГ', mining_active_now: 'Майнинг активен', claim_mined_orx: 'ЗАБРАТЬ $ORX',
    boost_speed: 'Ускорить (+1.5%)',
    daily_checkin_title: 'Ежедневный королевский вход', daily_checkin_sub: 'Получайте награды $ORX 7 дней подряд', day_word: 'День',
    vision_title: 'Награда Royal Vision', vision_sub: 'Посмотрите сообщение спонсора за +0.01 $ORX', watch_earn: 'СМОТРЕТЬ',
    tasks_daily_header: 'Ежедневные задания (HODL)', tasks_partner_header: 'Задания партнёров', tasks_community_header: 'Задания сообщества',
    coming_soon_dots: 'Скоро...', leaderboard_title: 'Таблица лидеров', leaderboard_coming_sub: 'Скоро... Рейтинг лучших майнеров появится здесь.',
    hodl_t1: 'Держать 1.00 $ORX', hodl_t2: 'Держать 5.00 $ORX', hodl_t3: 'Держать 10.00 $ORX', hodl_t4: 'Держать 25.00 $ORX', hodl_t5: 'Держать 50.00 $ORX',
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
    vis_4_title: '4. ORX Community (Будущий этап)', vis_4_desc: 'Управление, предложения, голосования и партнёрства.',
    conn_error: 'Ошибка подключения. Перезапустите в Telegram.',
    task_conn_err: 'Ошибка подключения. Не удалось проверить задание.',
    task_failed_err: 'Не удалось выполнить задание. Попробуйте снова.',
    boost_failed: 'Не удалось загрузить рекламу ускорения.',
    change_avatar_btn: 'Сменить аватар',
    hodl_bonus_lbl: 'Бонус HODL',
    save_btn: 'Сохранить',
    nickname_placeholder: 'Псевдоним',
    docs_section_title: 'Документация протокола ORX',
    tasks_video_header: 'Видео и задания ускорения',
    boost_task_title: 'Ускорить майнинг (+1.5%)',
    boost_task_sub: 'Смотрите видео спонсора для ускорения майнинга (+1.5% за просмотр)',
    task_status_available: 'Доступно',
    task_status_cooldown: 'Ожидание',
    task_status_completed: 'Завершено',
    remaining_views_lbl: 'Осталось',
    watch_boost_btn: 'Ускорить +1.5%'
};
window.ORX_I18N.fa = {
    nav_home: 'خانه', nav_earn: 'وظایف', nav_friends: 'دوستان', nav_economy: 'اقتصاد', nav_wallet: 'کیف پول', nav_profile: 'پروفایل',
    current_tier_lbl: 'سطح فعلی شما', session_output_lbl: 'خروجی جلسه استخراج فعلی',
    start_mining: 'شروع استخراج', mining_active_now: 'استخراج فعال است', claim_mined_orx: 'دریافت $ORX استخراج‌شده',
    boost_speed: 'افزایش سرعت (+1.5%)',
    daily_checkin_title: 'ورود روزانه سلطنتی', daily_checkin_sub: 'پاداش‌های متوالی ۷ روزه $ORX را دریافت کنید', day_word: 'روز',
    vision_title: 'پاداش بینش سلطنتی', vision_sub: 'پیام کوتاه حامی را ببینید و +0.01 $ORX بگیرید', watch_earn: 'تماشا و پاداش',
    tasks_daily_header: 'وظایف روزانه (HODL)', tasks_partner_header: 'وظایف شرکا', tasks_community_header: 'وظایف انجمن و اضافی',
    coming_soon_dots: 'به‌زودی...', leaderboard_title: 'جدول برترین‌ها', leaderboard_coming_sub: 'به‌زودی... رتبه‌بندی استخراج‌کنندگان برتر اینجا نمایش داده می‌شود.',
    hodl_t1: 'نگهداری 1.00 $ORX', hodl_t2: 'نگهداری 5.00 $ORX', hodl_t3: 'نگهداری 10.00 $ORX', hodl_t4: 'نگهداری 25.00 $ORX', hodl_t5: 'نگهداری 50.00 $ORX',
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
    vis_4_title: '4. ORX Community (هدف آینده)', vis_4_desc: 'حاکمیت، پیشنهادها، رأی‌گیری و شراکت‌های انجمن.',
    conn_error: 'خطا در اتصال. لطفاً برنامه را در تلگرام باز کنید.',
    task_conn_err: 'خطا در اتصال. امکان بررسی وظیفه وجود ندارد.',
    task_failed_err: 'انجام وظیفه ناموفق بود. دوباره تلاش کنید.',
    boost_failed: 'بارگذاری تبلیغ افزایش سرعت ناموفق بود.',
    change_avatar_btn: 'تغییر تصویر',
    hodl_bonus_lbl: 'پاداش HODL',
    save_btn: 'ذخیره',
    nickname_placeholder: 'نام مستعار',
    docs_section_title: 'اسناد پروتکل ORX',
    tasks_video_header: 'وظایف ویدیویی و افزایش سرعت',
    boost_task_title: 'افزایش سرعت استخراج (+1.5%)',
    boost_task_sub: 'برای افزایش سرعت استخراج ویدیوهای حامی را تماشا کنید (+1.5% هر بار)',
    task_status_available: 'در دسترس',
    task_status_cooldown: 'زمان انتظار',
    task_status_completed: 'تکمیل‌شده',
    remaining_views_lbl: 'باقی‌مانده',
    watch_boost_btn: 'افزایش +1.5%'
};
