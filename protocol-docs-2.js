// =========================================================================
// ORXcoin ($ORX) - Institutional Protocol Documents Engine (v4.6 - Part 2/3)
// Complete Unabridged Bilingual Official Documents #8 to #14 (Version 1.0)
// =========================================================================

window.ORX_DOCS_REGISTRY = window.ORX_DOCS_REGISTRY || {};

window.ORX_DOCS_REGISTRY.privacy = {
    num: 8,
    title_ar: '8. سياسة الخصوصية وحماية البيانات — PRIVACY POLICY',
    title_en: '8. PRIVACY POLICY — Data Protection & User Rights',
    body_ar: `
        <h4>1. مبادئ الخصوصية الأساسية (Core Privacy Principles)</h4>
        <p>يلتزم مشروع ORXcoin ($ORX) بأعلى معايير الخصوصية وحماية البيانات الرقمية؛ حيث نطبق مبدأ تقليل البيانات (Data Minimization) فلا نجمع إلا المعلومات الضرورية تقنياً لتشغيل البروتوكول، وتأمين الحسابات، ومنع الاحتيال، وإرسال الإشعارات المرتبطة بنشاط المعدّن.</p>
        <h4>2. البيانات التي يتم جمعها (Collected Data Categories)</h4>
        <ul>
            <li><strong>بيانات هوية Telegram:</strong> المعرّف الرقمي الفريد (<code>tg_id</code>)، اسم المستخدم (Username)، الاسم المعروض (Nickname)، وصورة الملف الشخصي العامة إن وُجدت.</li>
            <li><strong>بيانات الاستخدام والتعدين:</strong> توقيت بدء وانتهاء جلسات التعدين، الرصيد الداخلي، سجل المكافآت والمهام، سجل الإحالات، وعنوان محفظة TON العامة عند ربطها طوعاً.</li>
            <li><strong>البيانات التقنية والأمنية:</strong> بصمة تقنية مشفرة للجهاز (Device Hash)، تفضيل اللغة المختارة، وسجل العمليات الأمنية (<code>user_logs</code>) لحماية الحساب من الاختراق أو التكرار.</li>
        </ul>
        <h4>3. الغرض من معالجة البيانات ومشاركتها مع الأطراف التقنية</h4>
        <p>تُستخدم البيانات حصرياً لتشغيل منظومة التعدين، توثيق الأرصدة، منع التلاعب، وإرسال تنبيهات التعدين والسحب. لا يتم مشاركة البيانات إلا مع مزودي البنية التحتية السحابية المعتمدين (Supabase للاستضافة وقواعد البيانات، وVercel للاستضافة، وTelegram لواجهة التطبيق المصغر) وفق ضوابط تشفير صارمة.</p>
        <h4>4. منع بيع البيانات وحماية المعلومات</h4>
        <p>يُمنع منعاً باتاً بيع أو تأجير أو المتاجرة ببيانات المستخدمين لأي طرف ثالث أو شبكة إعلانية تحت أي ظرف. تُحفظ جميع السجلات خلف سياسات عزل الصفوف (Row Level Security) وصلاحيات وصول مقيدة ومراقبة.</p>
        <h4>5. حقوق المستخدمين، حذف الحساب، والتوافق مع GDPR</h4>
        <p>يحق لكل مستخدم الاطلاع على سجلات نشاطه، فصل محفظته في أي وقت، أو طلب حذف حسابه وبياناته الشخصية بما يتوافق مع اللائحة الأوروبية العامة لحماية البيانات (GDPR) والقوانين الدولية المماثلة. يُحظر استخدام التطبيق لمن هم دون السن القانونية المحددة في بلدانهم.</p>
    `,
    body_en: `
        <h4>1. Core Privacy Principles</h4>
        <p>ORXcoin ($ORX) adheres to strict digital privacy and data protection standards. We enforce Data Minimization, collecting only information technically required to operate the protocol, secure user accounts, prevent fraud, and deliver mining notifications.</p>
        <h4>2. Collected Data Categories</h4>
        <ul>
            <li><strong>Telegram Identity Data:</strong> Unique Telegram numeric ID (<code>tg_id</code>), public username, display nickname, and public profile avatar URL if available.</li>
            <li><strong>Usage & Mining Data:</strong> Mining session timestamps, internal ledger balances, task and reward records, referral relationships, and voluntarily linked public TON wallet addresses.</li>
            <li><strong>Technical & Security Data:</strong> Encrypted device fingerprint hash, preferred UI language code, and security audit logs (<code>user_logs</code>) to prevent account abuse.</li>
        </ul>
        <h4>3. Processing Purpose & Infrastructure Partners</h4>
        <p>Data is processed exclusively to run mining operations, verify balances, prevent manipulation, and send Telegram alerts. Data is shared only with vetted infrastructure providers (Supabase, Vercel, and Telegram) under strict encryption controls.</p>
        <h4>4. Zero Data Selling & Information Security</h4>
        <p>Selling, renting, or trading user data to third parties or ad brokers is strictly prohibited under all circumstances. All records are protected behind Row Level Security (RLS) policies.</p>
        <h4>5. User Rights, Account Deletion & GDPR Compliance</h4>
        <p>Users have the right to inspect their activity logs, disconnect their wallet at any time, or request account and personal data deletion in alignment with GDPR and international standards. Use by minors below legal age is prohibited.</p>
    `
};
window.ORX_DOCS_REGISTRY.terms = {
    num: 9,
    title_ar: '9. شروط وأحكام الاستخدام — TERMS OF SERVICE',
    title_en: '9. TERMS OF SERVICE — Platform Rules & Fair Use',
    body_ar: `
        <h4>1. التعريفات الأساسية وأهلية الاستخدام</h4>
        <p>تشير عبارة "البروتوكول" أو "ORXcoin" إلى المنظومة التقنية والتطبيق المصغر على Telegram. باستخدامك للتطبيق، فإنك تقر بأنك تملك الأهلية القانونية الكاملة، وتلتزم باستخدام الخدمة بصفة شخصية مشروعة ومطابقة للقوانين المحلية والدولية.</p>
        <h4>2. إنشاء الحساب ومسؤولية المستخدم</h4>
        <p>يُنشأ الحساب تلقائياً عبر حسابك الشخصي في Telegram (<code>tg_id</code>). يلتزم كل مستخدم بحماية حسابه في Telegram ومحفظته الرقمية، ويُحظر مشاركة الحسابات أو بيعها أو استخدامها نيابة عن أطراف أخرى.</p>
        <h4>3. نظام التعدين والمكافآت وطبيعة الأرصدة الداخلية</h4>
        <p>تُمنح مكافآت التعدين والمهام وفق القواعد التقنية المعلنة في البروتوكول. جميع الأرصدة الظاهرة خلال مرحلة التأسيس والتطوير هي أرصدة رقمية داخلية (Internal Ledger Balances) تخضع للتدقيق والمراجعة الأمنية، ولا تُعد عملة قانونية أو أداة استثمارية مضمونة العائد قبل إطلاق العقد الذكي الرسمي على شبكة TON.</p>
        <h4>4. الإحالات والسحب العادل</h4>
        <p>يُسمح بدعوة الأصدقاء الحقيقيين فقط عبر رابط الإحالة الرسمي. تخضع طلبات السحب لشروط الأهلية، والحدود الدنيا والعليا، ورسوم الشبكة المعلنة، والمراجعة الأمنية.</p>
        <h4>5. الاستخدام المحظور وتعليق الحسابات</h4>
        <p>يُحظر تماماً استخدام أدوات الأتمتة، المحاكيات، السكربتات، مزارع الحسابات الوهمية، أو محاولة استغلال أي ثغرة تقنية. يحق لإدارة البروتوكول تجميد أو تعليق أي حساب يثبت تورطه في الاحتيال أو التلاعب دون أي التزام بتعويض الأرصدة الناتجة عن مخالفات.</p>
        <h4>6. حدود المسؤولية، الملكية الفكرية، وإخلاء المسؤولية المالية</h4>
        <p>جميع العلامات والشعارات والواجهات والأكواد الخاصة بـ ORXcoin محمية بموجب حقوق الملكية الفكرية. يُقدَّم التطبيق "كما هو" دون أي ضمانات مالية أو وعود بأرباح مستقبلية، ويتحمل المستخدم وحده مسؤولية قراراته الرقمية.</p>
    `,
    body_en: `
        <h4>1. Core Definitions & Eligibility</h4>
        <p>"The Protocol" or "ORXcoin" refers to the technical infrastructure and Telegram Mini App. By accessing the service, you confirm full legal capacity and agree to lawful personal use compliant with applicable regulations.</p>
        <h4>2. Account Creation & User Responsibility</h4>
        <p>Accounts are provisioned automatically via your personal Telegram ID (<code>tg_id</code>). Users are solely responsible for securing their Telegram account and TON wallet. Sharing, selling, or operating accounts on behalf of third parties is prohibited.</p>
        <h4>3. Mining System & Nature of Internal Balances</h4>
        <p>Mining and task rewards are granted strictly according to published protocol rules. All balances displayed during the foundation phase are Internal Ledger Balances subject to security auditing and do not constitute legal tender or guaranteed investment returns prior to TON smart contract launch.</p>
        <h4>4. Referrals & Fair Withdrawals</h4>
        <p>Only genuine individuals may be invited via your official referral link. Withdrawal requests are governed by eligibility rules, min/max thresholds, network fees, and security verification.</p>
        <h4>5. Prohibited Conduct & Account Suspension</h4>
        <p>Automation tools, emulators, scripts, Sybil account farms, and vulnerability exploitation are strictly forbidden. Protocol administrators reserve the right to freeze or suspend accounts involved in fraud without compensation.</p>
        <h4>6. Limitation of Liability, Intellectual Property & Financial Disclaimer</h4>
        <p>All ORXcoin branding, interfaces, and source code are protected intellectual property. The application is provided "as is" without financial guarantees or profit promises.</p>
    `
};
window.ORX_DOCS_REGISTRY.antifraud = {
    num: 10,
    title_ar: '10. نظام مكافحة الاحتيال والحسابات الوهمية — ANTI-FRAUD',
    title_en: '10. ANTI-FRAUD & ANTI-BOT SYSTEM',
    body_ar: `
        <h4>1. أنواع الاحتيال المستهدفة بالرصد</h4>
        <ul>
            <li>إنشاء مزارع حسابات وهمية (Sybil Attacks) لجمع مكافآت الإحالة بشكل غير مشروع.</li>
            <li>استخدام برامج المحاكاة (Emulators) أو السكربتات الآلية لتشغيل جلسات التعدين دون تدخل بشري.</li>
            <li>التلاعب بطلبات الواجهة البرمجية (API Spoofing) أو محاولة إرسال بيانات زائفة للخادم.</li>
        </ul>
        <h4>2. مبدأ العدالة الجوهري (Fairness Principle)</h4>
        <p>يلتزم البروتوكول بمبدأ عدم معاقبة المستخدمين الحقيقيين تلقائياً لمجرد مشاركتهم نفس شبكة الإنترنت المنزلية (Wi-Fi) أو امتلاك أفراد العائلة الواحدة أجهزة مختلفة؛ حيث تُعامل المؤشرات التقنية كإشارات تنبيه أولية تخضع للمراجعة السلوكية الدقيقة قبل فرض أي قيود دائمة.</p>
        <h4>3. طبقات المراقبة والحماية التقنية</h4>
        <p>تشمل المنظومة التحقق الصارم من جلسات Telegram، تحليل بصمة الجهاز المشفرة، مراقبة أنماط الإحالات المتسلسلة، وتطبيق حدود معدل الطلبات (Rate Limiting) على جميع نقاط الاتصال في قاعدة البيانات ودوال الخادم.</p>
        <h4>4. تقييم المخاطر، الاعتراض، ومعايير الاعتماد</h4>
        <p>يُصنَّف كل حساب وفق درجة موثوقية ديناميكية. في حال تقييد ميزة الإحالة لحساب ما بسبب الاشتباه بتعدد الحسابات، يُتاح للمستخدم تقديم طلب مراجعة عبر القنوات الرسمية لإثبات بشرية الحساب واستعادة كامل الصلاحيات فور التحقق.</p>
    `,
    body_en: `
        <h4>1. Targeted Fraud Vectors</h4>
        <ul>
            <li>Creating Sybil account farms to harvest referral bonuses illegitimately.</li>
            <li>Using emulators or automated scripts to run mining cycles without human interaction.</li>
            <li>API spoofing or attempting to inject falsified client payloads to the backend.</li>
        </ul>
        <h4>2. Core Fairness Principle</h4>
        <p>The protocol strictly avoids automatically penalizing genuine users simply for sharing a household Wi-Fi network or owning personal devices; technical flags serve as preliminary signals subject to behavioral review prior to permanent restrictions.</p>
        <h4>3. Monitoring & Technical Defense Layers</h4>
        <p>Defenses include strict Telegram session validation, encrypted device hash analysis, sequential referral pattern monitoring, and API rate limiting across database endpoints.</p>
        <h4>4. Risk Scoring, Appeals & Approval Standards</h4>
        <p>Accounts are evaluated dynamically. If referral privileges are restricted due to multi-account flags, users may submit a review appeal through official channels to verify authenticity.</p>
    `
};

