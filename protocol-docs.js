// =========================================================================
// ORXcoin ($ORX) - Institutional Protocol Documents Engine (v4.7 - Part 1/3)
// 11-Language Support + Auto RTL/LTR Alignment + Official Docs #1 to #7
// =========================================================================

window.ORX_DOCS_REGISTRY = window.ORX_DOCS_REGISTRY || {};

window.ORX_DOC_LANG_HEADERS = {
    en: { dir: 'ltr', badge: 'Official English Edition (v1.0 — In Development)' },
    ar: { dir: 'rtl', badge: 'النسخة العربية الرسمية (الإصدار 1.0 — قيد التطوير)' },
    ru: { dir: 'ltr', badge: 'Официальная документация (v1.0 — В разработке)' },
    fa: { dir: 'rtl', badge: 'مستندات رسمی پروتکل (نسخه ۱.۰ — در حال توسعه)' },
    tr: { dir: 'ltr', badge: 'Resmi Protokol Belgeleri (v1.0 — Geliştirme Aşamasında)' },
    fr: { dir: 'ltr', badge: 'Documentation Officielle (v1.0 — En Développement)' },
    es: { dir: 'ltr', badge: 'Documentación Oficial (v1.0 — En Desarrollo)' },
    de: { dir: 'ltr', badge: 'Offizielle Protokolldokumente (v1.0 — In Entwicklung)' },
    hi: { dir: 'ltr', badge: 'आधिकारिक प्रोटोकॉल दस्तावेज़ (v1.0 — विकासाधीन)' },
    zh: { dir: 'ltr', badge: '官方协议白皮书与文档 (v1.0 — 开发中)' },
    pt: { dir: 'ltr', badge: 'Documentação Oficial do Protocolo (v1.0 — Em Desenvolvimento)' }
};

window.ORX_DOC_KEY_ALIASES = {
    fairplay: 'terms',
    mining: 'protocol',
    orx_mining: 'protocol',
    token: 'tokenomics',
    orx_token: 'tokenomics',
    jetton: 'tokenomics',
    orx_transparency: 'transparency',
    community: 'governance',
    orx_community: 'governance',
    audit: 'security'
};

