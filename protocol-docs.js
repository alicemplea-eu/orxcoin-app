const ORX_DOCS = {
  ar: {
    whitepaper: {
      title: 'الورقة البيضاء — ORXcoin ($ORX)',
      sections: [
        { h: '1. الرؤية ومستقبل المشروع', p: 'ORXcoin ($ORX) هو بروتوكول تعدين سحابي مجتمعي مبني على شبكة TON السريعة. يهدف المشروع إلى بناء اقتصاد رقمي عادل ومستدام يمنح المستخدمين الأوائل ملكية حقيقية للعملة من خلال المشاركة الفعلية بعيداً عن احتكار الحيتان أو التوزيع العشوائي.' },
        { h: '2. المعروض الثابت وسقف التعدين (99,000,000 $ORX)', p: 'إجمالي المعروض محدد بصرامة عند 99 مليون عملة فقط دون أي قابلية لسك عملات إضافية مستقبلاً. خُصص 70% من المعروض (69,300,000 $ORX) للتعدين المجتمعي، ويتوقف التعدين تلقائياً على مستوى الشبكة بمجرد استيفاء هذا السقف بالكامل.' },
        { h: '3. التوثيق السيادي وآلية الحرق', p: 'لحماية ندرة العملة ومنع الحسابات الوهمية (Bots)، يشترط البروتوكول ربط محفظة TON حصرية (محفظة واحدة = حساب واحد) وإتمام التوثيق السيادي برسم رمزي قدره 0.05 TON. جميع الأرصدة غير الموثقة تُحرق نهائياً قبل لقطة الإدراج.' },
        { h: '4. شفافية الإدراج وتحديد السعر', p: 'نلتزم بالشفافية المطلقة مع مجتمعنا: موعد الإدراج على المنصات اللامركزية والمركزية والسعر الافتتاحي للعملة لا يخضعان لوعود مسبقة، بل يتحددان وفق معايير موضوعية تشمل: نجاح المفاوضات الرسمية مع منصات التداول، استقرار وتحسن ظروف السوق العالمية، وحجم وتفاعل المجتمع الموثق الفعلي.' }
      ]
    },
    roadmap: {
      title: 'خارطة الطريق — ORXcoin ($ORX)',
      sections: [
        { h: 'المرحلة الأولى: التأسيس والبنية التحتية', p: 'إطلاق بوابة التعدين الملكية على تليجرام، تفعيل محرك التنصيف العشري الديناميكي، وأنظمة الحماية ببصمة الجهاز ومكافحة التلاعب.' },
        { h: 'المرحلة الثانية: توسع الشبكة ونظام السفراء', p: 'تفعيل هيكلية الإحالات ذات المستويين (10% مباشر + 5% غير مباشر)، إطلاق برنامج السفراء الملكي، ولوحة التصنيف العالمية للمعدّنين.' },
        { h: 'المرحلة الثالثة: التدقيق النهائي وحرق الأرصدة الوهمية', p: 'إجراء لقطة شاملة (Snapshot) للحسابات الموثقة سيادياً، وتنفيذ الحرق التلقائي الدائم لكافة الأرصدة غير الموثقة لتقليص المعروض المتداول الفعلي.' },
        { h: 'المرحلة الرابعة: مفاوضات الإدراج والسيولة المفتوحة', p: 'إتمام الشراكات ومفاوضات الإدراج على منصات شبكة TON اللامركزية (DEX) والمنصات المركزية بناءً على جاهزية السيولة وحجم المجتمع وظروف السوق.' }
      ]
    },
    tokenomics: {
      title: 'البروتوكول والاقتصاد العشري ($ORX)',
      sections: [
        { h: 'توزيع المعروض الإجمالي (99,000,000 $ORX)', p: '• 70% (69,300,000 $ORX): مخصص التعدين المجتمعي (يتوقف تلقائياً عند بلوغ السقف).\n• 15% (14,850,000 $ORX): سيولة المنصات اللامركزية والمركزية.\n• 10% (9,900,000 $ORX): تطوير البروتوكول والبنية الأمنية.\n• 5% (4,950,000 $ORX): التسويق العالمي والشراكات الاستراتيجية.' },
        { h: 'جدول التنصيف العشري الديناميكي', p: 'تتكيف سرعة التعدين تلقائياً حسب عدد المعدّنين الفعليين في الشبكة لضمان الندرة:\n• حتى 10,000 معدّن: 0.0100 $ORX/ساعة\n• حتى 100,000 معدّن: 0.0025 $ORX/ساعة\n• حتى 500,000 معدّن: 0.0010 $ORX/ساعة\n• 1,000,000+ معدّن: 0.0005 $ORX/ساعة' }
      ]
    },
    fairplay: {
      title: 'ميثاق اللعب العادل وحماية الشبكة',
      sections: [
        { h: 'قاعدة الحساب الواحد والمحفظة الواحدة', p: 'يُحظر تماماً إنشاء حسابات متعددة أو استخدام أدوات المحاكاة والسكربتات الآلية. يرتبط كل حساب ببصمة جهاز فريدة ومحفظة TON واحدة غير مستخدمة في أي حساب آخر.' },
        { h: 'التدقيق وحرق الأرصدة المخالفة', p: 'تخضع كافة الأرصدة لمراجعة آلية قبل مرحلة الإدراج؛ أي حساب يثبت تلاعبه أو عدم إتمامه للتوثيق السيادي (0.05 TON) يُستبعد ويُحرق رصيده بالكامل لصالح استقرار قيمة العملة للمعدّنين الحقيقيين.' }
      ]
    }
  },
  en: {
    whitepaper: {
      title: 'Whitepaper — ORXcoin ($ORX)',
      sections: [
        { h: '1. Vision & Future Trajectory', p: 'ORXcoin ($ORX) is a community-driven cloud mining protocol built on the TON blockchain. Our mission is to establish a transparent, sustainable digital economy that rewards genuine early adopters through active participation rather than insider allocations.' },
        { h: '2. Fixed Supply & Mining Cap (99,000,000 $ORX)', p: 'Total supply is strictly capped at 99M $ORX with zero future minting capability. Exactly 70% (69,300,000 $ORX) is allocated to the Community Mining Pool. Network-wide mining automatically halts once this exact supply cap is reached.' },
        { h: '3. Sovereign Verification & Supply Burn', p: 'To eliminate Sybil bots and protect token scarcity, each account requires an exclusive TON wallet (One Wallet = One Account) and a one-time 0.05 TON Sovereign Verification. All unverified balances are permanently burned prior to listing.' },
        { h: '4. Listing & Valuation Transparency', p: 'We operate with complete transparency: exchange listing timelines and initial market valuation are never based on artificial promises. Instead, listing execution and token price are governed by successful exchange negotiations, favorable broader market conditions, and the verified size and strength of our active community.' }
      ]
    },
    roadmap: {
      title: 'Roadmap — ORXcoin ($ORX)',
      sections: [
        { h: 'Phase 1: Genesis & Core Infrastructure', p: 'Launch of the Royal Mining Portal on Telegram, deployment of the dynamic decimal halving engine, and device fingerprint anti-farm security.' },
        { h: 'Phase 2: Network Growth & Ambassador Tiering', p: 'Activation of the two-tier referral structure (10% Direct + 5% Indirect), Royal Ambassador Program, and global live leaderboard.' },
        { h: 'Phase 3: Final Audit & Unverified Balance Burn', p: 'Comprehensive on-chain snapshot of sovereign-verified holders and automated permanent burn of all unverified balances to strengthen scarcity.' },
        { h: 'Phase 4: Exchange Negotiations & Open Liquidity', p: 'Execution of TON DEX and CEX listing negotiations and open liquidity provisioning aligned with market readiness and verified community scale.' }
      ]
    },
    tokenomics: {
      title: 'Protocol & Decimal Tokenomics ($ORX)',
      sections: [
        { h: 'Total Supply Allocation (99,000,000 $ORX)', p: '• 70% (69,300,000 $ORX): Community Mining Pool (auto-halts at cap).\n• 15% (14,850,000 $ORX): DEX Liquidity & Exchange Listings.\n• 10% (9,900,000 $ORX): Protocol Development & Security.\n• 5% (4,950,000 $ORX): Global Marketing & Strategic Partnerships.' },
        { h: 'Dynamic Decimal Halving Schedule', p: 'Mining rates adjust automatically based on verified active miners to preserve long-term scarcity:\n• Up to 10,000 miners: 0.0100 $ORX/h\n• Up to 100,000 miners: 0.0025 $ORX/h\n• Up to 500,000 miners: 0.0010 $ORX/h\n• 1,000,000+ miners: 0.0005 $ORX/h' }
      ]
    },
    fairplay: {
      title: 'Fair Play Charter & Network Integrity',
      sections: [
        { h: 'One Account, One Wallet Policy', p: 'Multi-accounting, emulators, and automated farming scripts are strictly prohibited. Each miner is bound to a unique device fingerprint and an exclusive TON wallet address.' },
        { h: 'Pre-Listing Audit & Burn Enforcement', p: 'All balances undergo automated verification prior to listing. Unverified or fraudulent balances are permanently burned to protect real community members.' }
      ]
    }
  }
};
Object.assign(ORX_DOCS, {
  ru: {
    whitepaper: {
      title: 'Whitepaper — ORXcoin ($ORX)',
      sections: [
        { h: '1. Видение и будущее проекта', p: 'ORXcoin ($ORX) — протокол облачного майнинга в сети TON. Эмиссия строго ограничена 99 000 000 $ORX. 70% (69 300 000 $ORX) выделено сообществу и автоматически завершается при достижении лимита.' },
        { h: '2. Верификация и прозрачность листинга', p: 'Для защиты от ботов требуется верификация кошелька (0.05 TON). Неверифицированные балансы сжигаются перед листингом. Сроки листинга и цена определяются успехом переговоров с биржами, состоянием рынка и размером сообщества.' }
      ]
    },
    roadmap: {
      title: 'Дорожная карта — ORXcoin ($ORX)',
      sections: [
        { h: 'Этапы 1–2: Инфраструктура и рост сети', p: 'Запуск портала майнинга, динамический халвинг, двухуровневая реферальная система (10% + 5%) и программа амбассадоров.' },
        { h: 'Этапы 3–4: Аудит, сжигание и листинг', p: 'Снимок верифицированных держателей, сжигание неверифицированных балансов и переговоры о листинге на DEX/CEX TON.' }
      ]
    },
    tokenomics: {
      title: 'Протокол и токеномика ($ORX)',
      sections: [
        { h: 'Распределение 99 000 000 $ORX', p: '• 70% (69.3M): Майнинг сообщества\n• 15% (14.85M): Ликвидность и биржи\n• 10% (9.9M): Разработка и защита\n• 5% (4.95M): Маркетинг и партнёрства' },
        { h: 'Динамический халвинг', p: '• До 10K: 0.0100/ч | До 100K: 0.0025/ч | До 500K: 0.0010/ч | 1M+: 0.0005/ч' }
      ]
    },
    fairplay: {
      title: 'Хартия честной игры',
      sections: [
        { h: 'Один кошелёк = Один аккаунт', p: 'Мультиаккаунты и боты запрещены. Все неверифицированные балансы сжигаются перед листингом.' }
      ]
    }
  },
  fa: {
    whitepaper: {
      title: 'وایت‌پیپر — ORXcoin ($ORX)',
      sections: [
        { h: '۱. چشم‌انداز و آینده پروژه', p: 'ORXcoin ($ORX) یک پروتکل استخراج ابری مبتنی بر شبکه TON است. عرضه کل به ۹۹,۰۰۰,۰۰۰ $ORX محدود شده و ۷۰٪ آن (۶۹,۳۰۰,۰۰۰ $ORX) به استخراج جامعه اختصاص دارد که با تکمیل سقف به طور خودکار متوقف می‌شود.' },
        { h: '۲. تایید حاکمیتی و شفافیت لیست شدن', p: 'برای جلوگیری از ربات‌ها، تایید کیف پول اختصاصی با 0.05 TON الزامی است و موجودی‌های تایید نشده پیش از لیست شدن سوزانده می‌شوند. زمان لیست شدن و قیمت بر اساس موفقیت مذاکرات با صرافی‌ها، شرایط بازار و حجم جامعه تعیین می‌شود.' }
      ]
    },
    roadmap: {
      title: 'نقشه راه — ORXcoin ($ORX)',
      sections: [
        { h: 'مراحل ۱ و ۲: زیرساخت و گسترش شبکه', p: 'راه‌اندازی پورتال استخراج، موتور نصف‌سازی پویا، سیستم زیرمجموعه دو سطحی (۱۰٪ + ۵٪) و برنامه سفیران.' },
        { h: 'مراحل ۳ و ۴: حسابرسی، توکن‌سوزی و لیست شدن', p: 'ثبت اسنپ‌شات حساب‌های تایید شده، سوزاندن موجودی‌های تایید نشده و مذاکرات لیست شدن در صرافی‌های TON.' }
      ]
    },
    tokenomics: {
      title: 'پروتکل و توکنومیک ($ORX)',
      sections: [
        { h: 'توزیع عرضه کل (99,000,000 $ORX)', p: '• 70% (69.3M): استخراج جامعه\n• 15% (14.85M): نقدینگی و صرافی‌ها\n• 10% (9.9M): توسعه و امنیت\n• 5% (4.95M): بازاریابی جهانی' },
        { h: 'جدول نصف‌سازی پویا', p: '• تا 10K: 0.0100/h | تا 100K: 0.0025/h | تا 500K: 0.0010/h | 1M+: 0.0005/h' }
      ]
    },
    fairplay: {
      title: 'منشور بازی جوانمردانه',
      sections: [
        { h: 'یک کیف پول = یک حساب', p: 'ایجاد حساب‌های متعدد و استفاده از ربات ممنوع است و موجودی‌های تایید نشده سوزانده می‌شوند.' }
      ]
    }
  }
});

window.openProtocolDoc = function (docKey) {
  const lang = window.ORX_LANG || 'en';
  const pack = ORX_DOCS[lang] || ORX_DOCS.en;
  const doc = pack[docKey] || ORX_DOCS.en[docKey];
  if (!doc) return;

  const modal = document.getElementById('orxDocModal');
  const titleEl = document.getElementById('orxDocTitle');
  const bodyEl = document.getElementById('orxDocBody');
  if (!modal || !titleEl || !bodyEl) return;

  titleEl.textContent = doc.title;
  bodyEl.innerHTML = doc.sections.map(s => `
    <div class="doc-block">
      <h4>${s.h}</h4>
      <p>${s.p.replace(/\n/g, '<br>')}</p>
    </div>
  `).join('');
  modal.classList.add('open');
};

window.closeProtocolDoc = function () {
  const modal = document.getElementById('orxDocModal');
  if (modal) modal.classList.remove('open');
};
