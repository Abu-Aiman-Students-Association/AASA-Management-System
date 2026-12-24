import { useEffect, useMemo, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import { supabase } from "./lib/supabase";
import QRCode from "qrcode";

type Member = {
  id: string; member_number: string; full_name: string; email: string | null;
  phone: string | null; membership_type: string; status: string; address: string | null;
  photo_path: string | null; nationality: string | null; country_of_residence: string | null;
  state_of_residence: string | null; local_government_area: string | null; ward: string | null;
  occupation: string | null;
};
type Card = { id: string; member_id: string; card_number: string; qr_token: string; status: string; issued_at: string; revoked_at: string | null };
type LeadershipRole = { member_id: string; position_id: string; start_date: string; end_date: string | null; status: string; approval_status: string };
type LeadershipPosition = { id: string; title: string };
type CardClass = "executive" | "school" | "external";
type Preview = { member: Member; card: Card; photoUrl: string; qrUrl: string; rank: string; cardClass: CardClass; termStart: string | null; termEnd: string | null };
const capitals: Record<string,string> = { Abia:"Umuahia",Adamawa:"Yola","Akwa Ibom":"Uyo",Anambra:"Awka",Bauchi:"Bauchi",Bayelsa:"Yenagoa",Benue:"Makurdi",Borno:"Maiduguri","Cross River":"Calabar",Delta:"Asaba",Ebonyi:"Abakaliki",Edo:"Benin City",Ekiti:"Ado-Ekiti",Enugu:"Enugu","Federal Capital Territory (FCT)":"Abuja",Gombe:"Gombe",Imo:"Owerri",Jigawa:"Dutse",Kaduna:"Kaduna",Kano:"Kano",Katsina:"Katsina",Kebbi:"Birnin Kebbi",Kogi:"Lokoja",Kwara:"Ilorin",Lagos:"Ikeja",Nasarawa:"Lafia",Niger:"Minna",Ogun:"Abeokuta",Ondo:"Akure",Osun:"Osogbo",Oyo:"Ibadan",Plateau:"Jos",Rivers:"Port Harcourt",Sokoto:"Sokoto",Taraba:"Jalingo",Yobe:"Damaturu",Zamfara:"Gusau" };
const memberPhotoBucket = (path: string) => path.startsWith("members/") || path.startsWith("applications/") ? "aasa-member-photos" : "aasa-documents";
export default function IDCenterModule({ lang, canIssue, canRevoke }: { lang: "en"|"ha"|"ar"; canIssue: boolean; canRevoke: boolean }) {
  const [members,setMembers] = useState<Member[]>([]);
  const [cards,setCards] = useState<Card[]>([]);
  const [leadershipRoles,setLeadershipRoles] = useState<LeadershipRole[]>([]);
  const [leadershipPositions,setLeadershipPositions] = useState<LeadershipPosition[]>([]);
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("all");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [preview,setPreview] = useState<Preview|null>(null);
  const barcodeRef = useRef<SVGSVGElement|null>(null);
  const t = {
    en:{intro:"Issue, manage, print and verify official AASA membership identity cards.",total:"Total cards",active:"Active cards",revoked:"Revoked / expired",eligible:"Members eligible",register:"OFFICIAL ID REGISTER",search:"Search member name, member number or card number…",all:"All card statuses",activeFilter:"Active",revokedFilter:"Revoked",expired:"Expired",member:"Member",memberNo:"ID number",cardNo:"Card number",issued:"Issued",status:"Status",actions:"Actions",issue:"Issue ID card",view:"View / print",revoke:"Revoke card",none:"No ID card records found.",refresh:"Refresh",print:"Print membership card",close:"Close",confirm:"Revoke this identity card? The QR verification will no longer show it as valid.",loadError:"Could not load ID records. Check membership read permissions.",issuedNotice:"Identity card issued.",revokedNotice:"Identity card revoked.",eligibleNote:"Active members without an active ID card",front:"OFFICIAL MEMBERSHIP CARD",back:"AASA · MEMBER VERIFICATION",verify:"VERIFY MEMBERSHIP",scan:"Scan to confirm current membership status against the official AASA register.",details:"MEMBER DETAILS",notGovernment:"This card belongs to the named member. Not a government-issued identity document.",activeMember:"ACTIVE MEMBER",notActive:"NOT ACTIVE",memberType:"MEMBERSHIP TYPE",nationality:"NATIONALITY",country:"COUNTRY",state:"STATE",capital:"STATE CAPITAL",lga:"LGA",ward:"WARD",occupation:"OCCUPATION",phone:"PHONE",address:"ADDRESS",noPhoto:"PHOTO"},
    ha:{intro:"Samar da katin shaidar memba na AASA, sarrafawa, bugawa da tabbatarwa.",total:"Jimillar katuna",active:"Katuna masu aiki",revoked:"An soke / sun ƙare",eligible:"Membobin da suka cancanta",register:"JERIN KATUNAN SHAIDA",search:"Nemi suna, lambar memba ko lambar kati…",all:"Dukkan matsayi",activeFilter:"Mai aiki",revokedFilter:"An soke",expired:"Ya ƙare",member:"Memba",memberNo:"Lambar shaida",cardNo:"Lambar kati",issued:"An bayar",status:"Matsayi",actions:"Ayyuka",issue:"Bayar da katin shaida",view:"Duba / buga",revoke:"Soke kati",none:"Ba a sami katin shaida ba.",refresh:"Sabunta",print:"Buga katin memba",close:"Rufe",confirm:"A soke wannan kati? QR ɗinsa ba zai sake nuna shi a matsayin ingantacce ba.",loadError:"An kasa loda bayanan kati. Duba izinin karanta membobi.",issuedNotice:"An bayar da katin shaida.",revokedNotice:"An soke katin shaida.",eligibleNote:"Membobin da suke aiki amma ba su da kati mai aiki",front:"KATIN SHAIDAR MEMBA",back:"AASA · TABBATAR DA MEMBA",verify:"TABBATAR DA MEMBA",scan:"Duba QR domin tabbatar da matsayin membobinsa a rajistar AASA ta hukuma.",details:"BAYANAN MEMBA",notGovernment:"Katin na wanda aka rubuta sunansa ne. Ba katin shaidar gwamnati ba ne.",activeMember:"MEMBA MAI AIKI",notActive:"BA YA AIKI",memberType:"NAU'IN MEMBA",nationality:"ƘASA",country:"Ƙasar zama",state:"JIHA",capital:"BABBAR BIRNI",lga:"KARAMAR HUKUMA",ward:"UNGUWA",occupation:"SANA'A",phone:"WAYA",address:"ADIRESHI",noPhoto:"HOTO"},
    ar:{intro:"إصدار بطاقات عضوية AASA الرسمية وإدارتها وطباعتها والتحقق منها.",total:"إجمالي البطاقات",active:"البطاقات النشطة",revoked:"ملغاة / منتهية",eligible:"الأعضاء المؤهلون",register:"سجل بطاقات الهوية الرسمي",search:"ابحث بالاسم أو رقم العضو أو البطاقة…",all:"كل الحالات",activeFilter:"نشطة",revokedFilter:"ملغاة",expired:"منتهية",member:"العضو",memberNo:"رقم الهوية",cardNo:"رقم البطاقة",issued:"تاريخ الإصدار",status:"الحالة",actions:"الإجراءات",issue:"إصدار بطاقة",view:"عرض / طباعة",revoke:"إلغاء البطاقة",none:"لا توجد بطاقات.",refresh:"تحديث",print:"طباعة بطاقة العضوية",close:"إغلاق",confirm:"هل تريد إلغاء هذه البطاقة؟ لن يظهر رمز QR على أنه صالح بعد ذلك.",loadError:"تعذر تحميل سجلات الهوية. تحقق من صلاحية قراءة العضوية.",issuedNotice:"تم إصدار بطاقة الهوية.",revokedNotice:"تم إلغاء بطاقة الهوية.",eligibleNote:"الأعضاء النشطون الذين لا يملكون بطاقة نشطة",front:"بطاقة العضوية الرسمية",back:"AASA · التحقق من العضوية",verify:"التحقق من العضوية",scan:"امسح للتحقق من حالة العضوية الحالية عبر سجل AASA الرسمي.",details:"بيانات العضو",notGovernment:"هذه البطاقة تخص العضو المذكور وليست وثيقة هوية حكومية.",activeMember:"عضو نشط",notActive:"غير نشط",memberType:"نوع العضوية",nationality:"الجنسية",country:"بلد الإقامة",state:"الولاية",capital:"عاصمة الولاية",lga:"المنطقة المحلية",ward:"الحي",occupation:"المهنة",phone:"الهاتف",address:"العنوان",noPhoto:"صورة"}
  }[lang];
  async function load() {
    setError("");
    const [m,c,a,p] = await Promise.all([
      supabase.rpc("aasa_list_id_center_members"),
      supabase.from("aasa_member_cards").select("id,member_id,card_number,qr_token,status,issued_at,revoked_at").order("issued_at",{ascending:false}).limit(1000),
      supabase.from("aasa_leadership_appointments").select("member_id,position_id,start_date,end_date,status,approval_status").eq("status","active").eq("approval_status","APPROVED").eq("is_test_record",false).is("end_date",null).order("start_date",{ascending:false}),
      supabase.from("aasa_positions").select("id,title")
    ]);
    if(m.error) throw m.error;
    if(c.error) throw c.error;
    if(a.error) throw a.error;
    if(p.error) throw p.error;
    setMembers((m.data??[]) as Member[]);
    setCards((c.data??[]) as Card[]);
    setLeadershipRoles((a.data??[]) as LeadershipRole[]);
    setLeadershipPositions((p.data??[]) as LeadershipPosition[]);
  }
  useEffect(()=>{void load().catch(e=>setError(e instanceof Error?e.message:"Could not load ID records."));},[]);
  const memberById = useMemo(()=>new Map(members.map(m=>[m.id,m])),[members]);
  const leadershipByMember = useMemo(()=>{
    const result = new Map<string,{title:string;start_date:string;end_date:string|null}>();
    for (const role of leadershipRoles) {
      if (result.has(role.member_id)) continue;
      const position = leadershipPositions.find(item=>item.id===role.position_id);
      if (position) result.set(role.member_id,{title:position.title,start_date:role.start_date,end_date:role.end_date});
    }
    return result;
  },[leadershipRoles,leadershipPositions]);
  const rankFor = (memberId:string) => leadershipByMember.get(memberId)?.title || "MEMBER";
  // Executive status comes only from an active Leadership appointment.
  // Membership category is read from the existing Membership master record; no new records or DB writes.
  const cardClassFor = (member:Member):CardClass => {
    if (leadershipByMember.has(member.id)) return "executive";
    const kind = member.membership_type.trim().toLowerCase().replace(/[ _-]+/g," ");
    return kind.includes("student") || kind.includes("school") ? "school" : "external";
  };
  const cardClassLabel = (kind:CardClass) => kind==="executive" ? "EXECUTIVE MEMBER" : kind==="school" ? "SCHOOL MEMBER" : "EXTERNAL MEMBER";
  const activeCount = cards.filter(c=>c.status==="active").length;
  const revokedCount = cards.filter(c=>c.status==="revoked"||c.status==="expired").length;
  const eligible = members.filter(m=>m.status==="active"&&Boolean(m.photo_path)&&!cards.some(c=>c.member_id===m.id&&c.status==="active")).length;
  const filtered = cards.filter(c=>{
    const m=memberById.get(c.member_id);
    const matchesStatus=filter==="all"||c.status===filter;
    const q=query.trim().toLowerCase();
    const matchesQuery=!q||[m?.full_name??"",m?.member_number??"",c.card_number].some(v=>v.toLowerCase().includes(q));
    return matchesStatus&&matchesQuery;
  });
  async function issue(member: Member) {
    setBusy(true);setError("");setNotice("");
    try { if(!member.photo_path)throw new Error("A member photograph is required before an ID card can be issued.");const {error:e}=await supabase.rpc("aasa_issue_member_card",{p_member_id:member.id});if(e)throw e;await load();setNotice(t.issuedNotice); }
    catch(e){setError(e instanceof Error?e.message:"Could not issue identity card.");}
    finally{setBusy(false);}
  }
  async function revoke(card: Card) {
    if(!window.confirm(t.confirm))return;
    setBusy(true);setError("");setNotice("");
    try {const {error:e}=await supabase.rpc("aasa_revoke_member_card",{p_card_id:card.id});if(e)throw e;await load();setNotice(t.revokedNotice);}
    catch(e){setError(e instanceof Error?e.message:"Could not revoke identity card.");}
    finally{setBusy(false);}
  }
  async function openCard(card: Card) {
    const member=memberById.get(card.member_id);if(!member)return;
    setBusy(true);setError("");
    try {
      if(!member.photo_path)throw new Error("This member has no photograph. Upload a passport photo before viewing or printing the card.");
      let photoUrl="";
      if(member.photo_path){const {data,error:e}=await supabase.storage.from(memberPhotoBucket(member.photo_path)).createSignedUrl(member.photo_path,300);if(e)throw e;photoUrl=data.signedUrl;}
      const verifyUrl=new URL(import.meta.env.BASE_URL,window.location.origin);verifyUrl.searchParams.set("verify",card.qr_token);
      const qrUrl=await QRCode.toDataURL(verifyUrl.toString(),{width:512,margin:4,errorCorrectionLevel:"M"});
      const role = leadershipByMember.get(member.id);
      setPreview({member,card,photoUrl,qrUrl,rank:role?.title||"MEMBER",cardClass:cardClassFor(member),termStart:role?.start_date||null,termEnd:role?.end_date||null});
    } catch(e){setError(e instanceof Error?e.message:"Could not prepare card preview.");}
    finally{setBusy(false);}
  }
  const date=(value:string)=>new Date(value).toLocaleDateString();
  useEffect(()=>{
    if(!preview || !barcodeRef.current) return;
    JsBarcode(barcodeRef.current, preview.card.card_number, {format:"CODE128",width:1.35,height:34,displayValue:true,fontSize:10,margin:0,lineColor:"#18372c",background:"#ffffff"});
  },[preview]);
  return <div className="aasa-module-work">
    <section className="aasa-overview-cards aasa-live-metrics">
      <article><span className="aasa-card-icon">▣</span><small>{t.total}</small><strong>{cards.length}</strong><p>AASA identity card register</p></article>
      <article><span className="aasa-card-icon">✓</span><small>{t.active}</small><strong>{activeCount}</strong><p>Cards currently marked active</p></article>
      <article><span className="aasa-card-icon">⊘</span><small>{t.revoked}</small><strong>{revokedCount}</strong><p>Revoked or expired card records</p></article>
      <article><span className="aasa-card-icon">♙</span><small>{t.eligible}</small><strong>{eligible}</strong><p>{t.eligibleNote}</p></article>
    </section>
    <section className="aasa-panel">
      <div className="aasa-section-heading"><div><p className="aasa-kicker">AASA ID CENTER · CARD OPERATIONS</p><h3>{t.register}</h3><p className="aasa-muted">{t.intro}</p></div><button type="button" className="aasa-secondary" disabled={busy} onClick={()=>void load().catch(e=>setError(e instanceof Error?e.message:t.loadError))}>{t.refresh}</button></div>
      <div className="aasa-register-filters"><input aria-label={t.search} placeholder={t.search} value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label={t.status} value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">{t.all}</option><option value="active">{t.activeFilter}</option><option value="revoked">{t.revokedFilter}</option><option value="expired">{t.expired}</option></select></div>
      {filtered.length>0?<div className="aasa-table-wrap"><table className="aasa-table"><thead><tr><th>{t.member}</th><th>OFFICE / RANK</th><th>{t.memberNo}</th><th>{t.cardNo}</th><th>{t.issued}</th><th>{t.status}</th><th>{t.actions}</th></tr></thead><tbody>{filtered.map(card=>{const m=memberById.get(card.member_id);return <tr key={card.id}><td><strong>{m?.full_name??"—"}</strong><br/><small>{m?.email||m?.phone||""}</small></td><td><span className={leadershipByMember.has(card.member_id)?"aasa-pill aasa-leadership-pill":"aasa-pill"}>{rankFor(card.member_id)}</span></td><td>{m?.member_number??"—"}</td><td>{card.card_number}</td><td>{date(card.issued_at)}</td><td><span className={"aasa-pill "+(card.status==="active"?"active":"")}>{card.status}</span></td><td><button type="button" className="aasa-secondary" disabled={busy||!m} onClick={()=>void openCard(card)}>{t.view}</button>{canRevoke&&card.status==="active"&&<button type="button" className="aasa-link" disabled={busy} onClick={()=>void revoke(card)}>{t.revoke}</button>}</td></tr>;})}</tbody></table></div>:<p className="aasa-muted">{t.none}</p>}
    </section>
    {canIssue&&<section className="aasa-panel"><div className="aasa-section-heading"><div><p className="aasa-kicker">ISSUANCE · ACTIVE MEMBERS ONLY</p><h3>{t.eligible}</h3></div></div><div className="aasa-table-wrap"><table className="aasa-table"><thead><tr><th>{t.member}</th><th>OFFICE / RANK</th><th>{t.memberNo}</th><th>{t.status}</th><th>{t.actions}</th></tr></thead><tbody>{members.filter(m=>m.status==="active"&&!cards.some(c=>c.member_id===m.id&&c.status==="active")).map(m=><tr key={m.id}><td><strong>{m.full_name}</strong></td><td><span className={leadershipByMember.has(m.id)?"aasa-pill aasa-leadership-pill":"aasa-pill"}>{rankFor(m.id)}</span></td><td>{m.member_number}</td><td><span className="aasa-pill active">{m.status}</span></td><td>{m.photo_path?<button type="button" className="aasa-primary" disabled={busy} onClick={()=>void issue(m)}>{t.issue}</button>:<span className="aasa-muted">Upload member photo first</span>}</td></tr>)}</tbody></table></div>{eligible===0&&<p className="aasa-muted">{t.eligibleNote}: 0</p>}</section>}
    {notice&&<p className="aasa-notice" role="status">{notice}</p>}{error&&<p className="aasa-error" role="alert">{error}</p>}
    {preview&&<div className="aasa-card-overlay" role="dialog" aria-modal="true" aria-label="Membership card preview"><div className="aasa-card-dialog"><div className="aasa-card-actions"><strong>{t.view}</strong><button type="button" className="aasa-secondary" onClick={()=>setPreview(null)}>{t.close}</button></div><div className="aasa-card-sheet aasa-reference-card-sheet">
      <article className={"aasa-print-card aasa-card-front aasa-card-"+preview.cardClass+" aasa-reference-front"}>
        <header className="aasa-reference-front-banner">
          <img src={import.meta.env.BASE_URL+"aasa-logo.svg"} alt="Official AASA crest"/>
          <div className="aasa-reference-brand">
            <strong>ABU-AIMAN STUDENTS’ ASSOCIATION</strong>
            <span>رابطة طلاب مدرسة أبوأيمن لتحفيظ القرآن والدراسات الإسلامية</span>
            <b>A A S A</b>
            <small>UNITY · KNOWLEDGE · SERVICE</small>
          </div>
          <svg className="aasa-reference-mosque" viewBox="0 0 100 90" role="img" aria-label="Decorative mosque emblem">
            <path d="M12 70h76M20 70V43l30-20 30 20v27M32 70V48h36v22M43 70V53h14v17M50 23V9m-5 6h10M50 9l-5 7h10zM20 43l-7-7m67 7 7-7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M50 23c-7 0-12 5-12 12h24c0-7-5-12-12-12z" fill="currentColor"/>
          </svg>
        </header>
        <div className="aasa-reference-front-body">
          {preview.photoUrl?<img className="aasa-member-photo aasa-reference-photo" src={preview.photoUrl} alt={preview.member.full_name}/>:<div className="aasa-member-photo aasa-photo-placeholder">{t.noPhoto}</div>}
          <div className="aasa-reference-identity">
            <small className="aasa-card-eyebrow">{t.front}</small>
            <h2>{preview.member.full_name}</h2>
            <span className="aasa-reference-membership-type">{preview.member.membership_type.toUpperCase()}</span>
            {preview.rank!=="MEMBER"&&<span className="aasa-reference-rank">{preview.rank.toUpperCase()}</span>}
            <small className="aasa-card-id-label">{t.memberNo}</small>
            <strong className="aasa-reference-member-number">{preview.member.member_number}</strong>
            <div className="aasa-reference-front-meta">
              <span><small>{t.issued}</small><b>{date(preview.card.issued_at)}</b></span>
              <span><small>EXPIRY DATE</small><b>—</b></span>
            </div>
          </div>
          <div className="aasa-reference-front-qr">
            <img src={preview.qrUrl} alt="QR code to verify AASA membership"/>
            <strong>VERIFY MEMBER</strong>
          </div>
        </div>
        <footer className="aasa-reference-front-footer">
          <strong className={preview.member.status==="active"&&preview.card.status==="active"?"is-active":"is-inactive"}>{preview.member.status==="active"&&preview.card.status==="active"?t.activeMember:t.notActive}</strong>
          <span>Card No. {preview.card.card_number}</span>
        </footer>
      </article>
      <article className={"aasa-print-card aasa-card-back aasa-card-"+preview.cardClass+" aasa-reference-back"}>
        <header className="aasa-reference-back-banner">
          <div className="aasa-reference-back-brand"><img src={import.meta.env.BASE_URL+"aasa-logo.svg"} alt="AASA crest"/><strong>AASA</strong></div>
          <div className="aasa-reference-back-title"><strong>MEMBERSHIP VERIFICATION</strong><small>Official AASA Member · Verify Authenticity</small></div>
          <span className="aasa-reference-card-number">Card No. {preview.card.card_number}</span>
        </header>
        <div className="aasa-reference-back-body">
          <section className="aasa-reference-details">
            <strong className="aasa-card-details-title">{t.details}</strong>
            <div className="aasa-reference-detail-list">
              <span><small>{t.nationality}</small><b>{preview.member.nationality||"—"}</b></span>
              <span><small>STATE / LGA</small><b>{[preview.member.state_of_residence,preview.member.local_government_area].filter(Boolean).join(" / ")||"—"}</b></span>
              <span><small>{t.occupation}</small><b>{preview.member.occupation||"—"}</b></span>
            </div>
            <div className="aasa-reference-watermark"><img src={import.meta.env.BASE_URL+"aasa-logo.svg"} alt=""/></div>
          </section>
          <section className="aasa-reference-verification">
            <strong>✓ VERIFICATION</strong>
            <p>Scan the QR code on the front or use the official AASA verification portal.</p>
            <span>✓ Scan the QR code on the front.</span>
            <span>✓ Enter the Membership ID or Card No.</span>
            <span>✓ Confirm the member’s current status.</span>
            <small>OFFICIAL AASA MEMBERSHIP REGISTER</small>
          </section>
        </div>
        <footer className="aasa-reference-back-footer">
          <div className="aasa-reference-signature"><span></span><strong>Association President</strong></div>
          <div className="aasa-reference-seal"><img src={import.meta.env.BASE_URL+"aasa-logo.svg"} alt="AASA official seal"/><b>AASA</b></div>
          <div className="aasa-reference-barcode"><small>CODE 128 · CARD NUMBER</small><svg ref={barcodeRef} className="aasa-card-code128" role="img" aria-label={"Code 128 barcode for "+preview.card.card_number}/></div>
        </footer>
      </article>
    </div><button type="button" className="aasa-primary" onClick={()=>window.print()}>{t.print}</button></div></div>}
  </div>;
}
