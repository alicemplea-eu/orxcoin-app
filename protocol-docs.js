const ORX_DOCS = {
  ar: {
    whitepaper: {
      title: 'الورقة البيضاء — ORXcoin ($ORX)',
      sections: [
        { h: '1. الرؤية ومستقبل المشروع', p: 'ORXcoin ($ORX) هو بروتوكول تعدين سحابي مجتمعي مبني على شبكة TON السريعة. يهدف المشروع إلى بناء اقتصاد رقمي عادل ومستدام يمنح المستخدمين الأوائل ملكية حقيقية للعملة من خلال المشاركة الفعلية بعيداً عن احتكار الحيتان.' },
        { h: '2. المعروض الثابت وسقف التعدين (99,000,000 $ORX)', p: 'إجمالي المعروض محدد بصرامة عند 99 مليون عملة فقط دون أي قابلية لسك عملات إضافية مستقبلاً. خُصص 70% من المعروض (69,300,000 $ORX) للتعدين المجتمعي، ويتوقف التعدين تلقائياً على مستوى الشبكة بمجرد استيفاء هذا السقف بالكامل.' },
        { h: '3. التوثيق السيادي وشروط الإحالة والحرق', p: 'يشترط البروتوكول ربط محفظة TON حصرية (محفظة واحدة = حساب واحد) وإتمام التوثيق السيادي (0.05 TON). إذا لم يوثق المحيل حسابه، تُحتسب إحالاته ولكن تبقى أرباحها معلقة ولا تتفعل حتى يوثق حسابه. لا يُسمح بسحب أو استغلال العملة بأي شكل ما دام الحساب غير موثق، وعند اقتراب الإدراج يتعرض كل حساب غير موثق لخطر فقدان عملاته وحرقها نهائياً.' },
        { h: '4. شفافية الإدراج وتحديد السعر', p: 'يتحدد موعد الإدراج والسعر الافتتاحي وفق معايير موضوعية تشمل نجاح المفاوضات الرسمية مع منصات التداول، استقرار وتحسن ظروف السوق، وحجم المجتمع الموثق. وفي حال توفرت السيولة المطلوبة خلال الربع الأول من المشروع، قد تتغير الخطط ويقترب موعد الإدراج.' }
      ]
    },
    roadmap: {
      title: 'خارطة الطريق — ORXcoin ($ORX)',
      sections: [
        { h: 'المرحلة الأولى: التأسيس والبنية التحتية', p: 'إطلاق بوابة التعدين الملكية على تليجرام، تفعيل محرك التنصيف العشري الديناميكي، وأنظمة الحماية ببصمة الجهاز ومكافحة التلاعب.' },
        { h: 'المرحلة الثانية: توسع الشبكة ونظام السفراء', p: 'تفعيل هيكلية الإحالات ذات المستويين (10% مباشر + 5% غير مباشر) مع ربط تفعيل الأرباح بالتوثيق السيادي للمحيل والمُحال.' },
        { h: 'المرحلة الثالثة: التدقيق النهائي وحرق الأرصدة غير الموثقة', p: 'إجراء لقطة شاملة (Snapshot) للحسابات الموثقة سيادياً، وحرق كافة الأرصدة غير الموثقة نهائياً قبل الإدراج لتقليص المعروض المتداول الفعلي.' },
        { h: 'المرحلة الرابعة: الإدراج والسيولة المفتوحة', p: 'إتمام مفاوضات الإدراج على منصات شبكة TON اللامركزية (DEX) والمركزية؛ مع إمكانية تسريع الخطة وتقريب موعد الإدراج في حال توفر السيولة في الربع الأول.' }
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
        { h: 'قاعدة الحساب الواحد والمحفظة الواحدة', p: 'يُحظر تماماً إنشاء حسابات متعددة أو استخدام السكربتات الآلية. لا يمكن سحب أو استغلال العملة بأي شكل ما دام الحساب غير موثق سيادياً.' },
        { h: 'تعليق أرباح الإحالة والحرق قبل الإدراج', p: 'تبقى أرباح الإحالات معلقة ما دام المحيل غير موثق، وعند اقتراب الإدراج يتعرض كل من لم يوثق حسابه لخطر فقدان عملاته وحرقها نهائياً لصالح استقرار قيمة العملة للموثقين.' }
      ]
    }
  },
  en: {
    whitepaper: {
      title: 'Whitepaper — ORXcoin ($ORX)',
      sections: [
        { h: '1. Vision & Future Trajectory', p: 'ORXcoin ($ORX) is a community cloud mining protocol built on the TON blockchain, designed to reward genuine early adopters through transparent participation.' },
        { h: '2. Fixed Supply & Mining Cap (99,000,000 $ORX)', p: 'Total supply is strictly capped at 99M $ORX with zero future minting. Exactly 70% (69,300,000 $ORX) is allocated to Community Mining and automatically halts once this cap is reached.' },
        { h: '3. Sovereign Verification, Referrals & Burn Policy', p: 'One Wallet = One Account with a 0.05 TON Sovereign Verification. If a referrer is unverified, their referrals are counted but rewards remain locked until the referrer completes verification. Unverified users cannot withdraw or utilize tokens in any form, and face permanent token loss and burn as listing approaches.' },
        { h: '4. Listing Transparency & Accelerated Timeline', p: 'Listing timelines and initial pricing are governed by exchange negotiations, market recovery, and verified community size. If required liquidity is secured during Q1 of the project, plans may adapt to bring the listing date forward.' }
      ]
    },
    roadmap: {
      title: 'Roadmap — ORXcoin ($ORX)',
      sections: [
        { h: 'Phase 1: Genesis & Core Infrastructure', p: 'Launch of the Royal Mining Portal on Telegram, dynamic decimal halving engine, and device fingerprint anti-farm protection.' },
        { h: 'Phase 2: Network Expansion & Ambassador Tiering', p: 'Activation of two-tier referrals (10% Direct + 5% Indirect) with reward activation conditioned on Sovereign Verification.' },
        { h: 'Phase 3: Pre-Listing Audit & Unverified Token Burn', p: 'On-chain snapshot of verified accounts and permanent burn of unverified balances as listing approaches.' },
        { h: 'Phase 4: Exchange Listing & Open Liquidity', p: 'TON DEX and CEX listing negotiations; subject to acceleration and earlier listing if liquidity is secured in Q1.' }
      ]
    },
    tokenomics: {
      title: 'Protocol & Decimal Tokenomics ($ORX)',
      sections: [
        { h: 'Total Supply Allocation (99,000,000 $ORX)', p: '• 70% (69,300,000 $ORX): Community Mining Pool (auto-halts at cap).\n• 15% (14,850,000 $ORX): DEX Liquidity & Exchange Listings.\n• 10% (9,900,000 $ORX): Protocol Development & Security.\n• 5% (4,950,000 $ORX): Global Marketing & Strategic Partnerships.' },
        { h: 'Dynamic Decimal Halving Schedule', p: '• Up to 10,000 miners: 0.0100 $ORX/h\n• Up to 100,000 miners: 0.0025 $ORX/h\n• Up to 500,000 miners: 0.0010 $ORX/h\n• 1,000,000+ miners: 0.0005 $ORX/h' }
      ]
    },
    fairplay: {
      title: 'Fair Play Charter & Network Integrity',
      sections: [
        { h: 'Strict Verification & Anti-Exploit Rule', p: 'Tokens cannot be withdrawn or utilized in any way while an account remains unverified. Referrer rewards remain suspended until the referrer verifies their account.' },
        { h: 'Pre-Listing Burn Risk', p: 'As listing approaches, any account that fails to complete Sovereign Verification (0.05 TON) risks permanent loss and burning of all accumulated tokens.' }
      ]
    }
  }
};
Object.assign(ORX_DOCS, {
  ru: {
    whitepaper: {
      title: 'Белая книга — ORXcoin ($ORX)',
      sections: [
        { h: '1. Видение и эмиссия (99 000 000 $ORX)', p: 'ORXcoin ($ORX) — протокол облачного майнинга в сети TON. 70% (69 300 000 $ORX) выделено сообществу и завершается при достижении лимита.' },
        { h: '2. Верификация, рефералы и листинг', p: 'Без верификации (0.05 TON) награды реферера остаются замороженными, вывод и использование монет запрещены, а перед листингом неверифицированные балансы сжигаются. При обеспечении ликвидности в 1-м квартале листинг может быть ускорен.' }
      ]
    },
    roadmap: {
      title: 'Дорожная карта — ORXcoin ($ORX)',
      sections: [
        { h: 'Этапы 1–2: Инфраструктура и рефералы', p: 'Запуск портала, динамический халвинг и двухуровневая система (10% + 5%) с активацией после верификации.' },
        { h: 'Этапы 3–4: Сжигание и ускоренный листинг', p: 'Сжигание неверифицированных балансов перед листингом и выход на DEX/CEX TON (возможен в Q1 при наличии ликвидности).' }
      ]
    },
    tokenomics: {
      title: 'Протокол и токеномика ($ORX)',
      sections: [
        { h: 'Распределение 99 000 000 $ORX', p: '• 70% (69.3M): Майнинг | • 15% (14.85M): Ликвидность | • 10% (9.9M): Разработка | • 5% (4.95M): Маркетинг' },
        { h: 'Динамический халвинг', p: '• До 10K: 0.0100/ч | До 100K: 0.0025/ч | До 500K: 0.0010/ч | 1M+: 0.0005/ч' }
      ]
    },
    fairplay: {
      title: 'Хартия честной игры',
      sections: [
        { h: 'Обязательная верификация 0.05 TON', p: 'Вывод и использование токенов невозможны без верификации. Неверифицированные аккаунты рискуют потерять монеты при сжигании перед листингом.' }
      ]
    }
  },
  fa: {
    whitepaper: {
      title: 'وایت‌پیپر — ORXcoin ($ORX)',
      sections: [
        { h: '۱. چشم‌انداز و عرضه ثابت (99,000,000 $ORX)', p: 'ORXcoin ($ORX) یک پروتکل استخراج ابری در شبکه TON است. ۷۰٪ عرضه (۶۹,۳۰۰,۰۰۰ $ORX) به استخراج جامعه اختصاص دارد و با تکمیل سقف متوقف می‌شود.' },
        { h: '۲. قوانین تایید هویت، زیرمجموعه و لیست شدن', p: 'اگر دعوت‌کننده حساب خود را با 0.05 TON تایید نکند، زیرمجموعه‌ها ثبت می‌شوند اما سود آن‌ها معلق می‌ماند تا حسابش تایید شود. بدون تایید هویت هیچ‌گونه برداشت یا استفاده از توکن مجاز نیست و در آستانه لیست شدن، حساب‌های تایید نشده در معرض سوختن کامل موجودی قرار می‌گیرند. در صورت تامین نقدینگی در سه‌ماهه اول، زمان لیست شدن جلوتر خواهد افتاد.' }
      ]
    },
    roadmap: {
      title: 'نقشه راه — ORXcoin ($ORX)',
      sections: [
        { h: 'مراحل ۱ و ۲: زیرساخت و شبکه سفیران', p: 'راه‌اندازی پورتال استخراج، نصف‌سازی پویا و سیستم زیرمجموعه دو سطحی (۱۰٪ + ۵٪) مشروط به تایید حساب.' },
        { h: 'مراحل ۳ و ۴: توکن‌سوزی و لیست شدن', p: 'سوزاندن موجودی‌های تایید نشده پیش از لیست شدن و ورود به صرافی‌های TON (با امکان تسریع در سه‌ماهه اول در صورت تامین نقدینگی).' }
      ]
    },
    tokenomics: {
      title: 'پروتکل و توکنومیک ($ORX)',
      sections: [
        { h: 'توزیع عرضه کل (99,000,000 $ORX)', p: '• 70% (69.3M): استخراج جامعه | • 15% (14.85M): نقدینگی | • 10% (9.9M): توسعه | • 5% (4.95M): بازاریابی' },
        { h: 'جدول نصف‌سازی پویا', p: '• تا 10K: 0.0100/h | تا 100K: 0.0025/h | تا 500K: 0.0010/h | 1M+: 0.0005/h' }
      ]
    },
    fairplay: {
      title: 'منشور بازی جوانمردانه',
      sections: [
        { h: 'الزام تایید حاکمیتی (0.05 TON)', p: 'تا زمانی که حساب تایید نشود، برداشت یا بهره‌برداری از توکن ممکن نیست و سود زیرمجموعه‌ها معلق می‌ماند؛ حساب‌های تایید نشده در آستانه لیست شدن در خطر سوختن دائمی قرار دارند.' }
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