window.ORX_DOCS_REGISTRY.whitepaper = {
    num: 1,
    title_ar: '1. الورقة البيضاء الرسمية — WHITEPAPER',
    title_en: '1. WHITEPAPER — Official Project Overview',
    body_ar: `
        <h4>1. مقدمة المشروع (Introduction)</h4>
        <p>مشروع ORXcoin ($ORX) هو بروتوكول رقمي مجتمعي مصمم للعمل داخل بيئة Telegram Mini Apps، ويهدف إلى بناء منظومة تعدين رقمي عادلة وشفافة وقابلة للتطور التدريجي نحو شبكة TON. المشروع حالياً في مرحلة التطوير والتأسيس (Version 1.0 — In Development)، ولا يدّعي وجود عقد ذكي منشور على الشبكة الرئيسية حالياً.</p>
        <h4>2. الرؤية والأهداف السبعة (Vision & 7 Core Goals)</h4>
        <ul>
            <li>1) تمكين المستخدمين من المشاركة السهلة والآمنة في التعدين الرقمي عبر Telegram.</li>
            <li>2) بناء مجتمع عالمي نشط قائم على الشفافية والمصداقية الكاملة.</li>
            <li>3) تطبيق ضوابط صارمة لحماية الأرصدة ومنع التلاعب والحسابات الوهمية.</li>
            <li>4) فصل الأرصدة الداخلية عن الأرصدة المؤهلة للسحب والأرصدة المستقبلية على البلوكشين.</li>
            <li>5) تصميم اقتصاد عملة متوازن ومستدام قبل الاعتماد النهائي للمعروض.</li>
            <li>6) الاستعداد التقني والأمني الكامل لإطلاق عملة $ORX على شبكة TON.</li>
            <li>7) إشراك المجتمع تدريجياً في الحوكمة والمقترحات التطويرية.</li>
        </ul>
        <h4>3. البنية التقنية المعتمدة (Technical Architecture)</h4>
        <p>تعتمد المنظومة الحالية على واجهة Telegram Mini App مستضافة عبر Vercel، وإدارة الكود المصدري عبر GitHub، وقاعدة بيانات مركزية في Supabase مع سياسات حماية الصفوف (RLS)، ودوال خادم آمنة (Edge Functions) لمعالجة العمليات الحساسة والإشعارات.</p>
        <h4>4. المبادئ الخمسة الحاكمة وإخلاء المسؤولية</h4>
        <p>الشفافية المطلقة، الأمان أولاً، العدالة بين المعدّنين، قوة المجتمع، والاستدامة دون وعود مالية مضللة. جميع الأرصدة الحالية هي أرصدة رقمية داخلية ضمن مرحلة التأسيس ولا تمثل أداة استثمارية مضمونة العائد.</p>
    `,
    body_en: `
        <h4>1. Project Introduction</h4>
        <p>ORXcoin ($ORX) is a community-driven digital protocol engineered for Telegram Mini Apps, aiming to build a fair, transparent, and scalable digital mining ecosystem transitioning progressively toward the TON blockchain. The project is currently in its active foundation phase (Version 1.0 — In Development) and does not claim a deployed mainnet smart contract yet.</p>
        <h4>2. Vision & Seven Core Goals</h4>
        <ul>
            <li>1) Enable accessible and secure participation in digital mining inside Telegram.</li>
            <li>2) Build an active global community anchored in full transparency and credibility.</li>
            <li>3) Enforce strict server-side controls to protect balances and prevent bots or abuse.</li>
            <li>4) Maintain clear separation between Internal Balances, Eligible Balances, and future On-Chain Balances.</li>
            <li>5) Design a balanced, sustainable token economy prior to final supply ratification.</li>
            <li>6) Complete full technical and security readiness for deploying $ORX on TON.</li>
            <li>7) Gradually empower the community through governance proposals and voting.</li>
        </ul>
        <h4>3. Verified Technical Architecture</h4>
        <p>The current infrastructure runs as a Telegram Mini App hosted on Vercel, version-controlled via GitHub, backed by a centralized Supabase PostgreSQL database with Row Level Security (RLS) and secure Edge Functions for notifications and critical logic.</p>
        <h4>4. Five Governing Principles & Disclaimer</h4>
        <p>Absolute transparency, security first, miner fairness, community strength, and long-term sustainability. Current balances are internal protocol accounting units during development and do not represent guaranteed financial returns.</p>
    `
};
window.ORX_DOCS_REGISTRY.protocol = {
    num: 2,
    title_ar: '2. البروتوكول التقني الرسمي — TECHNICAL PROTOCOL',
    title_en: '2. TECHNICAL PROTOCOL — Architecture & Ledger Rules',
    body_ar: `
        <h4>1. مبادئ البروتوكول الثمانية</h4>
        <p>الحقيقة الواحدة في الخادم (Single Source of Truth)، التحقق من هوية Telegram، عدم الثقة بمدخلات العميل، تسجيل كل حركة في دفتر العمليات (Ledger)، منع التكرار (Idempotency)، عزل الصلاحيات، التدقيق المستمر، وقابلية الترقية الآمنة.</p>
        <h4>2. الهوية وبروتوكول جلسات التعدين</h4>
        <p>يرتبط كل حساب بالمعرّف الفريد <code>tg_id</code>. تمر جلسة التعدين بثلاث مراحل: البداية (تحديد وقت النهاية وضبط حالة الإشعار)، الاحتساب الزمني الدقيق على الخادم، والانتهاء والجمع المؤكد.</p>
        <h4>3. دفتر الأرصدة (Ledger) والسحب</h4>
        <p>يُسجل كل حدث في جدول <code>user_logs</code> (بداية تعدين، جمع جلسة، مكافأة يومية، مهمة، توثيق، أو طلب سحب). تمر طلبات السحب بحالات منضبطة من <code>PENDING</code> حتى الإتمام أو الإلغاء (<code>CANCELLED</code>) مع حجز الرصيد لمنع السحب المزدوج.</p>
        <h4>4. قاعدة البيانات والتكامل المستقبلي مع TON</h4>
        <p>تُدار البيانات عبر Supabase مع تفعيل RLS، وتُصمم الهياكل لتكون متوافقة مستقبلاً مع معيار Jetton على شبكة TON بعد اكتمال التدقيق الأمني.</p>
    `,
    body_en: `
        <h4>1. Eight Protocol Principles</h4>
        <p>Server Single Source of Truth, Telegram identity verification, zero-trust client validation, immutable ledger logging, idempotency keys, privilege separation, continuous auditing, and safe upgradeability.</p>
        <h4>2. Identity & Mining Session Protocol</h4>
        <p>Every account is anchored to its unique Telegram ID (<code>tg_id</code>). Each 8-hour mining session follows three strict server states: session initialization with notification flag reset, exact elapsed time calculation, and verified reward claim.</p>
        <h4>3. Ledger & Withdrawal Lifecycle</h4>
        <p>Every balance mutation is recorded in <code>user_logs</code>. Withdrawal requests progress through controlled lifecycle states from <code>PENDING</code> to <code>COMPLETED</code> or <code>CANCELLED</code> with server-confirmed balance locking.</p>
        <h4>4. Database Security & Future TON Integration</h4>
        <p>Data is protected via Supabase RLS policies and architected for seamless future synchronization with a verified TON Jetton smart contract.</p>
    `
};

