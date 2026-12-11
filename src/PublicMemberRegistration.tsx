import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "./lib/supabase";
import "./public-registration.css";

type DirectoryItem = { id: string; name_en: string; parent_id?: string | null };
const ADMIN_API = "https://api.openadmindata.org/api/v1/ng";
const GRID3_QUERY = "https://services3.arcgis.com/BU6Aadhn6tbBEdyk/ArcGIS/rest/services/Settlements_in_Nigeria/FeatureServer/0/query";
async function readMemberPhoto(file: File): Promise<{ data: string; type: "image/jpeg" | "image/png" }> {
  if (file.size === 0) throw new Error("The selected photograph is empty. Choose another JPG or PNG image.");
  if (file.size > 5 * 1024 * 1024) throw new Error("The photograph must be 5 MB or smaller.");

  let buffer: ArrayBuffer;
  try {
    // Blob.arrayBuffer avoids Android WebView/FileReader data-URL failures.
    buffer = await file.arrayBuffer();
  } catch {
    throw new Error("Your browser could not access this photograph. Please choose the image again or use a JPG/PNG copy.");
  }

  const bytes = new Uint8Array(buffer);
  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  if (!isJpeg && !isPng) {
    throw new Error("This file is not a readable JPG or PNG photograph. Open it in your gallery and save or export a JPG copy, then try again.");
  }

  // Encode in small chunks to avoid argument-stack limits on mobile browsers.
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length)));
  }
  return { data: btoa(binary), type: isJpeg ? "image/jpeg" : "image/png" };
}

