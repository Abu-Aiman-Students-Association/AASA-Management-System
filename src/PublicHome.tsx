import { useState } from "react";
import "./public-home.css";

type Language = "en" | "ha" | "ar";

const copy = {
  en: {
    nav: ["About", "Our purpose", "Programmes", "Governance", "Membership"],
    eyebrow: "THE LIGHT OF KNOWLEDGE · A LIFELONG CONNECTION",
    title: "A community connected by knowledge. United by purpose.",
    lead: "Abu-Aiman Students’ Association brings the Abu-Aiman community together to strengthen lifelong bonds, encourage learning and serve society with integrity.",
    join: "Explore membership", discover: "Discover AASA",
    trust: "A shared identity. A stronger community. A lasting legacy.",
    aboutTag: "WHO WE ARE", aboutTitle: "More than a network. A community for life.",
    aboutText: "AASA is the association for the Abu-Aiman student and alumni community. It provides a trusted home for connection, service, leadership and shared progress beyond the classroom.",
    purposeTag: "OUR PURPOSE", purposeTitle: "Guided by values. Focused on impact.",
    vision: "Our vision", visionText: "A connected, empowered and service-minded community that carries the light of knowledge into every part of society.",
    mission: "Our mission", missionText: "To unite members, nurture leadership, support education and community wellbeing, and uphold responsible, transparent association service.",
    values: "Our values", valuesText: "Knowledge, sincerity, trust, service, mutual respect, accountability and excellence.",
    programmeTag: "WHAT WE DO", programmeTitle: "Turning shared values into meaningful action.",
    p1: "Alumni connection", p1t: "Build meaningful relationships across generations through networking, mentorship and a strong sense of belonging.",
    p2: "Learning & development", p2t: "Encourage continuous learning, skills development and opportunities that help members contribute with confidence.",
    p3: "Community support", p3t: "Promote charitable service, educational support and care for vulnerable members of our wider community.",
    p4: "Leadership & service", p4t: "Create pathways for responsible leadership, volunteering and constructive participation in association life.",
    governanceTag: "GOOD GOVERNANCE", governanceTitle: "An association built on trust.",
    governanceText: "AASA values clear responsibilities, fair participation, accountable leadership and transparent processes. Our digital services are designed to support responsible administration while protecting members’ information.",
    governanceLink: "Access the association workspace",
    memberTag: "BELONG TO THE COMMUNITY", memberTitle: "Your connection with AASA starts here.",
    memberText: "Become part of a community that values knowledge, friendship and service. Existing members can access their secure member space.",
    register: "Membership registration", memberLogin: "Member portal",
    updatesTag: "NEWS & ACTIVITIES", updatesTitle: "Stories, announcements and opportunities.",
    updatesText: "Official updates and upcoming activities will be published here as they are confirmed by the association.",
    updatesEmpty: "No public announcements are available at the moment.",
    contactTag: "STAY CONNECTED", contactTitle: "Keep the connection alive.",
    contactText: "For verified information, membership support or association enquiries, use the official association channels.",
    admin: "Administrator access", verify: "Verify a membership card",
    footer: "Abu-Aiman Students’ Association", footerNote: "Knowledge · Trust · Service",
    rights: "AASA. All rights reserved.", top: "Back to top"
  },
  ha: {
    nav: ["Game da mu", "Manufarmu", "Ayyuka", "Gudanarwa", "Membobinta"],
    eyebrow: "ILIMIN ILIMI · HAƊIN KAI NA DOGO",
    title: "Al’umma mai haɗin kai ta hanyar ilimi da manufa guda.",
    lead: "Ƙungiyar Tsofaffin Ɗaliban Abu-Aiman tana haɗa al’ummar Abu-Aiman domin ƙarfafa zumunci, bunƙasa ilimi da yi wa al’umma hidima cikin amana.",
    join: "Kasance cikin ƙungiya", discover: "Sanin AASA",
    trust: "Shaida guda. Al’umma mai ƙarfi. Kyakkyawan tarihi.",
    aboutTag: "WANE NE MU?", aboutTitle: "Ba hanyar sadarwa kawai ba ce. Al’umma ce ta har abada.",
    aboutText: "AASA ita ce ƙungiyar ɗalibai da tsofaffin ɗaliban Abu-Aiman. Tana samar da gida mai aminci domin haɗin kai, hidima, jagoranci da ci gaba bayan kammala karatu.",
    purposeTag: "MANUFARMU", purposeTitle: "Ƙa’idoji ne ke jagorantarmu; tasiri ne burinmu.",
    vision: "Hangen nesanmu", visionText: "Al’umma mai haɗin kai, ƙarfafa juna da son hidima wadda ke yaɗa hasken ilimi a dukkan sassan al’umma.",
    mission: "Manufarmu", missionText: "Haɗa membobi, raya jagoranci, tallafa wa ilimi da walwalar al’umma, tare da tabbatar da gaskiya da riƙon amana.",
    values: "Ƙimominmu", valuesText: "Ilimi, ikhlasi, amana, hidima, mutunta juna, ɗaukar alhaki da ƙwarewa.",
    programmeTag: "ABIN DA MUKE YI", programmeTitle: "Mayar da kyawawan ƙa’idoji zuwa ayyuka masu amfani.",
    p1: "Haɗin kan tsofaffin ɗalibai", p1t: "Ƙarfafa zumunci tsakanin tsararraki ta hanyar sadarwa, jagoranci da kasancewa cikin al’umma guda.",
    p2: "Ilimi da bunƙasa kai", p2t: "Ƙarfafa ci gaba da koyo, koyon ƙwarewa da damar da za su taimaka wa membobi su bayar da gudummawa.",
    p3: "Tallafin al’umma", p3t: "Ƙarfafa ayyukan alheri, tallafin ilimi da kula da masu buƙata a cikin al’ummar mu.",
    p4: "Jagoranci da hidima", p4t: "Samar da hanyoyin jagoranci na gari, sa-kai da shiga ayyukan ƙungiya cikin nagarta.",
    governanceTag: "KYAKKYAWAR GUDANARWA", governanceTitle: "Ƙungiya da aka gina bisa amana.",
    governanceText: "AASA tana daraja bayyanannun nauyi, adalci, shugabanci mai ɗaukar alhaki da tsare-tsare masu gaskiya. An tsara ayyukan dijital domin taimaka wa gudanarwa tare da kare bayanan membobi.",
    governanceLink: "Shiga sashen gudanarwar ƙungiya",
    memberTag: "KASANCE CIKIN AL’UMMA", memberTitle: "Haɗin kai da AASA yana farawa daga nan.",
    memberText: "Kasance cikin al’umma mai daraja ilimi, zumunci da hidima. Membobin da suka riga suka yi rajista za su iya shiga shafinsu na sirri.",
    register: "Rajistar zama memba", memberLogin: "Shafin memba",
    updatesTag: "LABARAI DA AYYUKA", updatesTitle: "Labarai, sanarwa da damammaki.",
    updatesText: "Za a wallafa sahihan labarai da ayyukan ƙungiya a nan bayan tabbatar da su.",
    updatesEmpty: "Babu sanarwar jama’a a halin yanzu.",
    contactTag: "MU CI GABA DA HAƊUWA", contactTitle: "Ku ci gaba da zumunci.",
    contactText: "Domin sahihan bayanai, taimakon membobinta ko tambayoyi, a yi amfani da hanyoyin sadarwa na hukuma na ƙungiyar.",
    admin: "Shigar masu gudanarwa", verify: "Tabbatar da katin memba",
    footer: "Ƙungiyar Tsofaffin Ɗaliban Abu-Aiman", footerNote: "Ilimi · Amana · Hidima",
    rights: "AASA. Dukkan haƙƙoƙi a kiyaye suke.", top: "Komawa sama"
  },
  ar: {
    nav: ["من نحن", "رسالتنا", "برامجنا", "الحوكمة", "العضوية"],
    eyebrow: "نور العلم · روابط تدوم مدى الحياة",
    title: "مجتمع يجمعه العلم وتوحده الرسالة.",
    lead: "تجمع جمعية طلاب أبو أيمن مجتمع الطلاب والخريجين لتعزيز الروابط، وتشجيع التعلم، وخدمة المجتمع بأمانة.",
    join: "اكتشف العضوية", discover: "تعرف على الجمعية",
    trust: "هوية مشتركة. مجتمع أقوى. أثر باقٍ.",
    aboutTag: "من نحن", aboutTitle: "أكثر من شبكة تواصل؛ مجتمع يدوم مدى الحياة.",
    aboutText: "جمعية طلاب أبو أيمن هي رابطة مجتمع طلاب وخريجي أبو أيمن، وتوفر مساحة موثوقة للتواصل والخدمة والقيادة والتقدم المشترك بعد الدراسة.",
    purposeTag: "غايتنا", purposeTitle: "قيم راسخة وأثر ملموس.",
    vision: "رؤيتنا", visionText: "مجتمع مترابط ومتمكن ومحب للخدمة يحمل نور العلم إلى مختلف مجالات المجتمع.",
    mission: "رسالتنا", missionText: "توحيد الأعضاء، وتنمية القيادة، ودعم التعليم ورفاه المجتمع، وترسيخ الإدارة المسؤولة والشفافة.",
    values: "قيمنا", valuesText: "العلم والإخلاص والأمانة والخدمة والاحترام المتبادل والمساءلة والتميز.",
    programmeTag: "ماذا نقدم", programmeTitle: "نحول القيم المشتركة إلى أعمال نافعة.",
    p1: "ترابط الخريجين", p1t: "بناء علاقات هادفة بين الأجيال من خلال التواصل والإرشاد وروح الانتماء.",
    p2: "التعلم والتطوير", p2t: "تشجيع التعلم المستمر وتنمية المهارات والفرص التي تعين الأعضاء على الإسهام بثقة.",
    p3: "خدمة المجتمع", p3t: "تعزيز العمل الخيري والدعم التعليمي ورعاية المحتاجين في مجتمعنا الأوسع.",
    p4: "القيادة والخدمة", p4t: "إتاحة مسارات للقيادة المسؤولة والتطوع والمشاركة البناءة في أنشطة الجمعية.",
    governanceTag: "الحوكمة الرشيدة", governanceTitle: "جمعية تقوم على الثقة.",
    governanceText: "تقدر الجمعية وضوح المسؤوليات والمشاركة العادلة والقيادة الخاضعة للمساءلة والإجراءات الشفافة. صممت خدماتها الرقمية لدعم الإدارة المسؤولة مع حماية بيانات الأعضاء.",
    governanceLink: "دخول مساحة إدارة الجمعية",
    memberTag: "انتمِ إلى المجتمع", memberTitle: "تبدأ صلتك بالجمعية من هنا.",
    memberText: "كن جزءًا من مجتمع يقدر العلم والصداقة والخدمة. ويمكن للأعضاء الحاليين الدخول إلى مساحتهم الآمنة.",
    register: "التسجيل للعضوية", memberLogin: "بوابة الأعضاء",
    updatesTag: "الأخبار والأنشطة", updatesTitle: "قصص وإعلانات وفرص.",
    updatesText: "ستنشر هنا التحديثات الرسمية والأنشطة القادمة بعد اعتمادها من الجمعية.",
    updatesEmpty: "لا توجد إعلانات عامة في الوقت الحالي.",
    contactTag: "ابقوا على تواصل", contactTitle: "حافظوا على روابط التواصل.",
    contactText: "للحصول على معلومات موثوقة أو دعم العضوية أو الاستفسارات، يرجى استخدام القنوات الرسمية للجمعية.",
    admin: "دخول المسؤولين", verify: "التحقق من بطاقة العضوية",
    footer: "جمعية طلاب أبو أيمن", footerNote: "العلم · الأمانة · الخدمة",
    rights: "AASA. جميع الحقوق محفوظة.", top: "العودة إلى الأعلى"
  }
};

