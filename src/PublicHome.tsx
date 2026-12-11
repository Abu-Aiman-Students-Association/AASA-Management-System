import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import "./public-home.css";

type Language = "en" | "ha" | "ar";
type Leader = { id: string; name: string; role: string; term: string };
type Stats = { members: number | null; leaders: number | null; committees: number | null };

export const copy = {
  en: {
    nav: ["Home", "About", "Leadership", "Membership", "News", "Impact", "Policies", "Governance", "Contact"],
    eyebrow: "KNOWLEDGE · UNITY · SERVICE",
    title: "Once Abu-Aiman, always connected.",
    lead: "A lifelong community of students and alumni, united by knowledge, strengthened by friendship and committed to serving society.",
    join: "Join AASA", login: "Member Login", explore: "Explore AASA", proof: "One identity. Many journeys. A shared future.",
    aboutK: "OUR STORY", aboutH: "A connection that continues beyond the classroom.",
    aboutP: "Abu-Aiman Students’ Association brings together the Abu-Aiman community to preserve shared identity, build meaningful relationships and create opportunities for learning, leadership and service.",
    history: "Our history", historyP: "A shared educational foundation connects generations of Abu-Aiman students and alumni. AASA exists to keep that connection active and purposeful.",
    vision: "Our vision", visionP: "A connected, empowered and service-minded community carrying the light of knowledge into society.",
    mission: "Our mission", missionP: "To unite members, nurture leadership, support education and community wellbeing, and uphold transparent, responsible service.",
    values: "Our values", valuesP: "Knowledge, sincerity, trust, service, mutual respect, accountability and excellence.",
    leadersK: "THE PEOPLE BEHIND OUR MISSION", leadersH: "Leadership & Executive Council",
    leadersP: "Meet the people entrusted with guiding the association. Public profiles are shown only when official appointments have been recorded and verified.",
    noLeaders: "Official leadership profiles will appear here after appointments are confirmed in the association register.",
    membershipK: "A LIFELONG NETWORK", membershipH: "Your Abu-Aiman connection does not end at graduation.",
    membershipP: "Become part of a trusted network for friendship, mentorship, opportunity and meaningful contribution.",
    benefits: ["A verified association identity", "Connection with fellow alumni", "Participation in programmes and events", "Opportunities to serve and lead"],
    directory: "Explore member access", register: "Become a member",
    newsK: "LATEST NEWS & EVENTS", newsH: "The moments and milestones that bring us together.",
    newsP: "Official announcements, annual gatherings, learning programmes and association activities.",
    noNews: "No public news or events have been published yet. Check back for verified updates from AASA.",
    impactK: "PROJECTS & COMMUNITY IMPACT", impactH: "Turning shared values into practical service.",
    impactP: "AASA’s community impact is built through education support, care for vulnerable people and initiatives that strengthen our wider community.",
    project1: "Education support", project1P: "Encouraging learning and opening pathways through educational assistance.",
    project2: "Orphan care", project2P: "Supporting the wellbeing and development of orphaned children through responsible initiatives.",
    project3: "Scholarships", project3P: "Promoting access to learning and skills development through scholarship opportunities.",
    project4: "Community service", project4P: "Mobilising members to contribute time, knowledge and resources to community needs.",
    policyK: "OUR PUBLIC POLICIES", policyH: "Our commitments, priorities and standards of care.", policyRead: "Read our policies", policyP: "AASA’s policies explain how the association intends to serve students, alumni and the wider community. Support is delivered through approved programmes, available resources and accountable procedures—not as an automatic promise of individual assistance.",
    policy1: "Comprehensive orphan care", policy1P: "Long-term, needs-based support for orphaned children, including sponsorship of religious and formal education, healthcare and essential daily needs, with attention to their safety, dignity and development.",
    policy2: "Education for all", policy2P: "Promoting access to Qur’anic and Islamic learning, formal schooling, learning materials, mentoring and practical skills that help learners continue their education.",
    policy3: "Healthcare and wellbeing", policy3P: "Supporting access to appropriate healthcare, health awareness, referrals and urgent assistance for eligible beneficiaries, guided by assessed needs and available resources.",
    policy4: "Scholarships and learning support", policy4P: "Developing fair, transparent scholarship and educational assistance opportunities, with clear eligibility criteria and selection based on documented need and merit where appropriate.",
    policy5: "Humanitarian and community welfare", policy5P: "Providing responsible assistance to vulnerable people and families, including basic necessities and emergency relief, while encouraging members to contribute time, knowledge and service.",
    policy6: "Stewardship of charitable funds", policy6P: "Managing Zakat, Sadaqah, orphan support, healthcare, education, emergency assistance and Waqf as separately identified funds, with proper records, oversight and Shariah-based eligibility controls for Zakat.",
    policyNote: "PUBLIC COMMITMENT · RESPONSIBLE DELIVERY", policyNoteP: "Programmes are subject to formal approval, funding, beneficiary assessment and safeguarding procedures. AASA will protect beneficiaries’ privacy and publish appropriate reports on activities and the use of funds.",
    governanceK: "TRUST · ACCOUNTABILITY · TRANSPARENCY", governanceH: "Good governance protects the association’s future.",
    governanceP: "AASA is guided by defined responsibilities, fair participation, accountable leadership and constitutional processes. Members can access official governance, election and association information through the secure workspace.",
    governanceBtn: "Association governance", elections: "Election information",
    contactK: "STAY CONNECTED", contactH: "Keep the AASA connection alive.",
    contactP: "Join the network, access your member space or contact the association through its verified official channels.",
    footerNote: "Knowledge · Unity · Service", privacy: "Privacy & terms", back: "Back to top",
    statsMembers: "Active members", statsLeaders: "Leadership roles", statsCommittees: "Committees",
    menu: "Open navigation", close: "Close navigation"
  },
  ha: {
    nav: ["Farko", "Game da mu", "Shugabanci", "Membobi", "Labarai", "Tasiri", "Manufofi", "Gudanarwa", "Tuntuɓa"],
    eyebrow: "ILIMI · HAƊIN KAI · HIDIMA",
    title: "Da zarar ka zama ɗan Abu-Aiman, haɗin kai zai dawwama.",
    lead: "Al’umma ce ta ɗalibai da tsofaffin ɗalibai da ilimi ya haɗa, zumunci ya ƙarfafa, kuma hidimar al’umma ta zama manufarta.",
    join: "Kasance memba", login: "Shafin memba", explore: "Binciki AASA", proof: "Shaida guda. Tafiya iri-iri. Makoma guda.",
    aboutK: "TARIHINMU", aboutH: "Haɗin kai da ke wuce zaman aji.",
    aboutP: "Ƙungiyar Dalibai ta Abu-Aiman tana haɗa al’ummar Abu-Aiman domin kiyaye asalin haɗin kanmu, ƙarfafa zumunci da samar da damammakin ilimi, jagoranci da hidima.",
    history: "Tarihinmu", historyP: "Ilimin da aka samu a Abu-Aiman shi ne tushen da ya haɗa tsararraki na ɗalibai da tsofaffin ɗalibai. AASA tana raya wannan zumunci domin ya ci gaba da amfani.",
    vision: "Hangen nesanmu", visionP: "Al’umma mai haɗin kai, ƙarfafa juna da son hidima wadda ke yaɗa hasken ilimi a cikin al’umma.",
    mission: "Manufarmu", missionP: "Haɗa membobi, raya jagoranci, tallafa wa ilimi da walwalar al’umma, tare da tabbatar da gaskiya da riƙon amana.",
    values: "Ƙimominmu", valuesP: "Ilimi, ikhlasi, amana, hidima, mutunta juna, ɗaukar alhaki da ƙwarewa.",
    leadersK: "SHUGABANNIN DA KE AIWATAR DA MANUFA", leadersH: "Shugabanci da Majalisar Zartarwa",
    leadersP: "Ku san waɗanda aka damƙa wa jagorancin ƙungiya. Za a nuna bayanan shugabanni ne kawai idan an rubuta naɗinsu a hukumance kuma an tabbatar da shi.",
    noLeaders: "Za a nuna bayanan shugabanni a nan bayan an tabbatar da naɗinsu a rajistar ƙungiya.",
    membershipK: "ƘUNGIYAR DA BA TA ƘAREWA", membershipH: "Haɗin ka da Abu-Aiman ba ya ƙarewa bayan kammala karatu.",
    membershipP: "Kasance cikin amintacciyar al’umma domin zumunci, jagoranci, damammaki da bayar da gudummawa mai amfani.",
    benefits: ["Shaidar memba ta hukuma", "Haɗuwa da sauran tsofaffin ɗalibai", "Shiga shirye-shirye da taruka", "Damarmakin hidima da jagoranci"],
    directory: "Shiga sashen membobi", register: "Yi rajistar zama memba",
    newsK: "SABABBIN LABARAI DA TARUKA", newsH: "Abubuwan da ke haɗa mu da kuma tarihin nasarorinmu.",
    newsP: "Sanarwa ta hukuma, taron shekara-shekara, shirye-shiryen ilimi da ayyukan ƙungiya.",
    noNews: "Har yanzu ba a wallafa labarai ko tarukan jama’a ba. A dawo domin samun sahihan sanarwa daga AASA.",
    impactK: "AYYUKA DA TASIRIN AL’UMMA", impactH: "Mayar da ƙimominmu zuwa hidima ta zahiri.",
    impactP: "Tasirin AASA yana bayyana ta tallafin ilimi, kula da masu buƙata da shirye-shiryen ƙarfafa al’umma.",
    project1: "Tallafin ilimi", project1P: "Ƙarfafa koyo da buɗe hanyoyin samun ilimi ta hanyar tallafi.",
    project2: "Kula da marayu", project2P: "Tallafa wa walwala da ci gaban marayu ta hanyoyin da suka dace.",
    project3: "Tallafin karatu", project3P: "Ƙarfafa samun damar karatu da koyon ƙwarewa ta shirye-shiryen tallafi.",
    project4: "Hidimar al’umma", project4P: "Hada membobi domin bayar da lokaci, ilimi da kayan tallafi ga al’umma.",
    policyK: "MANUFOFINMU NA JAMA’A", policyH: "Alƙawuranmu, abubuwan da muka sa gaba da ƙa’idojin kulawa.", policyRead: "Karanta manufofinmu", policyP: "Manufofin AASA suna bayyana yadda ƙungiyar ke da niyyar hidima ga ɗalibai, tsofaffin ɗalibai da al’umma. Ana aiwatar da tallafi ne ta shirye-shiryen da aka amince da su, bisa wadatar kuɗi da tsare-tsaren riƙon amana; ba wai alƙawarin ba kowane mutum tallafi kai tsaye ba.",
    policy1: "Cikakkiyar kulawa da marayu", policy1P: "Tallafi na dogon lokaci bisa buƙata, wanda ya haɗa da ɗaukar nauyin karatun addini da na boko, kula da lafiya da muhimman buƙatun yau da kullum, tare da kare mutunci, tsaro da ci gaban marayu.",
    policy2: "Ilimi ga kowa", policy2P: "Ƙarfafa damar samun karatun Alƙur’ani da ilimin Musulunci, karatun boko, littattafan karatu, jagoranci da koyon sana’o’i domin taimaka wa ɗalibai su ci gaba da karatu.",
    policy3: "Lafiya da walwala", policy3P: "Taimaka wa waɗanda suka cancanta samun kulawar lafiya, wayar da kai, tura su wuraren jinya da tallafin gaggawa bisa tantance buƙata da wadatar albarkatu.",
    policy4: "Tallafin karatu da ilimi", policy4P: "Samar da damar tallafin karatu bisa adalci da gaskiya, tare da ƙa’idojin cancanta bayyanannu da zaɓi bisa buƙata da ƙwarewa idan ya dace.",
    policy5: "Agajin jinƙai da walwalar al’umma", policy5P: "Bayar da taimako cikin tsari ga mabukata da iyalai masu rauni, ciki har da kayan masarufi da agajin gaggawa, tare da ƙarfafa membobi su bayar da lokaci, ilimi da hidima.",
    policy6: "Amincewa da kula da kuɗaɗen tallafi", policy6P: "Gudanar da kuɗaɗen Zakka, Sadaka, kula da marayu, lafiya, ilimi, agajin gaggawa da Waqafi a matsayin asusu daban-daban, tare da cikakkun bayanai, sa ido da tabbatar da cancantar masu karɓar Zakka bisa Shari’a.",
    policyNote: "ALƘAWARIN JAMA’A · AIWATARWA CIKIN RIƘON AMANA", policyNoteP: "Aiwatar da shirye-shirye ya danganta da amincewar hukuma, wadatar kuɗi, tantance waɗanda suka cancanta da hanyoyin kare masu cin gajiyar tallafi. AASA za ta kiyaye sirrinsu tare da fitar da rahotannin ayyuka da yadda aka yi amfani da kuɗi yadda ya dace.",
    governanceK: "AMANA · RIƘON ALHAKI · BAYYANANNIYAR GUDANARWA", governanceH: "Kyakkyawar gudanarwa tana kare makomar ƙungiya.",
    governanceP: "AASA tana tafiya bisa fayyace nauyi, adalci, shugabanci mai ɗaukar alhaki da bin kundin tsarin mulki. Membobi za su iya samun bayanan gudanarwa, zaɓe da sauran bayanan ƙungiya ta hanyar sashen shiga mai tsaro.",
    governanceBtn: "Gudanarwar ƙungiya", elections: "Bayanan zaɓe",
    contactK: "MU CI GABA DA HAƊUWA", contactH: "Ku ci gaba da zumuncin AASA.",
    contactP: "Kasance cikin ƙungiya, shiga shafin membobinka ko tuntuɓar ƙungiya ta hanyoyin sadarwa na hukuma da aka tabbatar.",
    footerNote: "Ilimi · Haɗin kai · Hidima", privacy: "Sirri da sharuɗɗa", back: "Komawa sama",
    statsMembers: "Membobi masu aiki", statsLeaders: "Mukaman shugabanci", statsCommittees: "Kwamitoci",
    menu: "Buɗe menu", close: "Rufe menu"
  },
  ar: {
    nav: ["الرئيسية", "من نحن", "القيادة", "الأعضاء", "الأخبار", "الأثر", "السياسات", "الحوكمة", "اتصل بنا"],
    eyebrow: "العلم · الوحدة · الخدمة",
    title: "من خريجي أبو أيمن، ويبقى التواصل دائمًا.",
    lead: "مجتمع من الطلاب والخريجين يجمعهم العلم، وتقويهم الأخوة، وتوحدهم خدمة المجتمع.",
    join: "انضم إلى الجمعية", login: "بوابة الأعضاء", explore: "اكتشف الجمعية", proof: "هوية واحدة. مسارات متعددة. مستقبل مشترك.",
    aboutK: "قصتنا", aboutH: "روابط تستمر بعد انتهاء الدراسة.",
    aboutP: "تجمع جمعية طلاب أبو أيمن مجتمع الطلاب والخريجين للحفاظ على الهوية المشتركة وبناء العلاقات الهادفة وخلق فرص التعلم والقيادة والخدمة.",
    history: "تاريخنا", historyP: "يجمع الأساس التعليمي المشترك أجيالًا من طلاب وخريجي أبو أيمن، وتعمل الجمعية على استمرار هذه الروابط وتحقيق أهدافها.",
    vision: "رؤيتنا", visionP: "مجتمع مترابط ومتمكن ومحب للخدمة يحمل نور العلم إلى المجتمع.",
    mission: "رسالتنا", missionP: "توحيد الأعضاء وتنمية القيادة ودعم التعليم ورفاه المجتمع وترسيخ الخدمة المسؤولة والشفافة.",
    values: "قيمنا", valuesP: "العلم والإخلاص والأمانة والخدمة والاحترام المتبادل والمساءلة والتميز.",
    leadersK: "الأشخاص وراء رسالتنا", leadersH: "القيادة والمجلس التنفيذي",
    leadersP: "تعرفوا على الأشخاص المكلفين بقيادة الجمعية. لا تُعرض الملفات العامة إلا بعد تسجيل التعيينات الرسمية والتحقق منها.",
    noLeaders: "ستظهر الملفات الرسمية للقيادة هنا بعد اعتماد التعيينات في سجل الجمعية.",
    membershipK: "شبكة تدوم مدى الحياة", membershipH: "لا تنتهي صلتك بأبو أيمن عند التخرج.",
    membershipP: "كن جزءًا من شبكة موثوقة للصداقة والإرشاد والفرص والمساهمة النافعة.",
    benefits: ["هوية عضوية موثقة", "التواصل مع الخريجين", "المشاركة في البرامج والفعاليات", "فرص الخدمة والقيادة"],
    directory: "دخول مساحة الأعضاء", register: "التسجيل للعضوية",
    newsK: "آخر الأخبار والفعاليات", newsH: "لحظات وإنجازات تجمعنا.",
    newsP: "الإعلانات الرسمية واللقاءات السنوية والبرامج التعليمية وأنشطة الجمعية.",
    noNews: "لم تُنشر أخبار أو فعاليات عامة بعد. تابعوا التحديثات الرسمية المعتمدة من الجمعية.",
    impactK: "المشاريع والأثر المجتمعي", impactH: "نحول القيم المشتركة إلى خدمة عملية.",
    impactP: "يتحقق أثر الجمعية من خلال دعم التعليم ورعاية المحتاجين والمبادرات التي تعزز مجتمعنا.",
    project1: "دعم التعليم", project1P: "تشجيع التعلم وفتح المسارات من خلال المساعدة التعليمية.",
    project2: "رعاية الأيتام", project2P: "دعم رفاه الأطفال الأيتام وتنميتهم من خلال مبادرات مسؤولة.",
    project3: "المنح الدراسية", project3P: "تعزيز فرص التعلم وتنمية المهارات من خلال برامج المنح.",
    project4: "خدمة المجتمع", project4P: "حشد الأعضاء لتقديم الوقت والمعرفة والموارد لتلبية احتياجات المجتمع.",
    policyK: "سياساتنا العامة", policyH: "التزاماتنا وأولوياتنا ومعايير الرعاية.", policyRead: "اقرأ سياساتنا", policyP: "توضح سياسات الجمعية كيف تعتزم خدمة الطلاب والخريجين والمجتمع. ويكون تقديم الدعم من خلال برامج معتمدة وموارد متاحة وإجراءات خاضعة للمساءلة، وليس وعدًا تلقائيًا بتقديم مساعدة فردية لكل شخص.",
    policy1: "الرعاية الشاملة للأيتام", policy1P: "دعم طويل الأمد قائم على الاحتياج، يشمل رعاية التعليم الديني والنظامي والرعاية الصحية والاحتياجات الأساسية اليومية، مع صون سلامة الأطفال وكرامتهم ونموهم.",
    policy2: "التعليم للجميع", policy2P: "تعزيز فرص تعلم القرآن والعلوم الإسلامية والتعليم النظامي والمواد الدراسية والإرشاد واكتساب المهارات العملية لمساعدة المتعلمين على مواصلة تعليمهم.",
    policy3: "الصحة والرفاه", policy3P: "دعم الوصول إلى الرعاية الصحية المناسبة والتوعية والإحالة والمساعدة العاجلة للمستفيدين المؤهلين، وفق تقييم الاحتياجات والموارد المتاحة.",
    policy4: "المنح والمساندة التعليمية", policy4P: "تطوير فرص عادلة وشفافة للمنح والمساعدة التعليمية، بمعايير أهلية واضحة واختيار يستند إلى الاحتياج الموثق والاستحقاق عند الاقتضاء.",
    policy5: "الإغاثة الإنسانية ورعاية المجتمع", policy5P: "تقديم المساعدة المسؤولة للأفراد والأسر المحتاجة، بما في ذلك الاحتياجات الأساسية والإغاثة الطارئة، وتشجيع الأعضاء على تقديم الوقت والمعرفة والخدمة.",
    policy6: "إدارة أموال الخير", policy6P: "إدارة أموال الزكاة والصدقات ورعاية الأيتام والصحة والتعليم والطوارئ والوقف كصناديق منفصلة محددة، مع السجلات والرقابة وضوابط أهلية الزكاة وفق أحكام الشريعة.",
    policyNote: "التزام عام · تنفيذ مسؤول", policyNoteP: "تخضع البرامج للموافقة الرسمية والتمويل وتقييم المستفيدين وإجراءات الحماية. وستحافظ الجمعية على خصوصية المستفيدين وتنشر تقارير مناسبة عن الأنشطة واستخدام الأموال.",
    governanceK: "الثقة · المساءلة · الشفافية", governanceH: "الحوكمة الرشيدة تحمي مستقبل الجمعية.",
    governanceP: "تسترشد الجمعية بوضوح المسؤوليات والمشاركة العادلة والقيادة المسؤولة والإجراءات الدستورية. ويمكن للأعضاء الوصول إلى معلومات الحوكمة والانتخابات عبر المساحة الآمنة.",
    governanceBtn: "حوكمة الجمعية", elections: "معلومات الانتخابات",
    contactK: "ابقوا على تواصل", contactH: "حافظوا على روابط جمعية أبو أيمن.",
    contactP: "انضم إلى الشبكة أو ادخل إلى مساحة العضوية أو تواصل مع الجمعية عبر قنواتها الرسمية المعتمدة.",
    footerNote: "العلم · الوحدة · الخدمة", privacy: "الخصوصية والشروط", back: "العودة إلى الأعلى",
    statsMembers: "الأعضاء النشطون", statsLeaders: "المناصب القيادية", statsCommittees: "اللجان",
    menu: "فتح القائمة", close: "إغلاق القائمة"
  }
};