const INITIAL_FORM={full_name:"",email:"",phone:"",date_of_birth:"",gender:"",occupation:"",other_occupation:"",emergency_contact_name:"",emergency_contact_relationship:"",emergency_contact_phone:"",country_of_residence:"Nigeria",other_country:"",state_of_residence:"",local_government_area:"",city_of_residence:"",other_city:"",ward:"",other_ward:"",nationality:"Nigerian",address:"",membership_consent:false};
type RegistrationForm=typeof INITIAL_FORM;
type RegistrationDraft={form:RegistrationForm;photo:Blob|null;photoName?:string;photoType?:string;photoLastModified?:number;updatedAt:number};
const DRAFT_DB="aasa-public-registration-draft";
function openDraftDb():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const request=indexedDB.open(DRAFT_DB,1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains("drafts"))request.result.createObjectStore("drafts");};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
async function readDraft():Promise<RegistrationDraft|null>{const db=await openDraftDb();try{return await new Promise((resolve,reject)=>{const tx=db.transaction("drafts","readonly");const request=tx.objectStore("drafts").get("current");request.onsuccess=()=>resolve((request.result as RegistrationDraft|undefined)||null);request.onerror=()=>reject(request.error);});}finally{db.close();}}
async function writeDraft(draft:RegistrationDraft):Promise<void>{const db=await openDraftDb();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction("drafts","readwrite");tx.objectStore("drafts").put(draft,"current");tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
async function deleteDraft():Promise<void>{if(typeof indexedDB==="undefined")return;const db=await openDraftDb();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction("drafts","readwrite");tx.objectStore("drafts").delete("current");tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}

const CAPITALS: Record<string,string> = {Abia:"Umuahia",Adamawa:"Yola","Akwa Ibom":"Uyo",Anambra:"Awka",Bauchi:"Bauchi",Bayelsa:"Yenagoa",Benue:"Makurdi",Borno:"Maiduguri","Cross River":"Calabar",Delta:"Asaba",Ebonyi:"Abakaliki",Edo:"Benin City",Ekiti:"Ado-Ekiti",Enugu:"Enugu","Federal Capital Territory (FCT)":"Abuja",Gombe:"Gombe",Imo:"Owerri",Jigawa:"Dutse",Kaduna:"Kaduna",Kano:"Kano",Katsina:"Katsina",Kebbi:"Birnin Kebbi",Kogi:"Lokoja",Kwara:"Ilorin",Lagos:"Ikeja",Nasarawa:"Lafia",Niger:"Minna",Ogun:"Abeokuta",Ondo:"Akure",Osun:"Osogbo",Oyo:"Ibadan",Plateau:"Jos",Rivers:"Port Harcourt",Sokoto:"Sokoto",Taraba:"Jalingo",Yobe:"Damaturu",Zamfara:"Gusau"};

export default function PublicMemberRegistration() {
  const [form,setForm]=useState<RegistrationForm>(INITIAL_FORM);
  const [states,setStates]=useState<DirectoryItem[]>([]),[lgas,setLgas]=useState<DirectoryItem[]>([]),[wards,setWards]=useState<DirectoryItem[]>([]),[cities,setCities]=useState<string[]>([]);
  const [locationLoading,setLocationLoading]=useState(false),[locationError,setLocationError]=useState("");
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[receipt,setReceipt]=useState("");
  const [photoFile,setPhotoFile]=useState<File|null>(null),[photoPreview,setPhotoPreview]=useState("");
  const [draftReady,setDraftReady]=useState(false),[draftStatus,setDraftStatus]=useState("Checking for a saved draft…"),[draftRestored,setDraftRestored]=useState(false);
  useEffect(()=>{let active=true;(async()=>{try{const draft=await readDraft();if(!active)return;if(draft){setForm({...INITIAL_FORM,...draft.form});if(draft.photo){const restoredFile=new File([draft.photo],draft.photoName||"member-photo",{type:draft.photoType||draft.photo.type||"image/jpeg",lastModified:draft.photoLastModified||Date.now()});setPhotoFile(restoredFile);setPhotoPreview(URL.createObjectURL(restoredFile));}setDraftRestored(true);setDraftStatus("Saved draft restored on this device.");}else setDraftStatus("No saved draft found.");}catch{if(active)setDraftStatus("Draft saving is unavailable in this browser. Keep this page open until submission.");}finally{if(active)setDraftReady(true);}})();return()=>{active=false;};},[]);
  useEffect(()=>{if(!draftReady)return;const hasValues=Object.entries(form).some(([key,value])=>key==="membership_consent"?value===true:typeof value==="string"&&value.trim()!=="");if(!hasValues&&!photoFile){deleteDraft().then(()=>setDraftStatus("Draft cleared.")).catch(()=>setDraftStatus("Could not clear the saved draft."));return;}setDraftStatus("Saving draft…");const timer=window.setTimeout(()=>{writeDraft({form,photo:photoFile,photoName:photoFile?.name,photoType:photoFile?.type,photoLastModified:photoFile?.lastModified,updatedAt:Date.now()}).then(()=>setDraftStatus("Draft saved on this device.")).catch(()=>setDraftStatus("Could not save draft. Keep this page open until submission."));},700);return()=>window.clearTimeout(timer);},[form,photoFile,draftReady]);
  useEffect(()=>()=>{if(photoPreview)URL.revokeObjectURL(photoPreview);},[photoPreview]);
  const update=(key:string,value:string|boolean)=>setForm(old=>({...old,[key]:value}));
  useEffect(()=>{let cancelled=false;fetch(ADMIN_API+"/state.json").then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{if(!cancelled)setStates(Array.isArray(d.entities)?d.entities:[]);}).catch(()=>{if(!cancelled)setLocationError("Nigeria State list could not load. Refresh and try again.");});return()=>{cancelled=true;};},[]);
  useEffect(()=>{let cancelled=false;setLgas([]);setWards([]);setCities([]);if(form.country_of_residence!=="Nigeria"||!form.state_of_residence)return;
    const n=form.state_of_residence==="Federal Capital Territory (FCT)"?"Federal Capital Territory":form.state_of_residence;const st=states.find(x=>x.name_en===n);if(!st)return;
    setLocationLoading(true);setLocationError("");fetch(ADMIN_API+"/lga.json").then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{if(!cancelled)setLgas((d.entities||[]).filter((x:DirectoryItem)=>x.parent_id===st.id));}).catch(()=>{if(!cancelled)setLocationError("LGA list could not load for this State.");}).finally(()=>{if(!cancelled)setLocationLoading(false);});
    return()=>{cancelled=true;};},[form.country_of_residence,form.state_of_residence,states]);
  useEffect(()=>{let cancelled=false;setWards([]);setCities([]);if(form.country_of_residence!=="Nigeria"||!form.state_of_residence||!form.local_government_area)return;
    const n=form.state_of_residence==="Federal Capital Territory (FCT)"?"Federal Capital Territory":form.state_of_residence;const lga=lgas.find(x=>x.name_en===form.local_government_area);if(!lga)return;
    setLocationLoading(true);setLocationError("");const esc=(v:string)=>v.replace(/'/g,"''");const q=new URLSearchParams({where:"statename='"+esc(n)+"' AND lganame='"+esc(form.local_government_area)+"'",outFields:"set_name,set_altnam",returnDistinctValues:"true",returnGeometry:"false",orderByFields:"set_name ASC",f:"json"});
    Promise.all([fetch(ADMIN_API+"/ward.json").then(r=>{if(!r.ok)throw Error();return r.json();}),fetch(GRID3_QUERY+"?"+q).then(r=>{if(!r.ok)throw Error();return r.json();})]).then(([wd,sd])=>{if(cancelled)return;setWards((wd.entities||[]).filter((x:DirectoryItem)=>x.parent_id===lga.id));const names=(sd.features||[]).map((x:{attributes?:{set_name?:string;set_altnam?:string}})=>(x.attributes?.set_name||x.attributes?.set_altnam||"").trim()).filter((x:string)=>x);setCities(Array.from(new Set<string>(names)).sort((a,b)=>a.localeCompare(b)));}).catch(()=>{if(!cancelled)setLocationError("City/Town or Ward options could not load. You may choose Other / not listed.");}).finally(()=>{if(!cancelled)setLocationLoading(false);});
    return()=>{cancelled=true;};},[form.country_of_residence,form.state_of_residence,form.local_government_area,lgas]);
  async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError("");setReceipt("");try{
    if(!photoFile)throw Error("A member passport photograph is required.");
    if(photoFile.size>5*1024*1024)throw Error("The photograph must be 5 MB or smaller.");
    if(!form.email.trim()&&!form.phone.trim())throw Error("Provide at least one contact method: email or phone.");
    if(!form.occupation.trim())throw Error("Select your occupation or current status.");
    const emergencyValues=[form.emergency_contact_name,form.emergency_contact_relationship,form.emergency_contact_phone].map(v=>v.trim());
    if(emergencyValues.some(Boolean)&&!emergencyValues.every(Boolean))throw Error("Complete all three emergency contact fields, or leave all three blank.");
    const application:any={...form,occupation:form.occupation==="Other"?form.other_occupation.trim():form.occupation,country_of_residence:form.country_of_residence==="Other"?form.other_country.trim():form.country_of_residence,city_of_residence:form.city_of_residence==="Other / not listed"?form.other_city.trim():form.city_of_residence,ward:form.ward==="Other / not listed"?form.other_ward.trim():form.ward};
    delete application.other_country;delete application.other_city;delete application.other_ward;delete application.other_occupation;
    const preparedPhoto=await readMemberPhoto(photoFile);
    const {data,error}=await supabase.functions.invoke("aasa-public-member-registration",{body:{application,photo:{name:photoFile.name,type:preparedPhoto.type,data:preparedPhoto.data}}});if(error)throw error;const result=data;if(!result?.member_number)throw Error(result?.error||"The application could not be confirmed. Please try again.");setReceipt(result.member_number);await deleteDraft();setDraftStatus("Submitted. Saved draft cleared.");
  }catch(e){setError(e instanceof Error?e.message:"Unable to submit the application.");}finally{setBusy(false);}}
  const nigeria=form.country_of_residence==="Nigeria";
  return <main className="aasa-public-reg">
    <header><img className="aasa-public-logo" src={import.meta.env.BASE_URL+"aasa-logo.svg"} alt="Official AASA crest"/><div><strong>ABU-AIMAN STUDENTS’ ASSOCIATION</strong><small>رابطة طلاب مدرسة أبوأيمن لتحفيظ القرآن الكريم والدراسات الإسلامية</small><small>العلم نور</small></div></header>
    <section className="aasa-public-intro"><span>MEMBERSHIP · APPLICATION</span><h1>Member Registration</h1><p>Apply to join the Abu-Aiman Students’ Association. Your application will be reviewed by an authorised association officer.</p></section>
    {receipt?<section className="aasa-public-success" role="status"><div>✓</div><h2>Application submitted</h2><p>Your application has been received and is awaiting review. It is not an active membership yet.</p><strong>Application reference</strong><code>{receipt}</code><p>Keep this reference and contact the association office if you need assistance.</p><button onClick={()=>window.location.assign(window.location.pathname)}>Finish</button></section>:
    <form onSubmit={submit} className="aasa-public-form">
      <div className="aasa-public-help" role="status"><strong>{draftStatus}</strong><p>Your unfinished application and photograph are saved only in this browser on this device. Do not use this on a shared device. Clearing browser data may remove the draft.</p>{draftRestored&&<p>Your previous entries have been restored. You can continue where you stopped.</p>}<button type="button" onClick={async()=>{if(!window.confirm("Clear the saved application and start again?"))return;await deleteDraft().catch(()=>{});setForm(INITIAL_FORM);setPhotoFile(null);setPhotoPreview("");setDraftRestored(false);setDraftStatus("Draft cleared.");}}>Clear saved draft</button></div>
      <h2>Personal information</h2>
      <label>Full name *<input required minLength={2} maxLength={160} autoComplete="name" value={form.full_name} onChange={e=>update("full_name",e.target.value)}/></label>
      <label>Member passport photograph *<input type="file" accept="image/jpeg,image/png" required={!photoFile} onChange={e=>{const file=e.target.files?.[0]||null;setPhotoFile(file);setPhotoPreview(file?URL.createObjectURL(file):"");}}/><small className="aasa-public-help">Required. JPG or PNG; maximum 5 MB. Use a clear, recent passport-style photograph. Your photo and the membership details you consent to share will be visible when your active AASA card QR code is scanned.</small></label>
      {photoPreview&&<div className="aasa-public-photo-preview"><img src={photoPreview} alt="Member photograph preview"/><span>Photograph selected</span></div>}
      <div className="aasa-public-two"><label>Email address<input type="email" maxLength={254} autoComplete="email" value={form.email} onChange={e=>update("email",e.target.value)}/></label><label>Phone number<input type="tel" maxLength={40} autoComplete="tel" value={form.phone} onChange={e=>update("phone",e.target.value)}/></label></div>
      <p className="aasa-public-help">Provide at least one contact method: email or phone.</p>
      <div className="aasa-public-two"><label>Date of birth<input type="date" max={new Date().toISOString().slice(0,10)} value={form.date_of_birth} onChange={e=>update("date_of_birth",e.target.value)}/></label><label>Gender *<select required value={form.gender} onChange={e=>update("gender",e.target.value)}><option value="">Select gender</option><option value="male">Male</option><option value="female">Female</option><option value="prefer_not_to_say">Prefer not to say</option></select></label></div>
      <h2>Occupation and emergency contact</h2>
      <div className="aasa-public-two"><label>Occupation / Current status *<select required value={form.occupation} onChange={e=>update("occupation",e.target.value)}><option value="">Select occupation / status</option><option>Student</option><option>Teacher / Educator</option><option>Civil servant</option><option>Employed</option><option>Self-employed</option><option>Unemployed</option><option>Retired</option><option>Other</option></select></label>{form.occupation==="Other"&&<label>Specify occupation / status<input required maxLength={120} value={form.other_occupation} onChange={e=>update("other_occupation",e.target.value)}/></label>}</div>
      <p className="aasa-public-help">Membership category is assigned by an authorised AASA officer after reviewing your application.</p>
      <h3>Emergency contact (optional)</h3>
      <div className="aasa-public-two"><label>Emergency contact full name<input maxLength={160} value={form.emergency_contact_name} onChange={e=>update("emergency_contact_name",e.target.value)}/></label><label>Relationship to you<input maxLength={80} placeholder="e.g. Parent, spouse, sibling" value={form.emergency_contact_relationship} onChange={e=>update("emergency_contact_relationship",e.target.value)}/></label></div>
      <label>Emergency contact phone number<input type="tel" maxLength={30} value={form.emergency_contact_phone} onChange={e=>update("emergency_contact_phone",e.target.value)}/></label>
      <p className="aasa-public-help">If you provide an emergency contact, complete all three fields. This information is kept for authorised association administration and is never shown on the public QR verification page.</p>
      <h2>Residential address</h2>
      <div className="aasa-public-two"><label>Country of residence *<select required value={form.country_of_residence} onChange={e=>setForm(o=>({...o,country_of_residence:e.target.value,state_of_residence:"",local_government_area:"",city_of_residence:"",other_city:"",ward:"",other_ward:""}))}><option>Nigeria</option><option>Niger</option><option>Cameroon</option><option>Chad</option><option>Ghana</option><option>Other</option></select></label><label>Nationality *<input required value={form.nationality} maxLength={100} onChange={e=>update("nationality",e.target.value)}/></label></div>
      {form.country_of_residence==="Other"&&<label>Enter country<input required maxLength={100} value={form.other_country} onChange={e=>update("other_country",e.target.value)}/></label>}
      {nigeria?<><div className="aasa-public-two"><label>State of residence *<select required value={form.state_of_residence} onChange={e=>setForm(o=>({...o,state_of_residence:e.target.value,local_government_area:"",city_of_residence:"",other_city:"",ward:"",other_ward:""}))}><option value="">Select State</option>{states.map(s=><option key={s.id} value={s.name_en==="Federal Capital Territory"?"Federal Capital Territory (FCT)":s.name_en}>{s.name_en==="Federal Capital Territory"?"FCT (Abuja)":s.name_en}</option>)}</select></label><label>State Capital<input readOnly value={CAPITALS[form.state_of_residence]||""} placeholder="Auto-filled after selecting State"/></label></div>
      <div className="aasa-public-two"><label>Local Government Area (LGA) *<select required disabled={!form.state_of_residence||locationLoading} value={form.local_government_area} onChange={e=>setForm(o=>({...o,local_government_area:e.target.value,city_of_residence:"",other_city:"",ward:"",other_ward:""}))}><option value="">Select LGA</option>{lgas.map(x=><option key={x.id} value={x.name_en}>{x.name_en}</option>)}</select></label><label>City / Town *<select required disabled={!form.local_government_area||locationLoading} value={form.city_of_residence} onChange={e=>update("city_of_residence",e.target.value)}><option value="">Select City / Town</option>{cities.map(x=><option key={x} value={x}>{x}</option>)}<option>Other / not listed</option></select></label></div>
      {form.city_of_residence==="Other / not listed"&&<label>Enter City / Town<input required maxLength={120} value={form.other_city} onChange={e=>update("other_city",e.target.value)}/></label>}
      <label>Ward<select value={form.ward} disabled={!form.local_government_area||locationLoading} onChange={e=>update("ward",e.target.value)}><option value="">Select Ward (optional)</option>{wards.map(x=><option key={x.id} value={x.name_en}>{x.name_en}</option>)}<option>Other / not listed</option></select></label>
      {form.ward==="Other / not listed"&&<label>Enter Ward<input required maxLength={120} value={form.other_ward} onChange={e=>update("other_ward",e.target.value)}/></label>}</>:
      <div className="aasa-public-two"><label>State / Province<input maxLength={120} value={form.state_of_residence} onChange={e=>update("state_of_residence",e.target.value)}/></label><label>City / Town<input maxLength={120} value={form.city_of_residence} onChange={e=>update("city_of_residence",e.target.value)}/></label></div>}
      {locationLoading&&<p className="aasa-public-help">Loading location options…</p>}{locationError&&<p className="aasa-public-error" role="status">{locationError}</p>}
      <label>Residential address<textarea rows={3} maxLength={500} value={form.address} onChange={e=>update("address",e.target.value)}/></label>
      <label className="aasa-public-consent"><input type="checkbox" required checked={form.membership_consent} onChange={e=>update("membership_consent",e.target.checked)}/><span>I confirm that the information provided is accurate and consent to AASA using it for membership administration and association communications. I understand that public QR verification displays only my name, member number, membership type and card validity. My photograph, phone number, email, address, date of birth and emergency contact details remain private and are available only to authorised AASA officers.</span></label>
      {error&&<p className="aasa-public-error" role="alert">{error}</p>}<button disabled={busy}>{busy?"Submitting…":"Submit membership application"}</button>
      <p className="aasa-public-help">Submitting this form does not grant membership, voting rights, a membership card, or administrator access. Approval is required.</p>
    </form>}
    <footer>العلم نور · AASA · Secure · Accountable</footer>
  </main>;
}