window.ORX_DOCS_REGISTRY.mining_system = {
    num: 11,
    title_ar: '11. نظام التعدين والمكافآت — MINING & REWARDS',
    title_en: '11. MINING & REWARDS SYSTEM',
    body_ar: `
        <h4>1. مكونات نظام التعدين</h4>
        <p>يتكون النظام من دورة تعدين قياسية مدتها 8 ساعات، معدل تعدين أساسي (<code>0.0100 $ORX/h</code>)، مضاعفات الاحتفاظ اليومي (HODL Multiplier)، ومسرّعات الجلسة المعتمدة عبر الشركاء الإعلانيين.</p>
        <h4>2. المعادلة الرياضية المعتمدة (Reward Formula)</h4>
        <p>تُحتسب مكافأة كل جلسة تعدين على الخادم بدقة وفق المعادلة التالية:<br><code>Reward = Eligible Time × Base Rate × (1 + HODL Bonus% + Active Boost%)</code></p>
        <h4>3. الحدود التشغيلية ومنع التكرار (Idempotency)</h4>
        <p>تُضبط كل جلسة بحد أقصى 8 ساعات متواصلة، ولا يمكن بدء جلسة جديدة قبل انتهاء الجلسة الحالية وجمع ناتجها. يطبق الخادم مفاتيح منع التكرار (Idempotency) لضمان استحالة جمع مكافأة الجلسة الواحدة مرتين تحت أي ظرف تقني.</p>
        <h4>4. فصل الأرصدة الأربعة وسجل المكافآت</h4>
        <ul>
            <li><strong>الرصيد قيد التعدين (Pending Mining Output):</strong> ما يُنتج لحظياً خلال الجلسة النشطة قبل الجمع.</li>
            <li><strong>الرصيد المؤكد المتاح (Available Confirmed Balance):</strong> الرصيد المعتمد في قاعدة البيانات والقابل للاستخدام أو السحب عند استيفاء الشروط.</li>
            <li><strong>الرصيد المحجوز (Locked Balance):</strong> المبالغ المخصصة لطلبات السحب قيد المعالجة.</li>
            <li><strong>الرصيد المسحوب (Withdrawn Balance):</strong> إجمالي المبالغ التي أُتم تحويلها بنجاح.</li>
        </ul>
    `,
    body_en: `
        <h4>1. Mining System Components</h4>
        <p>The engine consists of a standard 8-hour mining cycle, base mining rate (<code>0.0100 $ORX/h</code>), HODL balance multipliers, and verified sponsor session speed boosts.</p>
        <h4>2. Official Reward Formula</h4>
        <p>Session rewards are calculated server-side according to:<br><code>Reward = Eligible Time × Base Rate × (1 + HODL Bonus% + Active Boost%)</code></p>
        <h4>3. Operational Limits & Idempotency</h4>
        <p>Each session is capped at 8 continuous hours, and a new cycle cannot begin until the active cycle finishes and is claimed. Server idempotency keys prevent double-claiming any session.</p>
        <h4>4. Four-State Balance Separation & Ledger</h4>
        <ul>
            <li><strong>Pending Mining Output:</strong> Real-time accrued output during an active session prior to claim.</li>
            <li><strong>Available Confirmed Balance:</strong> Verified database balance eligible for staking multipliers or withdrawal.</li>
            <li><strong>Locked Balance:</strong> Funds reserved for pending withdrawal requests under processing.</li>
            <li><strong>Withdrawn Balance:</strong> Cumulative total successfully transferred.</li>
        </ul>
    `
};
window.ORX_DOCS_REGISTRY.withdrawals_system = {
    num: 12,
    title_ar: '12. نظام السحب والمدفوعات — WITHDRAWALS & PAYMENTS',
    title_en: '12. WITHDRAWALS & PAYMENTS SYSTEM',
    body_ar: `
        <h4>1. حالات طلب السحب الثماني (8 Lifecycle States)</h4>
        <ul>
            <li><code>PENDING</code>: تم استلام الطلب وتوثيقه في قاعدة البيانات بانتظار الفرز.</li>
            <li><code>UNDER_REVIEW</code>: الطلب قيد الفحص الأمني ومراجعة سلامة الأرصدة والإحالات.</li>
            <li><code>APPROVED</code>: تمت الموافقة على الطلب وجدولته للتحويل.</li>
            <li><code>PROCESSING</code>: يجري تجهيز المعاملة على البنية التحتية للدفع.</li>
            <li><code>SENT</code>: تم بث المعاملة إلى الشبكة.</li>
            <li><code>COMPLETED</code>: تم تأكيد وصول التحويل بنجاح وإغلاق الطلب.</li>
            <li><code>REJECTED</code>: رُفض الطلب لوجود مخالفة أمنية أو عدم استيفاء الشروط.</li>
            <li><code>CANCELLED</code>: أُلغي الطلب مع إعادة الرصيد المحجوز إلى رصيد المستخدم.</li>
        </ul>
        <h4>2. شروط الأهلية ومراحل التنفيذ الآمن</h4>
        <p>يشترط لتقديم طلب سحب: ربط محفظة TON صالحة، إتمام التوثيق السيادي (<code>0.05 TON</code>)، وتوفر رصيد مؤكد لا يقل عن <code>10.00 $ORX</code> ولا يتجاوز <code>200.00 $ORX</code> للطلب الواحد.</p>
        <h4>3. حجز الرصيد (Locked Balance)، الرسوم، والإشعارات</h4>
        <p>لا يتم خصم أي مبلغ من واجهة التطبيق إلا بعد تأكيد إدراج الطلب في جدول <code>withdrawals</code> في الخادم. تُقتطع رسوم شبكة بنسبة <code>5%</code> لتغطية تكاليف المعالجة والغاز، ويصل إشعار فوري للمستخدم عبر Telegram عند تغير حالة الطلب.</p>
    `,
    body_en: `
        <h4>1. Eight Withdrawal Lifecycle States</h4>
        <ul>
            <li><code>PENDING</code>: Request received and logged in the database awaiting triage.</li>
            <li><code>UNDER_REVIEW</code>: Under security audit verifying balance and referral integrity.</li>
            <li><code>APPROVED</code>: Approved and queued for disbursement.</li>
            <li><code>PROCESSING</code>: Transaction being prepared on the payment infrastructure.</li>
            <li><code>SENT</code>: Transaction broadcast to the network.</li>
            <li><code>COMPLETED</code>: Transfer confirmed and request closed.</li>
            <li><code>REJECTED</code>: Declined due to security violation or unmet eligibility.</li>
            <li><code>CANCELLED</code>: Cancelled with reserved funds restored to user balance.</li>
        </ul>
        <h4>2. Eligibility Rules & Safe Execution</h4>
        <p>Submitting a withdrawal requires a linked valid TON wallet, completed Sovereign Verification (<code>0.05 TON</code>), and a confirmed balance between <code>10.00 $ORX</code> and <code>200.00 $ORX</code> per request.</p>
        <h4>3. Balance Locking, Fees & Notifications</h4>
        <p>Balances are deducted only after Supabase confirms insertion into <code>withdrawals</code>. A <code>5%</code> network fee applies, and instant Telegram notifications are sent upon status updates.</p>
    `
};