window.ORX_DOCS_REGISTRY.tokenomics = {
    num: 3,
    title_ar: '3. النظام الاقتصادي للعملة — TOKENOMICS',
    title_en: '3. TOKENOMICS — Proposed Economic Model',
    body_ar: `
        <h4>1. إجمالي المعروض (Total Supply Status)</h4>
        <p>إجمالي المعروض النهائي لعملة $ORX <strong>غير معتمد نهائياً بعد</strong>، وسيتم تثبيته وإعلانه رسمياً بشفافية كاملة قبل نشر العقد الذكي على شبكة TON.</p>
        <h4>2. فئات التوزيع المقترحة (Proposed Allocation)</h4>
        <ul>
            <li><strong>التعدين والمكافآت المجتمعية:</strong> 70% لدعم المعدّنين الأوائل والنشطين.</li>
            <li><strong>السيولة والأسواق:</strong> 15% لدعم استقرار السيولة عند الإطلاق المستقبلي.</li>
            <li><strong>التطوير والأمن والبنية التحتية:</strong> 10% لاستمرارية التطوير والتدقيق.</li>
            <li><strong>التسويق والشراكات الاستراتيجية:</strong> 5% لتوسيع انتشار المشروع.</li>
        </ul>
        <h4>3. مكافآت التعدين والإحالة ومكافحة التضخم</h4>
        <p>تعتمد مكافآت التعدين على النشاط الفعلي والالتزام اليومي مع آليات تناقص تدريجي عند نمو الشبكة، ومكافآت إحالة من مستويين (10% للمستوى الأول و5% للمستوى الثاني)، مع آليات حرق واستحقاق زمني (Vesting) لحماية الاقتصاد من التضخم.</p>
    `,
    body_en: `
        <h4>1. Total Supply Status</h4>
        <p>The final total supply of $ORX is <strong>not yet finalized</strong> and will be officially ratified and publicly disclosed prior to deploying the smart contract on TON.</p>
        <h4>2. Proposed Allocation Categories</h4>
        <ul>
            <li><strong>Community Mining & Rewards:</strong> 70% dedicated to active miners and ecosystem participants.</li>
            <li><strong>Liquidity & Markets:</strong> 15% reserved to support market stability upon launch.</li>
            <li><strong>Development, Security & Infrastructure:</strong> 10% for ongoing engineering and audits.</li>
            <li><strong>Marketing & Strategic Partnerships:</strong> 5% for global adoption and alliances.</li>
        </ul>
        <h4>3. Mining, Referrals & Anti-Inflation Controls</h4>
        <p>Rewards scale with verified activity and HODL loyalty tiers, supported by two-tier referral rewards (10% Tier 1 / 5% Tier 2), vesting schedules, and burn mechanisms.</p>
    `
};