const portalBase = "?portal=";

export default function PublicHome() {
  const [lang, setLang] = useState<Language>("ha");
  const t = copy[lang];
  const rtl = lang === "ar";
  const navIds = ["about", "purpose", "programmes", "governance", "membership"];
  const cards = [
    { icon: "✦", title: t.p1, text: t.p1t },
    { icon: "⌘", title: t.p2, text: t.p2t },
    { icon: "♡", title: t.p3, text: t.p3t },
    { icon: "↗", title: t.p4, text: t.p4t }
  ];

  return <main className="aasa-public" dir={rtl ? "rtl" : "ltr"}>
    <div className="aasa-topline"><span>{t.eyebrow}</span><span className="aasa-topline-right">ABU-AIMAN · EST. IN KNOWLEDGE</span></div>
    <header className="aasa-site-header">
      <a className="aasa-site-brand" href="#top" aria-label="AASA home">
        <img src={import.meta.env.BASE_URL + "aasa-logo.svg"} alt="AASA crest" />
        <span><strong>AASA</strong><small>ABU-AIMAN STUDENTS’ ASSOCIATION</small></span>
      </a>
      <nav className="aasa-main-nav" aria-label="Main navigation">
        {t.nav.map((item, i) => <a key={item} href={"#" + navIds[i]}>{item}</a>)}
      </nav>
      <div className="aasa-header-actions">
        <div className="aasa-language" aria-label="Choose language">
          {(["en", "ha", "ar"] as const).map(v => <button key={v} type="button" onClick={() => setLang(v)} className={lang === v ? "active" : ""}>{v === "ar" ? "عربي" : v.toUpperCase()}</button>)}
        </div>
        <a className="aasa-header-login" href={portalBase + "member"}>{t.memberLogin} <span>↗</span></a>
      </div>
    </header>

    <section className="aasa-hero" id="top">
      <div className="aasa-hero-pattern" aria-hidden="true" />
      <div className="aasa-hero-copy">
        <span className="aasa-overline"><i />{t.eyebrow}</span>
        <h1>{t.title}</h1>
        <p>{t.lead}</p>
        <div className="aasa-hero-actions">
          <a className="aasa-button aasa-button-gold" href="#membership">{t.join}<span>↗</span></a>
          <a className="aasa-button aasa-button-outline" href="#about">{t.discover}<span>↓</span></a>
        </div>
        <div className="aasa-hero-proof"><span>✦</span>{t.trust}</div>
      </div>
      <div className="aasa-hero-emblem">
        <div className="aasa-emblem-ring"><img src={import.meta.env.BASE_URL + "aasa-logo.svg"} alt="AASA official crest" /></div>
        <span className="aasa-emblem-caption">KNOWLEDGE · UNITY · SERVICE</span>
      </div>
      <div className="aasa-hero-index"><b>01</b><span>—</span><span>COMMUNITY</span></div>
    </section>

    <section className="aasa-about section-wrap" id="about">
      <div className="aasa-section-aside"><span>01 / AASA</span><div /></div>
      <div className="aasa-about-main">
        <span className="aasa-section-label">{t.aboutTag}</span>
        <h2>{t.aboutTitle}</h2>
        <p>{t.aboutText}</p>
        <a className="aasa-text-link" href="#purpose">{t.discover} <span>↗</span></a>
      </div>
      <div className="aasa-about-mark"><span>A</span><small>ABU-AIMAN<br/>STUDENTS’ ASSOCIATION</small></div>
    </section>

    <section className="aasa-purpose" id="purpose">
      <div className="section-wrap">
        <span className="aasa-section-label">{t.purposeTag}</span>
        <h2>{t.purposeTitle}</h2>
        <div className="aasa-purpose-grid">
          {[{n:"01",title:t.vision,text:t.visionText},{n:"02",title:t.mission,text:t.missionText},{n:"03",title:t.values,text:t.valuesText}].map(item =>
            <article className="aasa-purpose-card" key={item.n}><span>{item.n}</span><h3>{item.title}</h3><p>{item.text}</p></article>
          )}
        </div>
      </div>
    </section>

    <section className="aasa-programmes section-wrap" id="programmes">
      <div className="aasa-programme-heading"><div><span className="aasa-section-label">{t.programmeTag}</span><h2>{t.programmeTitle}</h2></div><span className="aasa-heading-number">02</span></div>
      <div className="aasa-programme-grid">{cards.map((card, i) =>
        <article className="aasa-programme-card" key={card.title}><span className="aasa-programme-icon">{card.icon}</span><small>0{i + 1}</small><h3>{card.title}</h3><p>{card.text}</p></article>
      )}</div>
    </section>

    <section className="aasa-governance" id="governance">
      <div className="aasa-governance-inner">
        <div className="aasa-governance-seal"><img src={import.meta.env.BASE_URL + "aasa-logo.svg"} alt="" /></div>
        <div><span className="aasa-section-label">{t.governanceTag}</span><h2>{t.governanceTitle}</h2><p>{t.governanceText}</p><a className="aasa-button aasa-button-light" href={portalBase + "association-admin"}>{t.governanceLink}<span>↗</span></a></div>
      </div>
    </section>

    <section className="aasa-membership section-wrap" id="membership">
      <div className="aasa-membership-copy"><span className="aasa-section-label">{t.memberTag}</span><h2>{t.memberTitle}</h2><p>{t.memberText}</p></div>
      <div className="aasa-membership-actions"><a className="aasa-button aasa-button-dark" href="?register">{t.register}<span>↗</span></a><a className="aasa-text-link" href={portalBase + "member"}>{t.memberLogin} <span>↗</span></a></div>
    </section>

    <section className="aasa-updates">
      <div className="section-wrap aasa-updates-inner"><div><span className="aasa-section-label">{t.updatesTag}</span><h2>{t.updatesTitle}</h2><p>{t.updatesText}</p></div><div className="aasa-updates-empty"><span>✧</span><p>{t.updatesEmpty}</p></div></div>
    </section>

    <footer className="aasa-footer">
      <div className="aasa-footer-main">
        <a className="aasa-site-brand aasa-footer-brand" href="#top"><img src={import.meta.env.BASE_URL + "aasa-logo.svg"} alt="AASA crest" /><span><strong>AASA</strong><small>ABU-AIMAN STUDENTS’ ASSOCIATION</small></span></a>
        <div className="aasa-footer-contact"><span className="aasa-section-label">{t.contactTag}</span><h2>{t.contactTitle}</h2><p>{t.contactText}</p></div>
        <div className="aasa-footer-links"><a href="?portal=member">{t.memberLogin}</a><a href="?register">{t.register}</a><a href="?verify=">{t.verify}</a><a href="?portal=super-admin">{t.admin}</a></div>
      </div>
      <div className="aasa-footer-bottom"><span>© {new Date().getFullYear()} {t.rights}</span><span>{t.footerNote}</span><a href="#top">{t.top} ↑</a></div>
    </footer>
  </main>;
}