window.ORX_DOCS_REGISTRY.distribution = {
    num: 13,
    title_ar: '13. نظام توزيع العملة وتخصيص المعروض — DISTRIBUTION',
    title_en: '13. TOKEN DISTRIBUTION & ALLOCATION',
    body_ar: `
        <h4>1. فئات التخصيص المقترحة (Proposed Allocation Categories)</h4>
        <ul>
            <li><strong>التعدين والمكافآت المجتمعية (70%):</strong> مخصصة حصرياً للمعدّنين النشطين ومكافآت المشاركة والإحالات.</li>
            <li><strong>السيولة والأسواق (15%):</strong> لتوفير سيولة مستقرة في المنصات اللامركزية والمركزية عند الإطلاق.</li>
            <li><strong>التطوير والأمن والبنية التحتية (10%):</strong> لتمويل التطوير المستمر، الخوادم، والتدقيق الأمني.</li>
            <li><strong>التسويق والشراكات الاستراتيجية (5%):</strong> لبناء التحالفات وتوسيع قاعدة المستخدمين.</li>
        </ul>
        <h4>2. تحديد المعروض النهائي والاستحقاق الزمني (Vesting)</h4>
        <p>نؤكد بشفافية تامة أن إجمالي المعروض النهائي للعملة لم يُعتمد رقمياً بعد، وسيُعلن رسمياً قبل نشر العقد الذكي. تخضع مخصصات التطوير والتسويق لجدول استحقاق زمني تدريجي (Vesting) لضمان التزام الفريق ومنع أي ضغط بيعي مفاجئ.</p>
        <h4>3. منع التخصيص المزدوج، آلية الحرق، ومعايير الاعتماد</h4>
        <p>يُدار كل مخصص عبر محفظة مستقلة معلنة للعامة لمنع التداخل أو التخصيص المزدوج، مع تطبيق آليات حرق شفافة على الفوائض غير الموزعة ونشر جميع بيانات التوزيع للتحقق العام.</p>
    `,
    body_en: `
        <h4>1. Proposed Allocation Categories</h4>
        <ul>
            <li><strong>Community Mining & Rewards (70%):</strong> Dedicated exclusively to active miners, daily loyalty, and referral rewards.</li>
            <li><strong>Liquidity & Markets (15%):</strong> Reserved to establish deep liquidity across DEX and CEX venues at launch.</li>
            <li><strong>Development, Security & Infrastructure (10%):</strong> Funding continuous engineering, cloud servers, and security audits.</li>
            <li><strong>Marketing & Strategic Partnerships (5%):</strong> Supporting ecosystem alliances and global user growth.</li>
        </ul>
        <h4>2. Final Supply Determination & Vesting</h4>
        <p>We transparently disclose that the final total token supply is not yet numerically finalized and will be published prior to smart contract deployment. Development and marketing pools are subject to gradual vesting schedules.</p>
        <h4>3. Anti-Double-Allocation, Burn Mechanism & Ratification</h4>
        <p>Each allocation pool is segregated into publicly disclosed wallets with transparent burn rules for unallocated surpluses.</p>
    `
};