window.ORX_DOCS_REGISTRY.roadmap = {
    num: 4,
    title_ar: '4. خارطة الطريق الرسمية — OFFICIAL ROADMAP',
    title_en: '4. OFFICIAL ROADMAP — Eight Development Phases',
    body_ar: `
        <h4>المراحل الثماني المعتمدة ومعايير الإنجاز</h4>
        <ul>
            <li><strong>المرحلة 1 — التأسيس (Foundation — قيد التطوير الحالي):</strong> إطلاق التطبيق المصغر على Telegram، بناء نظام التعدين الأساسي، وربط قاعدة البيانات.</li>
            <li><strong>المرحلة 2 — الأمان والبنية المالية:</strong> تعزيز حماية RLS، نظام مكافحة الاحتيال، وتأمين دفتر العمليات والسحوبات.</li>
            <li><strong>المرحلة 3 — النسخة التجريبية الموسعة (Beta):</strong> اختبار الضغط، تحسين الأداء، وتطوير تجربة المستخدم متعددة اللغات.</li>
            <li><strong>المرحلة 4 — الشفافية والمجتمع:</strong> إطلاق مركز الشفافية العام وتوسيع قنوات التواصل والحوكمة المجتمعية.</li>
            <li><strong>المرحلة 5 — اقتصاد العملة النهائي:</strong> اعتماد الأرقام النهائية للمعروض وجداول الاستحقاق ونشرها للعامة.</li>
            <li><strong>المرحلة 6 — تطوير وتدقيق عقد TON:</strong> برمجة عقد Jetton على TON واختباره على Testnet وإخضاعه للتدقيق الأمني.</li>
            <li><strong>المرحلة 7 — إطلاق العملة (Token Launch):</strong> نشر العقد الرسمي وفتح بوابة الربط والتحويل على شبكة TON.</li>
            <li><strong>المرحلة 8 — التوسع وتبني المجتمع:</strong> بناء الشراكات، الإدراج في المنصات الموثوقة، وتفعيل الحوكمة المجتمعية.</li>
        </ul>
    `,
    body_en: `
        <h4>Eight Official Phases & Completion Milestones</h4>
        <ul>
            <li><strong>Phase 1 — Foundation (In Active Development):</strong> Launch Telegram Mini App, core mining engine, and server database sync.</li>
            <li><strong>Phase 2 — Security & Financial Architecture:</strong> Enforce RLS policies, anti-fraud checks, and server-confirmed withdrawals.</li>
            <li><strong>Phase 3 — Expanded Beta:</strong> Stress testing, performance optimization, and 11-language localization.</li>
            <li><strong>Phase 4 — Transparency & Community:</strong> Public transparency center and community governance channels.</li>
            <li><strong>Phase 5 — Final Tokenomics Ratification:</strong> Publish finalized token supply and vesting schedules.</li>
            <li><strong>Phase 6 — TON Smart Contract & Audit:</strong> Develop TON Jetton contract, deploy on Testnet, and pass independent audit.</li>
            <li><strong>Phase 7 — Official Token Launch:</strong> Deploy mainnet contract and activate on-chain claims.</li>
            <li><strong>Phase 8 — Ecosystem Expansion:</strong> Exchange listings, strategic partnerships, and community governance.</li>
        </ul>
    `
};
window.ORX_DOCS_REGISTRY.transparency = {
    num: 5,
    title_ar: '5. سياسة الشفافية والإفصاح — TRANSPARENCY & DISCLOSURE',
    title_en: '5. TRANSPARENCY & DISCLOSURE POLICY',
    body_ar: `
        <h4>1. مركز شفافية ORX (ORX Transparency Center)</h4>
        <p>يلتزم المشروع بعرض إحصائيات المجتمع، نشاط التعدين، والفصل الواضح بين الرصيد الداخلي (Internal Balance)، الرصيد المؤهل (Eligible Balance)، والرصيد على البلوكشين (On-Chain Balance) فور الإطلاق.</p>
        <h4>2. الإفصاح عن المحافظ والخزينة والتقارير</h4>
        <p>تُعلن عناوين محافظ الخزينة والسيولة والفريق للعموم عند الإنشاء، مع نشر سجل التحديثات وتقارير دورية (أسبوعية، شهرية، وفصلية)، وإتاحة التحقق المستقل وقناة رسمية للإبلاغ عن الأخطاء.</p>
    `,
    body_en: `
        <h4>1. ORX Transparency Center</h4>
        <p>The project commits to publishing community metrics, mining statistics, and clear separation between Internal Balances, Eligible Balances, and future On-Chain Balances.</p>
        <h4>2. Wallet Disclosure & Periodic Reports</h4>
        <p>Treasury, liquidity, and team wallet addresses will be publicly disclosed upon creation alongside weekly, monthly, and quarterly progress reports and a public bug reporting channel.</p>
    `
};

window.ORX_DOCS_REGISTRY.security = {
    num: 6,
    title_ar: '6. سياسة الأمن والحماية والتدقيق — SECURITY & AUDIT',
    title_en: '6. SECURITY & AUDIT POLICY',
    body_ar: `
        <h4>1. طبقات الحماية التقنية</h4>
        <p>حماية جلسات Telegram والتحقق من <code>initData</code>، عزل المفاتيح السرية في بيئة Vercel الآمنة، تفعيل Row Level Security (RLS) في Supabase، وحماية مستودعات GitHub ومنافذ API من الوصول غير المصرح به.</p>
        <h4>2. تصنيف الثغرات والاستجابة للحوادث</h4>
        <p>تُصنف الثغرات الأمنية من P0 (حرجة) إلى P3 (منخفضة) مع خطة استجابة فورية لعزل أي خلل، وإخضاع العقد الذكي المستقبلي على TON لتدقيق أمني مستقل قبل الإطلاق.</p>
    `,
    body_en: `
        <h4>1. Multi-Layer Technical Protection</h4>
        <p>Telegram session validation, isolated environment secrets on Vercel, Supabase Row Level Security (RLS), protected GitHub repositories, and strict API rate limiting.</p>
        <h4>2. Vulnerability Classification & Incident Response</h4>
        <p>Security issues are triaged from P0 (Critical) to P3 (Low) with rapid containment procedures and mandatory independent smart contract auditing before TON mainnet deployment.</p>
    `
};