const memberUrl = "?portal=member";
const registerUrl = "?register";
const adminUrl = "?portal=association-admin";
const electionUrl = "?portal=association-admin";

export default function PublicHome() {
  const [lang, setLang] = useState<Language>(() => { const requested = new URLSearchParams(window.location.search).get("lang"); const saved = window.localStorage.getItem("aasa-language"); return (requested === "en" || requested === "ha" || requested === "ar" ? requested : saved === "en" || saved === "ha" || saved === "ar" ? saved : "ha") as Language; });
  useEffect(() => { window.localStorage.setItem("aasa-language", lang); }, [lang]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [stats, setStats] = useState<Stats>({ members: null, leaders: null, committees: null });
  const t = copy[lang];
  const rtl = lang === "ar";
  const navIds = ["top", "about", "leadership", "membership", "news", "impact", "policies", "governance", "contact"];

  useEffect(() => {
    let alive = true;
    async function loadPublicFacts() {
      const [members, positions, committees, appointments] = await Promise.all([
        supabase.from("aasa_members").select("id", { count: "exact", head: true }).eq("status", "active"),
        supabase.from("aasa_positions").select("id,title").order("title").limit(100),
        supabase.from("aasa_committees").select("id", { count: "exact", head: true }),
        supabase.from("aasa_leadership_appointments").select("id,position_id,member_id,start_date,end_date,status").eq("status", "active").is("end_date", null).order("start_date", { ascending: false }).limit(100)
      ]);
      if (!alive) return;
      setStats({
        members: members.error ? null : members.count,
        leaders: appointments.error ? null : appointments.data?.length ?? 0,
        committees: committees.error ? null : committees.count
      });
      if (appointments.error || positions.error || !appointments.data?.length) return;
      const ids = [...new Set(appointments.data.map(x => x.member_id))];
      const memberRows = await supabase.from("aasa_members").select("id,full_name,status").in("id", ids).eq("status", "active");
      if (!alive || memberRows.error) return;
      const positionName = (id: string) => positions.data?.find(x => x.id === id)?.title ?? "Association leader";
      setLeaders(appointments.data.flatMap(row => {
        const member = memberRows.data?.find(x => x.id === row.member_id);
        return member ? [{ id: row.id, name: member.full_name, role: positionName(row.position_id), term: row.start_date }] : [];
      }).slice(0, 4));
    }
    void loadPublicFacts().catch(() => undefined);
    return () => { alive = false; };
  }, []);

  return <main className="aasa-v2" dir={rtl ? "rtl" : "ltr"}>
    <div className="aasa-v2-ribbon"><span>{t.eyebrow}</span><span className="aasa-ribbon-note">ABU-AIMAN · AASA</span></div>
    <header className="aasa-v2-header">
      <a className="aasa-v2-brand" href="#top" aria-label="AASA home">
        <img src={import.meta.env.BASE_URL + "aasa-logo.svg"} alt="Official AASA crest" />
        <span><b>AASA</b><small>ABU-AIMAN STUDENTS’ ASSOCIATION</small></span>
      </a>
      <nav className={menuOpen ? "aasa-v2-nav open" : "aasa-v2-nav"} aria-label="Main navigation">
        {t.nav.map((label, i) => <a key={navIds[i]} href={i === 6 ? `?policies=1&lang=${lang}` : "#" + navIds[i]} onClick={() => setMenuOpen(false)}>{label}</a>)}
      </nav>
      <div className="aasa-v2-actions">
        <div className="aasa-v2-languages" aria-label="Choose language">
          {(["en", "ha", "ar"] as const).map(value => <button key={value} type="button" onClick={() => setLang(value)} className={lang === value ? "active" : ""}>{value === "ar" ? "عربي" : value.toUpperCase()}</button>)}
        </div>
        <a className="aasa-v2-login" href={memberUrl}>{t.login}<span>↗</span></a>
        <button className="aasa-v2-menu" type="button" aria-label={menuOpen ? t.close : t.menu} aria-expanded={menuOpen} onClick={() => setMenuOpen(x => !x)}>{menuOpen ? "×" : "☰"}</button>
      </div>
    </header>

    <section className="aasa-v2-hero" id="top">
      <div className="aasa-v2-hero-glow" />
      <div className="aasa-v2-hero-copy">
        <span className="aasa-v2-kicker"><i />{t.eyebrow}</span>
        <h1>{t.title}</h1>
        <p>{t.lead}</p>
        <div className="aasa-v2-hero-buttons">
          <a className="aasa-v2-btn gold" href={registerUrl}>{t.join}<span>↗</span></a>
          <a className="aasa-v2-btn outline" href={memberUrl}>{t.login}<span>↗</span></a>
          <a className="aasa-v2-explore" href="#about">{t.explore} ↓</a>
        </div>
        <div className="aasa-v2-proof"><span>✦</span>{t.proof}</div>
      </div>
      <div className="aasa-v2-hero-visual">
        <div className="aasa-v2-photo-main"><img src="https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1100&q=85" alt="University graduates gathered in an academic setting" /><span className="aasa-photo-caption">A COMMUNITY FOR LIFE</span></div>
        <div className="aasa-v2-crest"><img src={import.meta.env.BASE_URL + "aasa-logo.svg"} alt="AASA official crest" /></div>
        <div className="aasa-v2-stamp">KNOWLEDGE<br/>UNITY<br/>SERVICE</div>
      </div>
      <div className="aasa-v2-scroll">01 <span /> COMMUNITY</div>
    </section>

    <section className="aasa-v2-stats" aria-label="Association facts">
      <div><strong>{stats.members === null ? "—" : stats.members.toLocaleString()}</strong><span>{t.statsMembers}</span></div>
      <div><strong>{stats.leaders === null ? "—" : stats.leaders.toLocaleString()}</strong><span>{t.statsLeaders}</span></div>
      <div><strong>{stats.committees === null ? "—" : stats.committees.toLocaleString()}</strong><span>{t.statsCommittees}</span></div>
      <p>ABU-AIMAN STUDENTS’ ASSOCIATION <b>·</b> ESTABLISHED ON SHARED KNOWLEDGE</p>
    </section>

    <section className="aasa-v2-about aasa-v2-container" id="about">
      <div className="aasa-v2-section-index"><span>01 / AASA</span><i /></div>
      <div className="aasa-v2-about-copy"><span className="aasa-v2-label">{t.aboutK}</span><h2>{t.aboutH}</h2><p>{t.aboutP}</p></div>
      <div className="aasa-v2-history"><span className="aasa-v2-history-mark">A</span><h3>{t.history}</h3><p>{t.historyP}</p></div>
    </section>

    <section className="aasa-v2-purpose">
      <div className="aasa-v2-container">
        <div className="aasa-v2-section-heading"><span className="aasa-v2-label">OUR FOUNDATION · ASASINMU</span><h2>Guided by values. United by purpose.</h2></div>
        <div className="aasa-v2-purpose-grid">
          {[{ n: "01", title: t.vision, body: t.visionP }, { n: "02", title: t.mission, body: t.missionP }, { n: "03", title: t.values, body: t.valuesP }].map(item => <article key={item.n}><span>{item.n}</span><h3>{item.title}</h3><p>{item.body}</p></article>)}
        </div>
      </div>
    </section>

    <section className="aasa-v2-leadership aasa-v2-container" id="leadership">
      <div className="aasa-v2-section-heading split"><div><span className="aasa-v2-label">{t.leadersK}</span><h2>{t.leadersH}</h2><p>{t.leadersP}</p></div><span className="aasa-v2-large-index">02</span></div>
      {leaders.length ? <div className="aasa-v2-leader-grid">{leaders.map((leader, i) => <article key={leader.id}><div className="aasa-v2-leader-avatar">{leader.name.split(/\s+/).slice(0, 2).map(x => x[0]).join("").toUpperCase()}</div><span>0{i + 1} · AASA LEADERSHIP</span><h3>{leader.name}</h3><p>{leader.role}</p><small>Since {new Date(leader.term).toLocaleDateString(lang === "ha" ? "ha-NG" : lang === "ar" ? "ar" : "en", { month: "short", year: "numeric" })}</small></article>)}</div> : <div className="aasa-v2-empty-leaders"><span>♜</span><p>{t.noLeaders}</p></div>}
    </section>

    <section className="aasa-v2-membership" id="membership">
      <div className="aasa-v2-container aasa-v2-membership-inner">
        <div className="aasa-v2-membership-image"><img src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1100&q=85" alt="A group of friends and graduates connecting together" /><span>ONE COMMUNITY · MANY GENERATIONS</span></div>
        <div className="aasa-v2-membership-copy"><span className="aasa-v2-label">{t.membershipK}</span><h2>{t.membershipH}</h2><p>{t.membershipP}</p><ul>{t.benefits.map(x => <li key={x}><span>✓</span>{x}</li>)}</ul><div className="aasa-v2-membership-actions"><a className="aasa-v2-btn green" href={registerUrl}>{t.register}<span>↗</span></a><a className="aasa-v2-inline-link" href={memberUrl}>{t.directory} ↗</a></div></div>
      </div>
    </section>

    <section className="aasa-v2-news aasa-v2-container" id="news">
      <div className="aasa-v2-section-heading split"><div><span className="aasa-v2-label">{t.newsK}</span><h2>{t.newsH}</h2><p>{t.newsP}</p></div><span className="aasa-v2-large-index">03</span></div>
      <div className="aasa-v2-news-empty"><div className="aasa-v2-news-mark">✦</div><div><b>AASA · OFFICIAL UPDATES</b><p>{t.noNews}</p></div></div>
    </section>

    <section className="aasa-v2-impact" id="impact">
      <div className="aasa-v2-container"><div className="aasa-v2-section-heading"><span className="aasa-v2-label">{t.impactK}</span><h2>{t.impactH}</h2><p>{t.impactP}</p></div>
        <div className="aasa-v2-impact-grid">
          {[{ n: "01", title: t.project1, body: t.project1P, icon: "✧" }, { n: "02", title: t.project2, body: t.project2P, icon: "♡" }, { n: "03", title: t.project3, body: t.project3P, icon: "✦" }, { n: "04", title: t.project4, body: t.project4P, icon: "↗" }].map(item => <article key={item.n}><span className="impact-icon">{item.icon}</span><small>{item.n} / AASA IMPACT</small><h3>{item.title}</h3><p>{item.body}</p></article>)}
        </div>
      </div>
    </section>

    <section className="aasa-v2-policy-teaser" id="policies">
      <div className="aasa-v2-container">
        <div><span className="aasa-v2-label">{t.policyK}</span><h2>{t.policyH}</h2><p>{t.policyP}</p></div>
        <a className="aasa-v2-btn green" href={`?policies=1&lang=${lang}`}>{t.policyRead}<span>↗</span></a>
      </div>
    </section>

    <section className="aasa-v2-governance" id="governance">
      <div className="aasa-v2-container aasa-v2-governance-inner"><div className="aasa-v2-governance-crest"><img src={import.meta.env.BASE_URL + "aasa-logo.svg"} alt="" /></div><div><span className="aasa-v2-label">{t.governanceK}</span><h2>{t.governanceH}</h2><p>{t.governanceP}</p><div className="aasa-v2-governance-actions"><a className="aasa-v2-btn light" href={adminUrl}>{t.governanceBtn}<span>↗</span></a><a className="aasa-v2-btn outline" href="?portal=super-admin">{lang === "ha" ? "Shiga Super Admin" : lang === "ar" ? "دخول المشرف الأعلى" : "Super Admin Login"}<span>↗</span></a><a href={electionUrl}>{t.elections} ↗</a></div></div></div>
    </section>

    <section className="aasa-v2-contact" id="contact"><div className="aasa-v2-container"><span className="aasa-v2-label">{t.contactK}</span><h2>{t.contactH}</h2><p>{t.contactP}</p><div><a className="aasa-v2-btn gold" href={registerUrl}>{t.join}<span>↗</span></a><a className="aasa-v2-btn outline" href={memberUrl}>{t.login}<span>↗</span></a></div></div></section>

    <footer className="aasa-v2-footer"><div className="aasa-v2-container"><div className="aasa-v2-footer-main"><a className="aasa-v2-brand footer-brand" href="#top"><img src={import.meta.env.BASE_URL + "aasa-logo.svg"} alt="AASA crest" /><span><b>AASA</b><small>ABU-AIMAN STUDENTS’ ASSOCIATION</small></span></a><div><b>{t.footerNote}</b><p>ABU-AIMAN STUDENTS’ ASSOCIATION</p></div><nav><a href={memberUrl}>{t.login}</a><a href={registerUrl}>{t.register}</a><a href={adminUrl}>{t.governanceBtn}</a><a href="?portal=super-admin">{lang === "ha" ? "Shiga Super Admin" : lang === "ar" ? "دخول المشرف الأعلى" : "Super Admin Login"}</a></nav></div><div className="aasa-v2-footer-bottom"><span>© {new Date().getFullYear()} AASA. All rights reserved.</span><span>{t.privacy}</span><a href="#top">{t.back} ↑</a></div></div></footer>
  </main>;
}