window.ORX_DOCS_REGISTRY.ton_launch = {
    num: 14,
    title_ar: '14. خطة إطلاق ORXcoin على شبكة TON — TON LAUNCH PLAN',
    title_en: '14. TON LAUNCH PLAN — Mainnet Readiness',
    body_ar: `
        <h4>1. مراحل الإطلاق الثماني المعتمدة</h4>
        <ul>
            <li><strong>المرحلة 1:</strong> تثبيت المواصفات الاقتصادية والتقنية النهائية لعملة $ORX.</li>
            <li><strong>المرحلة 2:</strong> تطوير العقد الذكي وفق معيار TON Jetton القياسي.</li>
            <li><strong>المرحلة 3:</strong> تقييد صلاحيات الإدارة وتطبيق مبادئ الحوكمة والأمان.</li>
            <li><strong>المرحلة 4:</strong> النشر التجريبي الشامل على شبكة التجارب (TON Testnet).</li>
            <li><strong>المرحلة 5:</strong> إجراء التدقيق الأمني المستقل وإغلاق كافة الملاحظات.</li>
            <li><strong>المرحلة 6:</strong> التحقق النهائي من ربط حسابات Telegram وSupabase بمحافظ TON.</li>
            <li><strong>المرحلة 7:</strong> نشر العقد الذكي الرسمي على الشبكة الرئيسية (TON Mainnet).</li>
            <li><strong>المرحلة 8:</strong> فتح بوابة المطالبة والتحويلات الفورية على البلوكشين.</li>
        </ul>
        <h4>2. مواصفات العقد، مزامنة الأرصدة، والتحقق الأمني</h4>
        <p>يُبنى العقد الذكي ليكون قابلاً للتحقق العام (Open-Source & Verified) مع حماية كاملة ضد السكّ غير المصرح به. تتم مزامنة الأرصدة المؤهلة من قاعدة بيانات Supabase إلى محافظ المستخدمين الموثقة بعد اجتياز اختبارات التحقق المزدوج على Testnet.</p>
    `,
    body_en: `
        <h4>1. Eight Official Launch Phases</h4>
        <ul>
            <li><strong>Phase 1:</strong> Finalize economic and technical specifications of $ORX.</li>
            <li><strong>Phase 2:</strong> Develop smart contract compliant with the standard TON Jetton architecture.</li>
            <li><strong>Phase 3:</strong> Restrict administrative privileges and enforce governance security controls.</li>
            <li><strong>Phase 4:</strong> Comprehensive deployment and stress testing on TON Testnet.</li>
            <li><strong>Phase 5:</strong> Complete independent third-party security audit and resolve all findings.</li>
            <li><strong>Phase 6:</strong> Final verification of Telegram, Supabase, and TON wallet bindings.</li>
            <li><strong>Phase 7:</strong> Deploy official smart contract on TON Mainnet.</li>
            <li><strong>Phase 8:</strong> Open on-chain claim and transfer portal.</li>
        </ul>
        <h4>2. Contract Specifications, Balance Sync & Security Verification</h4>
        <p>The smart contract will be open-source and publicly verifiable with strict mint-authority safeguards. Eligible balances synchronize from Supabase to verified user wallets after passing dual Testnet verification.</p>
    `
};
