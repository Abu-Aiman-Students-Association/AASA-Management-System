import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";

type Member = { id:string; full_name:string; member_number:string; email:string|null };
type Appointment = { id:string; position_id:string; member_id:string; start_date:string; end_date:string|null; status:string };
type Position = { id:string; title:string; status:string };
type Meeting = { id:string; title:string; starts_at:string; venue:string|null; status:string };
type Project = { id:string; project_code:string; title:string; status:string; approval_status:string };

export default function PresidentDashboard() {
  const [lang,setLang]=useState<"en"|"ha"|"ar">("ha");
  const [member,setMember]=useState<Member|null>(null);
  const [appointments,setAppointments]=useState<Appointment[]>([]);
  const [positions,setPositions]=useState<Position[]>([]);
  const [meetings,setMeetings]=useState<Meeting[]>([]);
  const [projects,setProjects]=useState<Project[]>([]);
  const [counts,setCounts]=useState({members:0,committees:0,activeProjects:0});
  const [available,setAvailable]=useState({members:true,committees:true,activeProjects:true,meetings:true});
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const copy={
    ha:{title:"President Portal",welcome:"Barka da zuwa, Mai Girma Shugaba",intro:"Wurin jagoranci da sa ido na Abu-Aiman Students’ Association.",office:"Shugaban AASA",overview:"Takaitaccen bayani",members:"Membobi masu aiki",committees:"Kwamitoci",projects:"Ayyukan da ke gudana",leaders:"Shugabanci",meetings:"Taro masu zuwa",projectList:"Ayyuka da ayyukan ci gaba",position:"Mukami",holder:"Mai riƙe da mukami",period:"Fara wa'adi",termUntil:"Ƙarshen wa'adi",filled:"Akwai mai riƙe da mukami",vacant:"Babu mai riƙe da mukami",availability:"Matsayi",appointedOfficer:"Jami'in da aka naɗa",openMember:"Buɗe Member Portal",refresh:"Sabunta bayanai",logout:"Fita",loading:"Ana loda bayanan shugabanci…",empty:"Babu bayanai da aka samu a wannan sashe.",error:"An kasa loda wasu bayanai. Duba izinin database sannan a sake gwadawa.",unavailable:"Ba a iya loda wannan bayanin a yanzu.",secure:"An iyakance wannan dashboard ga asusun da aka tabbatar da mukamin President.",membersUnavailable:"Ba a nuna jimillar mambobi ba saboda iyakar izinin wannan asusu.",approved:"An amince",pending:"Ana jira"},
    en:{title:"President Portal",welcome:"Welcome, Mr. President",intro:"Executive leadership and oversight workspace for Abu-Aiman Students’ Association.",office:"AASA President",overview:"Executive overview",members:"Active members",committees:"Committees",projects:"Active projects",leaders:"Leadership directory",meetings:"Upcoming meetings",projectList:"Projects & development",position:"Office",holder:"Office holder",period:"Term begins",termUntil:"Term ends",filled:"Occupied",vacant:"Vacant",availability:"Status",appointedOfficer:"Appointed officer",openMember:"Open Member Portal",refresh:"Refresh data",logout:"Sign out",loading:"Loading executive workspace…",empty:"No records are available in this section.",error:"Some information could not be loaded. Check database permissions and try again.",unavailable:"This information is currently unavailable.",secure:"This dashboard is restricted to an account with a verified President appointment.",membersUnavailable:"The organisation-wide member count is not available to this account.",approved:"Approved",pending:"Pending"},
    ar:{title:"بوابة الرئيس",welcome:"مرحبًا، سعادة الرئيس",intro:"مساحة القيادة التنفيذية والإشراف لجمعية طلاب أبو أيمن.",office:"رئيس AASA",overview:"نظرة تنفيذية",members:"الأعضاء النشطون",committees:"اللجان",projects:"المشاريع النشطة",leaders:"دليل القيادة",meetings:"الاجتماعات القادمة",projectList:"المشاريع والتطوير",position:"المنصب",holder:"شاغل المنصب",period:"بداية الولاية",termUntil:"نهاية الولاية",filled:"مشغول",vacant:"شاغر",availability:"الحالة",appointedOfficer:"المسؤول المعيّن",openMember:"فتح بوابة العضو",refresh:"تحديث البيانات",logout:"تسجيل الخروج",loading:"جارٍ تحميل مساحة القيادة…",empty:"لا توجد سجلات متاحة في هذا القسم.",error:"تعذر تحميل بعض المعلومات. تحقق من صلاحيات قاعدة البيانات وحاول مجددًا.",unavailable:"هذه المعلومات غير متاحة حاليًا.",secure:"هذه اللوحة مخصصة للحسابات التي تم التحقق من تعيينها رئيسًا.",membersUnavailable:"إجمالي أعضاء الجمعية غير متاح لهذا الحساب بسبب حدود الصلاحيات.",approved:"معتمد",pending:"قيد الانتظار"}
  }[lang];
  async function load(){
    setLoading(true);setError("");
    try{
      const {data:auth,error:authError}=await supabase.auth.getUser();if(authError)throw authError;if(!auth.user)throw new Error("Authentication required");
      const {data:roleRows,error:roleError}=await supabase.from("user_roles").select("roles(role_key),expires_at").eq("user_id",auth.user.id).is("revoked_at",null);
      if(roleError)throw roleError;
      const now=Date.now();const president=(roleRows??[]).some((r:any)=>r.roles?.role_key==="president"&&(!r.expires_at||Date.parse(r.expires_at)>now));
      if(!president)throw new Error("President role not assigned");
      const {data:m,error:memberError}=await supabase.from("aasa_members").select("id,full_name,member_number,email").eq("auth_user_id",auth.user.id).eq("status","active").maybeSingle();
      if(memberError)throw memberError;if(!m)throw new Error("No active linked member");
      setMember(m as Member);
      const results=await Promise.all([
        supabase.from("aasa_leadership_appointments").select("id,position_id,member_id,start_date,end_date,status").eq("status","active").eq("approval_status","APPROVED").eq("is_test_record",false).is("end_date",null).order("start_date",{ascending:false}).limit(100),
        supabase.from("aasa_positions").select("id,title,status").order("title"),
        supabase.from("aasa_meetings").select("id,title,starts_at,venue,status").eq("status","scheduled").gte("starts_at",new Date().toISOString()).order("starts_at").limit(6),
        supabase.from("aasa_projects").select("id,project_code,title,status,approval_status").in("status",["approved","active"]).order("created_at",{ascending:false}).limit(6),
        supabase.from("aasa_projects").select("id",{count:"exact",head:true}).in("status",["approved","active"]),
        supabase.from("aasa_committees").select("id",{count:"exact",head:true}).eq("status","active")
      ]);
      const [a,p,mt,pr,pc,cc]=results;
      if(a.error||p.error)throw a.error??p.error;
      const activeAppointments=(a.data??[]) as Appointment[];const activePositions=(p.data??[]) as Position[];
      const hasVerifiedPresidentAppointment=activeAppointments.some(x=>x.member_id===m.id&&activePositions.some(y=>y.id===x.position_id&&y.title.trim().toLowerCase()==="president"&&y.status==="filled"));
      if(!hasVerifiedPresidentAppointment)throw new Error("Verified President appointment required");
      setAppointments(activeAppointments);setPositions(activePositions);
      setMeetings(mt.error?[]:(mt.data??[]) as Meeting[]);setProjects(pr.error?[]:(pr.data??[]) as Project[]);
      setAvailable({members:false,committees:!cc.error,activeProjects:!pc.error&&!pr.error,meetings:!mt.error});
      setCounts({members:0,committees:cc.count??0,activeProjects:pc.count??0});
    }catch(e){setError(e instanceof Error?e.message:copy.error)}
    finally{setLoading(false)}
  }
  useEffect(()=>{void load()},[]);
  async function logout(){await supabase.auth.signOut();window.location.assign(window.location.pathname)}
  const rtl=lang==="ar";
  return <main className="aasa-admin aasa-president" dir={rtl?"rtl":"ltr"}>
    <header><a className="aasa-brand" href={window.location.pathname}><img src={import.meta.env.BASE_URL+"aasa-logo.svg"} alt="AASA crest"/><span><b>AASA</b><small>ABU-AIMAN STUDENTS’ ASSOCIATION</small></span></a><div className="aasa-actions"><nav>{(["en","ha","ar"] as const).map(x=><button key={x} className={lang===x?"on":""} onClick={()=>setLang(x)}>{x==="ar"?"عربي":x.toUpperCase()}</button>)}</nav><button onClick={()=>void load()}>{copy.refresh}</button><button onClick={()=>void logout()}>{copy.logout}</button></div></header>
    <section className="aasa-president-wrap">
      <div className="aasa-president-hero"><div><p className="aasa-president-kicker">العلم نور · EXECUTIVE OFFICE</p><h1>{copy.welcome}{member?", "+(lang==="ar"?"علي موسى غلمجي":member.full_name):""}</h1><p>{copy.intro}</p><span className="aasa-president-chip">PRESIDENT · AASA</span></div><img src={import.meta.env.BASE_URL+"aasa-logo.svg"} alt="AASA"/></div>
      {loading&&<section className="aasa-president-panel">{copy.loading}</section>}
      {error&&<section className="aasa-president-alert" role="alert">{copy.error}</section>}
      {!loading&&!error&&member&&<>
        <div className="aasa-president-stats"><article><small>{copy.members}</small><strong>{available.members?counts.members:"—"}</strong>{!available.members&&<small>{copy.membersUnavailable}</small>}</article><article><small>{copy.committees}</small><strong>{available.committees?counts.committees:"—"}</strong></article><article><small>{copy.projects}</small><strong>{available.activeProjects?counts.activeProjects:"—"}</strong></article><article><small>{copy.leaders}</small><strong>{positions.length}</strong></article></div>
        <section className="aasa-president-panel"><div className="aasa-president-heading"><div><p className="aasa-president-kicker">GOVERNANCE · LEADERSHIP</p><h2>{copy.leaders}</h2></div><span className="aasa-president-chip">VERIFIED</span></div>
          {positions.length?<div className="aasa-president-table"><table><thead><tr><th>{copy.position}</th><th>{copy.holder}</th><th>{copy.availability}</th><th>{copy.period}</th><th>{copy.termUntil}</th></tr></thead><tbody>{positions.map(p=>{const a=appointments.find(x=>x.position_id===p.id);return <tr key={p.id}><td>{p.title}</td><td>{a?(a.member_id===member.id?member.full_name:copy.appointedOfficer):"—"}</td><td><span>{a?copy.filled:copy.vacant}</span></td><td>{a?.start_date??"—"}</td><td>{a?.end_date??"—"}</td></tr>})}</tbody></table></div>:<p>{copy.empty}</p>}
        </section>
        <div className="aasa-president-columns"><section className="aasa-president-panel"><div className="aasa-president-heading"><h2>{copy.meetings}</h2><span>◷</span></div>{!available.meetings?<p role="status">{copy.unavailable}</p>:meetings.length?meetings.map(x=><article className="aasa-president-row" key={x.id}><strong>{x.title}</strong><small>{new Date(x.starts_at).toLocaleString()} · {x.venue??"—"}</small></article>):<p>{copy.empty}</p>}</section>
        <section className="aasa-president-panel"><div className="aasa-president-heading"><h2>{copy.projectList}</h2><span>◇</span></div>{!available.activeProjects?<p role="status">{copy.unavailable}</p>:projects.length?projects.map(x=><article className="aasa-president-row" key={x.id}><strong>{x.title}</strong><small>{x.project_code} · {x.status.replace(/_/g," ")} · {x.approval_status}</small></article>):<p>{copy.empty}</p>}</section></div>
        <section className="aasa-president-panel aasa-president-shortcuts"><h2>Executive workspace</h2><a href={window.location.pathname+"?portal=member"}>{copy.openMember} →</a><p>{copy.secure}</p></section>
      </>}
      <footer>العلم نور · AASA · Secure · Accountable · Multilingual</footer>
    </section>
  </main>;
}