window.ORX_DOCS_REGISTRY.governance = {
    num: 7,
    title_ar: '7. الحوكمة ومشاركة المجتمع — GOVERNANCE & COMMUNITY',
    title_en: '7. GOVERNANCE & COMMUNITY PARTICIPATION',
    body_ar: `
        <h4>1. دور المجتمع والحوكمة التدريجية</h4>
        <p>يؤمن المشروع بأن المجتمع هو الركيزة الأساسية للنجاح؛ لذا يُتاح للمعدّنين تقديم المقترحات والمشاركة في استطلاعات التطوير، وصولاً إلى الحوكمة اللامركزية على شبكة TON بعد إطلاق العملة.</p>
        <h4>2. مسؤوليات الفريق والقنوات الرسمية</h4>
        <p>يلتزم الفريق بالإدارة العادلة للقنوات الرسمية، مكافحة الحسابات الوهمية، وحماية الأعضاء من الروابط المزيفة وانتحال الهوية.</p>
    `,
    body_en: `
        <h4>1. Progressive Community Governance</h4>
        <p>Community feedback and proposals guide protocol improvements during development, evolving toward decentralized on-chain governance after the TON token launch.</p>
        <h4>2. Official Channel Integrity</h4>
        <p>The team maintains fair moderation across official channels, actively combats impersonation, and protects miners from fraudulent links.</p>
    `
};

window.openProtocolDoc = function (docKey) {
    const rawKey = String(docKey || 'whitepaper').trim().toLowerCase();
    const key = (window.ORX_DOC_KEY_ALIASES && window.ORX_DOC_KEY_ALIASES[rawKey]) || rawKey;
    const modal = document.getElementById('orxDocModal');
    const titleEl = document.getElementById('orxDocTitle');
    const bodyEl = document.getElementById('orxDocBody');
    const dialogEl = modal ? modal.querySelector('.orx-doc-dialog') : null;
    if (!modal || !titleEl || !bodyEl) return;

    const registry = window.ORX_DOCS_REGISTRY || {};
    const doc = registry[key] || registry[rawKey] || registry.whitepaper;
    if (!doc) return;

    const lang = window.currentLang || 'en';
    const meta = window.ORX_DOC_LANG_HEADERS[lang] || window.ORX_DOC_LANG_HEADERS.en;
    const isArabic = (lang === 'ar');

    if (dialogEl) dialogEl.setAttribute('dir', meta.dir);
    bodyEl.setAttribute('dir', meta.dir);

    const allKeys = Object.keys(registry).sort(function (a, b) {
        return (registry[a].num || 99) - (registry[b].num || 99);
    });

    let navHtml = `<div style="font-size:11px;color:#38bdf8;margin-bottom:8px;font-weight:700;">${meta.badge}</div>`;
    navHtml += '<div class="doc-index-pills">';
    allKeys.forEach(function (k) {
        const item = registry[k];
        const activeClass = (k === key || k === rawKey) ? 'active' : '';
        navHtml += `<button class="doc-pill-btn ${activeClass}" onclick="window.openProtocolDoc('${k}')">#${item.num}</button>`;
    });
    navHtml += '</div>';

    const docTitle = doc['title_' + lang] || (isArabic ? (doc.title_ar || doc.title) : (doc.title_en || doc.title));
    const docContent = doc['body_' + lang] || (isArabic ? (doc.body_ar || doc.body) : (doc.body_en || doc.body));

    titleEl.textContent = docTitle;
    bodyEl.innerHTML = navHtml + '<div class="doc-content-flow">' + docContent + '</div>';
    modal.style.display = 'flex';
    modal.classList.add('open', 'show');
    bodyEl.scrollTop = 0;

    if (typeof window.playTaskTone === 'function') window.playTaskTone();
};

window.closeProtocolDoc = function () {
    const modal = document.getElementById('orxDocModal');
    if (modal) {
        modal.style.display = 'none';
        modal.classList.remove('open', 'show');
    }
};
