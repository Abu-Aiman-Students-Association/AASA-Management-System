import { useEffect, useState, type FormEvent } from "react";
import { supabase, SUPER_ADMIN_EMAIL } from "./lib/supabase";
import AdminAccountsPanel from "./AdminAccountsPanel";
import MembershipModule from "./MembershipModule";
import GovernanceModule from "./GovernanceModule";
import MeetingsModule from "./MeetingsModule";
import FinanceModule from "./FinanceModule";
import PaymentsModule from "./PaymentsModule";
import WelfareModule from "./WelfareModule";
import DocumentsModule from "./DocumentsModule";
import ElectionsModule from "./ElectionsModule";
import ElectionVotingModule from "./ElectionVotingModule";
import ElectionResultsModule from "./ElectionResultsModule";
import ProjectsModule from "./ProjectsModule";
import IDCenterModule from "./IDCenterModule";
import CommunicationsModule from "./CommunicationsModule";
import ComplaintsModule from "./ComplaintsModule";
import AlumniModule from "./AlumniModule";

type Role = string;
type Account = { id: string; email: string; roles: Role[]; permissions: string[]; status: string };
type Section = "overview" | "membership" | "id_center" | "governance" | "elections" | "meetings" | "projects" | "finance" | "payments" | "welfare" | "complaints" | "documents" | "communications" | "administration" | "alumni" | "chapters" | "dues" | "assets" | "scholarships" | "volunteers" | "partnerships" | "surveys" | "assembly" | "constitution" | "strategy" | "publications" | "annual_reports";
const moduleSections: { id: Section; icon: string; en: string; ha: string; ar: string; state: "available" | "planned" }[] = [
  { id: "overview", icon: "▦", en: "Overview", ha: "Shafin Farko", ar: "نظرة عامة", state: "available" },
  { id: "membership", icon: "♙", en: "Membership", ha: "Membobinta", ar: "العضوية", state: "available" },
  { id: "id_center", icon: "▣", en: "ID Center", ha: "Cibiyar Katin Shaida", ar: "مركز بطاقات الهوية", state: "available" },
  { id: "governance", icon: "♜", en: "Leadership & Committees", ha: "Shugabanci da Kwamitoci", ar: "القيادة واللجان", state: "available" },
  { id: "elections", icon: "☑", en: "Elections", ha: "Zaɓe", ar: "الانتخابات", state: "available" },
  { id: "meetings", icon: "▤", en: "Meetings & Events", ha: "Taro da Ayyuka", ar: "الاجتماعات والفعاليات", state: "available" },
  { id: "projects", icon: "◈", en: "Projects & Development", ha: "Ayyuka da Ci gaba", ar: "المشاريع والتطوير", state: "available" },
  { id: "finance", icon: "₦", en: "Finance", ha: "Kuɗaɗe", ar: "المالية", state: "available" },
  { id: "payments", icon: "▣", en: "Payments & Receipts", ha: "Biyan Kuɗi da Rasit", ar: "المدفوعات والإيصالات", state: "available" },
  { id: "welfare", icon: "♡", en: "Welfare Support", ha: "Tallafin Jinƙai", ar: "الرعاية والدعم", state: "available" },
  { id: "complaints", icon: "⚑", en: "Complaints & Appeals", ha: "Korafe-korafe da Ɗaukaka Ƙara", ar: "الشكاوى والاستئنافات", state: "available" },
  { id: "documents", icon: "▧", en: "Documents & Reports", ha: "Takardu da Rahotanni", ar: "الوثائق والتقارير", state: "available" },
  { id: "communications", icon: "✉", en: "Announcements & Notifications", ha: "Sanarwa da Saƙonni", ar: "الإعلانات والإشعارات", state: "available" },
  { id: "administration", icon: "⚙", en: "Administration & Security", ha: "Gudanarwa da Tsaro", ar: "الإدارة والأمان", state: "available" },
  { id: "alumni", icon: "🎓", en: "Alumni Management", ha: "Gudanar da Tsofaffin Ɗalibai", ar: "إدارة الخريجين", state: "available" },
  { id: "chapters", icon: "⌖", en: "Branches & Chapters", ha: "Rassa da Yankuna", ar: "الفروع والوحدات", state: "planned" },
  { id: "dues", icon: "₦", en: "Dues & Contributions", ha: "Kuɗin Gudummawa", ar: "الاشتراكات والمساهمات", state: "planned" },
  { id: "assets", icon: "▤", en: "Assets & Inventory", ha: "Kadarori da Kayayyaki", ar: "الأصول والمخزون", state: "planned" },
  { id: "scholarships", icon: "✦", en: "Scholarships & Training", ha: "Tallafin Karatu da Horaswa", ar: "المنح والتدريب", state: "planned" },
  { id: "volunteers", icon: "♡", en: "Volunteer Management", ha: "Gudanar da Masu Sa Kai", ar: "إدارة المتطوعين", state: "planned" },
  { id: "partnerships", icon: "◇", en: "Partnerships & Sponsorships", ha: "Haɗin Gwiwa da Tallafi", ar: "الشراكات والرعاية", state: "planned" },
  { id: "surveys", icon: "☷", en: "Surveys & Feedback", ha: "Bincike da Ra'ayoyi", ar: "الاستبيانات والتعليقات", state: "planned" },
  { id: "assembly", icon: "▦", en: "General Assembly", ha: "Babban Taron Ƙungiya", ar: "الجمعية العمومية", state: "planned" },
  { id: "constitution", icon: "▧", en: "Constitution & Policies", ha: "Kundin Tsarin Mulki da Dokoki", ar: "الدستور والسياسات", state: "planned" },
  { id: "strategy", icon: "◎", en: "Strategic Planning", ha: "Tsare-tsaren Dabaru", ar: "التخطيط الاستراتيجي", state: "planned" },
  { id: "publications", icon: "✎", en: "Publications & Media", ha: "Wallafe-wallafe da Kafofin Yaɗa Labarai", ar: "المنشورات والإعلام", state: "planned" },
  { id: "annual_reports", icon: "▥", en: "Annual Reports", ha: "Rahotannin Shekara-shekara", ar: "التقارير السنوية", state: "planned" }
];
export default function AdminDashboard({ accessMode }: { accessMode: "super_admin" | "association_admin" }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [passkeys, setPasskeys] = useState<Array<{ id: string; friendly_name?: string; created_at: string }>>([]);
  const [liveMetrics, setLiveMetrics] = useState<Record<string, number | null>>({});
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [view, setView] = useState<"login" | "dashboard">("login");
  const [section, setSection] = useState<Section>("overview");
  const [lang, setLang] = useState<"en" | "ha" | "ar">("en");
  const copy = {
    en: { title: "AASA Administration", intro: "Association operations, governance and accountability", email: "Email address", send: "Send verification code", linkSent: "Enter the 8-digit code sent to your email. It expires according to the email security settings.", verify: "Verify OTP", codeLabel: "8-digit verification code", back: "Use another email", logout: "Sign out", super: "Super Admin", platform: "Platform Administrator", noRole: "No administrator role assigned", claim: "Claim initial Super Admin access", claimHint: "One-time activation for the designated, email-confirmed account only.", status: "Account status", access: "Administrator access", locked: "Administration remains locked until your role is confirmed by the database.", wait: "Please wait…", welcome: "Welcome back", overview: "Dashboard overview", overviewText: "A central workspace for AASA association administration.", available: "Available", planned: "Planned", liveModules: "Connected admin areas", plannedModules: "Modules awaiting implementation", moduleStatus: "Module status", next: "Modules will appear here when their secure workflows and data connections are implemented.", administration: "Administration & Security", accountManagement: "Administrator accounts", platformState: "Platform readiness", foundation: "Security foundation", foundationText: "Sign-in and administrator role checks are active in this interface. Backend checks remain authoritative.", coming: "Not implemented yet", comingText: "This section is part of the approved AASA scope, but its operational workflow is not connected yet. No sample records are shown." },
    ha: { title: "Gudanarwar AASA", intro: "Ayyukan ƙungiya, shugabanci da riƙon amana", email: "Adireshin imel", send: "Aika lambar tabbatarwa", linkSent: "Shigar da lamba mai lambobi 8 da aka aika zuwa imel ɗinka. Lokacin ƙarewarta yana bin saitunan tsaron imel.", verify: "Tabbatar da OTP", codeLabel: "Lambar tabbatarwa mai lambobi 8", back: "Yi amfani da wani imel", logout: "Fita", super: "Babban Mai Gudanarwa", platform: "Mai Gudanar da Dandali", noRole: "Ba a ba da matsayin gudanarwa ba", claim: "Kunna Super Admin na farko", claimHint: "Sau ɗaya kawai ga asusun da aka ware kuma aka tabbatar da imel ɗinsa.", status: "Matsayin asusu", access: "Izinin gudanarwa", locked: "Gudanarwa yana kulle har database ya tabbatar da matsayinka.", wait: "A jira…", welcome: "Barka da dawowa", overview: "Takaitaccen dashboard", overviewText: "Wurin gudanar da ayyukan ƙungiyar AASA.", available: "Akwai", planned: "An tsara", liveModules: "Sassan gudanarwa masu aiki", plannedModules: "Sassan da ake jiran ginawa", moduleStatus: "Matsayin sashe", next: "Za a nuna sassa bayan an gina amintattun hanyoyinsu da haɗin bayanai.", administration: "Gudanarwa da Tsaro", accountManagement: "Asusun masu gudanarwa", platformState: "Shirye-shiryen dandali", foundation: "Tushen tsaro", foundationText: "Shiga da tantance matsayin mai gudanarwa suna aiki a wannan shafi. Database ne ke da ikon tabbatar da izini.", coming: "Ba a kammala ginawa ba", comingText: "Wannan sashe yana cikin tsarin AASA da aka amince da shi, amma ba a haɗa aikin sa ba tukuna. Ba a nuna bayanan gwaji ba." },
    ar: { title: "إدارة AASA", intro: "عمليات الجمعية والحوكمة والمساءلة", email: "البريد الإلكتروني", send: "إرسال رمز التحقق", linkSent: "أدخل الرمز المكوّن من 8 أرقام المرسل إلى بريدك. تنتهي صلاحيته وفق إعدادات أمان البريد الإلكتروني.", verify: "تحقق من الرمز", codeLabel: "رمز التحقق المكوّن من 8 أرقام", back: "استخدام بريد آخر", logout: "تسجيل الخروج", super: "المشرف الأعلى", platform: "مدير المنصة", noRole: "لم يتم تعيين دور إداري", claim: "تفعيل المشرف الأعلى الأول", claimHint: "مرة واحدة فقط للحساب المحدد بعد تأكيد البريد.", status: "حالة الحساب", access: "صلاحيات الإدارة", locked: "تبقى الإدارة مقفلة حتى تؤكد قاعدة البيانات دورك.", wait: "يرجى الانتظار…", welcome: "مرحبًا بعودتك", overview: "نظرة عامة", overviewText: "مساحة مركزية لإدارة جمعية AASA.", available: "متاح", planned: "مخطط", liveModules: "أقسام الإدارة المتصلة", plannedModules: "وحدات بانتظار التنفيذ", moduleStatus: "حالة الوحدات", next: "ستظهر الوحدات عند تنفيذ مسارات العمل الآمنة وربط البيانات.", administration: "الإدارة والأمان", accountManagement: "حسابات المسؤولين", platformState: "جاهزية المنصة", foundation: "أساس الأمان", foundationText: "تسجيل الدخول والتحقق من دور المسؤول موجودان في هذه الواجهة. تظل فحوصات الخادم هي المرجع النهائي.", coming: "لم يتم التنفيذ بعد", comingText: "هذا القسم جزء من نطاق AASA المعتمد، لكن سير العمل التشغيلي غير متصل بعد. لن تُعرض سجلات تجريبية." }
  }[lang];
  const passkeyCopy = lang === "ha"
    ? { signIn: "Shiga da Passkey", register: "Ƙirƙiri Passkey a wannan na’ura", title: "Tsaron shiga da Passkey", description: "Yi amfani da sawun yatsa, fuska, PIN na na’ura ko password manager.", empty: "Ba a ƙirƙiri Passkey a wannan asusun ba tukuna.", saved: "An ƙirƙiri Passkey cikin nasara.", removed: "An cire Passkey.", remove: "Cire", wait: "Ana tabbatarwa…", unsupported: "Wannan browser ko wannan adireshin bai goyi bayan Passkey ba. Yi amfani da HTTPS da browser mai WebAuthn.", confirmRemove: "Kana son cire wannan Passkey daga asusunka?" }
    : lang === "ar"
    ? { signIn: "تسجيل الدخول بمفتاح المرور", register: "إنشاء مفتاح مرور على هذا الجهاز", title: "أمان الدخول بمفتاح المرور", description: "استخدم البصمة أو الوجه أو رمز الجهاز أو مدير كلمات المرور.", empty: "لم يتم إنشاء مفتاح مرور لهذا الحساب بعد.", saved: "تم إنشاء مفتاح المرور بنجاح.", removed: "تم حذف مفتاح المرور.", remove: "حذف", wait: "جارٍ التحقق…", unsupported: "هذا المتصفح أو العنوان لا يدعم مفاتيح المرور. استخدم HTTPS ومتصفحًا يدعم WebAuthn.", confirmRemove: "هل تريد حذف مفتاح المرور هذا من حسابك؟" }
    : { signIn: "Sign in with Passkey", register: "Create a passkey on this device", title: "Passkey sign-in security", description: "Use your fingerprint, face, device PIN or password manager.", empty: "No passkey has been registered for this account yet.", saved: "Passkey registered successfully.", removed: "Passkey removed.", remove: "Remove", wait: "Verifying…", unsupported: "This browser or origin does not support passkeys. Use HTTPS and a WebAuthn-capable browser.", confirmRemove: "Remove this passkey from your account?" };
  const portalCopy = {
    en: {
      superTitle: "Super Admin Portal", associationTitle: "Association Admin Portal",
      superIntro: "Secure platform-level sign-in for the designated Super Admin.",
      associationIntro: "Secure sign-in for authorised AASA association administrators.",
      loginHint: "Use the existing email account assigned to this administrator role. Public registration is disabled.",
      mismatchTitle: "This account cannot enter this portal",
      mismatchText: "Your authenticated account has a different administrator role. Use the portal assigned to your role.",
      switchPortal: "Open the other administrator login",
      associationRole: "Association Admin"
    },
    ha: {
      superTitle: "Ƙofar Super Admin", associationTitle: "Ƙofar Association Admin",
      superIntro: "Amintaccen shiga ga Super Admin da aka ware domin kula da dandali.",
      associationIntro: "Amintaccen shiga ga masu gudanar da ayyukan ƙungiyar AASA da aka ba izini.",
      loginHint: "Yi amfani da imel ɗin asusun da aka riga aka ware wa wannan matsayin gudanarwa. Ba a buɗe rajistar jama'a ba.",
      mismatchTitle: "Ba a ba wannan asusu izinin wannan ƙofa ba",
      mismatchText: "Matsayin asusun da ka shiga ya bambanta. Yi amfani da ƙofar da ta dace da matsayinka.",
      switchPortal: "Buɗe ɗayan shafin shiga na masu gudanarwa",
      associationRole: "Mai Gudanar da Ƙungiya"
    },
    ar: {
      superTitle: "بوابة المشرف الأعلى", associationTitle: "بوابة مسؤول الجمعية",
      superIntro: "دخول آمن على مستوى المنصة للمشرف الأعلى المعين.",
      associationIntro: "دخول آمن لمسؤولي جمعية AASA المصرح لهم.",
      loginHint: "استخدم البريد الإلكتروني للحساب المخصص لهذا الدور الإداري. التسجيل العام معطل.",
      mismatchTitle: "هذا الحساب غير مخول لدخول هذه البوابة",
      mismatchText: "دور الحساب الذي سجلت به مختلف. استخدم البوابة المخصصة لدورك.",
      switchPortal: "فتح صفحة دخول المسؤول الأخرى",
      associationRole: "مسؤول الجمعية"
    }
  }[lang];
  const portalTitle = accessMode === "super_admin" ? portalCopy.superTitle : portalCopy.associationTitle;
  const portalIntro = accessMode === "super_admin" ? portalCopy.superIntro : portalCopy.associationIntro;
  const hasPortalRole = Boolean(account && account.status === "active" &&
    (accessMode === "super_admin" ? (account.roles.includes("super_admin") || account.roles.includes("platform_admin")) : account.roles.includes("association_admin")));
  const portalMismatch = Boolean(account && account.status === "active" &&
    account.roles.some(roleKey => roleKey === "super_admin" || roleKey === "platform_admin" || roleKey === "association_admin") && !hasPortalRole);

  async function refresh(user: { id: string; email?: string }) {
    const p = await supabase.from("profiles").select("account_status").eq("user_id", user.id).maybeSingle();
    const r = await supabase.from("user_roles").select("role_id,roles(role_key),expires_at").eq("user_id", user.id).is("revoked_at", null);
    if (p.error) throw p.error;
    if (r.error) throw r.error;
    const status = p.data?.account_status ?? "pending";
    const now = Date.now();
    const activeRoleRows = status === "active" ? (r.data ?? []).filter((x: any) => !x.expires_at || Date.parse(x.expires_at) > now) : [];
    const roles = activeRoleRows.map((x: any) => x.roles?.role_key).filter((x: unknown): x is string => typeof x === "string");
    // If an authenticated administrator opens the wrong portal URL, route them
    // to the portal granted by their database role instead of showing a confusing denial page.
    const isSuperAdmin = roles.includes("super_admin") || roles.includes("platform_admin");
    const isAssociationAdmin = roles.includes("association_admin");
    const assignedMode: "super_admin" | "association_admin" | null = isSuperAdmin
      ? "super_admin" : isAssociationAdmin ? "association_admin" : null;
    if (assignedMode && assignedMode !== accessMode) {
      const target = assignedMode === "super_admin" ? "super-admin" : "association-admin";
      window.location.replace(`${window.location.pathname}?portal=${target}`);
      return;
    }
    const portalRoleRows = activeRoleRows.filter((x: any) => {
      const roleKey = x.roles?.role_key;
      return accessMode === "super_admin"
        ? roleKey === "super_admin" || roleKey === "platform_admin"
        : roleKey === "association_admin";
    });
    const roleIds = portalRoleRows.map((x: any) => x.role_id).filter(Boolean);
    let permissions: string[] = [];
    if (roleIds.length) {
      const pr = await supabase.from("role_permissions").select("role_id,permissions(permission_key)").in("role_id", roleIds);
      if (pr.error) throw pr.error;
      permissions = (pr.data ?? []).map((x: any) => x.permissions?.permission_key).filter((x: unknown): x is string => typeof x === "string");
    }
    setAccount({ id: user.id, email: user.email ?? "", roles, permissions: [...new Set(permissions)], status });
    setView("dashboard");
  }
  useEffect(() => {
    let live = true;
    supabase.auth.getSession().then(({ data, error: e }) => {
      if (!live) return;
      if (e) setError(e.message);
      else if (data.session?.user) {
        void refresh({ id: data.session.user.id, email: data.session.user.email }).catch(e => setError(e.message));
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!live) return;
      window.setTimeout(() => {
        if (!live) return;
        if (session?.user) {
          void refresh({ id: session.user.id, email: session.user.email }).catch(e => setError(e.message));
        }
        else { setAccount(null); setView("login"); }
      }, 0);
    });
    return () => { live = false; subscription.unsubscribe(); };
  }, [accessMode]);
  useEffect(() => {
    let active = true;
    if (!account || !hasPortalRole) {
      setPasskeys([]);
      return () => { active = false; };
    }
    supabase.auth.passkey.list().then(({ data, error: listError }) => {
      if (!active) return;
      if (listError) setError(listError.message);
      else setPasskeys(data ?? []);
    }).catch(cause => {
      if (active) setError(cause instanceof Error ? cause.message : "Could not load passkeys.");
    });
    return () => { active = false; };
  }, [account?.id, hasPortalRole]);
  async function sendCode(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const { error: e } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: false } });
      if (e) throw e;
      setSent(true); setOtp(""); setNotice(copy.linkSent);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not send code."); }
    finally { setBusy(false); }
  }
  async function verifyCode(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const code = otp.replace(/\D/g, "");
      if (!/^\d{8}$/.test(code)) throw new Error("Enter the complete 8-digit verification code.");
      const { error: e } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code, type: "email" });
      if (e) throw e;
      setNotice("Email verified. Checking your AASA administrator permissions…");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not verify the code."); }
    finally { setBusy(false); }
  }
  async function signInWithPasskey() {
    setPasskeyBusy(true); setError(""); setNotice("");
    try {
      if (!window.isSecureContext || !("PublicKeyCredential" in window)) throw new Error(passkeyCopy.unsupported);
      const { error: passkeyError } = await supabase.auth.signInWithPasskey();
      if (passkeyError) throw passkeyError;
      setNotice("Passkey accepted. Checking your AASA administrator permissions…");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in with this passkey.");
    } finally { setPasskeyBusy(false); }
  }
  async function registerPasskey() {
    setPasskeyBusy(true); setError(""); setNotice("");
    try {
      if (!window.isSecureContext || !("PublicKeyCredential" in window)) throw new Error(passkeyCopy.unsupported);
      const { error: passkeyError } = await supabase.auth.registerPasskey();
      if (passkeyError) throw passkeyError;
      const { data, error: listError } = await supabase.auth.passkey.list();
      if (listError) throw listError;
      setPasskeys(data ?? []);
      setNotice(passkeyCopy.saved);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not register this passkey.");
    } finally { setPasskeyBusy(false); }
  }
  async function removePasskey(passkeyId: string) {
    if (!window.confirm(passkeyCopy.confirmRemove)) return;
    setPasskeyBusy(true); setError(""); setNotice("");
    try {
      const { error: deleteError } = await supabase.auth.passkey.delete({ passkeyId });
      if (deleteError) throw deleteError;
      const { data, error: listError } = await supabase.auth.passkey.list();
      if (listError) throw listError;
      setPasskeys(data ?? []);
      setNotice(passkeyCopy.removed);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove this passkey.");
    } finally { setPasskeyBusy(false); }
  }
  async function claim() {
    setBusy(true); setError(""); setNotice("");
    try {
      const { error: e } = await supabase.rpc("claim_initial_super_admin");
      if (e) throw e;
      const { data, error: ue } = await supabase.auth.getUser();
      if (ue || !data.user) throw ue ?? new Error("No authenticated account.");
      await refresh({ id: data.user.id, email: data.user.email });
      setNotice("Claim request completed. Role assignment was re-read from the database.");
    } catch (e) { setError(e instanceof Error ? e.message : "The one-time claim was not completed."); }
    finally { setBusy(false); }
  }
  async function logout() {
    setBusy(true);
    const { error: e } = await supabase.auth.signOut();
    if (e) setError(e.message);
    else { setAccount(null); setView("login"); setSent(false); setOtp(""); setSection("overview"); }
    setBusy(false);
  }
  useEffect(() => {
    if (!account || account.status !== "active") { setLiveMetrics({}); return; }
    let live = true;
    const allowed = (permissions: string[]) => (accessMode === "super_admin" && (account.roles.includes("super_admin") || account.roles.includes("platform_admin"))) || account.permissions.some(p => permissions.includes(p));
    setMetricsLoading(true);
    Promise.all([
      supabase.from("aasa_members").select("id", { count: "exact", head: true }),
      supabase.from("aasa_committee_members").select("member_id", { count: "exact", head: true }).is("left_on", null),
      supabase.from("aasa_elections").select("id", { count: "exact", head: true }).in("status", ["nominations", "voting"]),
      supabase.from("aasa_meetings").select("id", { count: "exact", head: true }).eq("status", "scheduled"),
      supabase.from("aasa_finance_entries").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("aasa_welfare_cases").select("id", { count: "exact", head: true }).in("status", ["open", "under_review", "referred"]),
      supabase.from("aasa_documents").select("id", { count: "exact", head: true }).is("archived_at", null)
    ]).then(([members, committees, elections, meetings, finance, welfare, documents]) => {
      if (!live) return;
      setLiveMetrics({ members: !allowed(["membership.read"]) || members.error ? null : members.count ?? 0, committees: !allowed(["committees.manage"]) || committees.error ? null : committees.count ?? 0, elections: !allowed(["elections.manage", "elections.results.review", "elections.vote"]) || elections.error ? null : elections.count ?? 0, meetings: !allowed(["meetings.manage"]) || meetings.error ? null : meetings.count ?? 0, finance: !allowed(["finance.records.read", "finance.records.create", "finance.transactions.approve"]) || finance.error ? null : finance.count ?? 0, welfare: !allowed(["welfare.cases.read", "welfare.cases.manage"]) || welfare.error ? null : welfare.count ?? 0, documents: !allowed(["documents.manage"]) || documents.error ? null : documents.count ?? 0 });
      setMetricsLoading(false);
    }).catch(() => { if (live) setMetricsLoading(false); });
    return () => { live = false; };
  }, [accessMode, account?.id, account?.status]);
  const role = !hasPortalRole ? "" : accessMode === "association_admin" ? "association_admin" : account?.roles.includes("super_admin") ? "super_admin" : "platform_admin";
  const rtl = lang === "ar";
  const canAccessSection = (id: Section) => {
    if (role === "super_admin") return true;
    if (id === "overview") return Boolean(role);
    if (id === "administration") return account?.permissions.some(p => ["platform.admins.manage","platform.health.read","platform.recovery.manage","platform.super_admin.bootstrap","system.audit.read","system.users.manage","system.roles.manage","system.settings.manage","system.settings.read"].includes(p)) ?? false;
    const required: Record<Exclude<Section,"overview"|"administration">, string[]> = {
      membership: ["membership.read"], id_center: ["cards.read","cards.issue","cards.revoke"], governance: ["executives.manage","committees.manage","committees.assigned.read"], communications: ["announcements.publish","announcements.read","notifications.manage","notifications.send","notifications.self.read"], complaints: ["complaints.review","complaints.manage","complaints.submit"], elections: ["elections.manage","elections.results.review","elections.vote"], meetings: ["meetings.manage","attendance.record","events.manage"], projects: ["projects.manage","projects.approve","tasks.manage"], finance: ["finance.records.read","finance.records.create","finance.transactions.approve","finance.audit.read","finance.reconcile"], payments: ["payments.read","payments.create","payments.obligations.manage","receipts.read","receipts.verify"], welfare: ["welfare.cases.read","welfare.cases.manage","welfare.cases.sensitive.read","welfare.cases.sensitive.manage"], documents: ["documents.manage","reports.read","reports.export"], alumni: ["alumni.read","alumni.manage"], chapters: ["chapters.read","chapters.manage"], dues: ["dues.read","dues.manage"], assets: ["assets.read","assets.manage"], scholarships: ["scholarships.read","scholarships.manage"], volunteers: ["volunteers.read","volunteers.manage"], partnerships: ["partnerships.read","partnerships.manage"], surveys: ["surveys.read","surveys.manage"], assembly: ["assembly.read","assembly.manage"], constitution: ["constitution.read","constitution.manage"], strategy: ["strategy.read","strategy.manage"], publications: ["publications.read","publications.manage"], annual_reports: ["annual_reports.read","annual_reports.manage"]
    };
    return account?.permissions.some(p => required[id as Exclude<Section,"overview"|"administration">]?.includes(p)) ?? false;
  };
  const visibleSections = moduleSections.filter(item => canAccessSection(item.id));
  const roleLabel = role === "super_admin" ? copy.super : role === "platform_admin" ? copy.platform : role === "association_admin" ? portalCopy.associationRole : role.replace(/_/g, " ");
  const label = (item: typeof moduleSections[number]) => lang === "ha" ? item.ha : lang === "ar" ? item.ar : item.en;
  return <main className={`aasa-admin ${rtl ? "rtl" : ""} ${view === "login" && !account ? `aasa-admin-login-page ${accessMode === "super_admin" ? "aasa-super-admin-login" : "aasa-association-login"}` : ""}`} dir={rtl ? "rtl" : "ltr"}>
    <header><div className="aasa-brand"><img className="aasa-brand-logo" src={import.meta.env.BASE_URL + "aasa-logo.svg"} alt="AASA crest" /><div><b>AASA</b><small>ABU-AIMAN STUDENTS' ASSOCIATION</small></div></div><div className="aasa-actions"><nav>{(["en", "ha", "ar"] as const).map(x => <button type="button" key={x} className={lang === x ? "on" : ""} onClick={() => setLang(x)}>{x === "ar" ? "عربي" : x.toUpperCase()}</button>)}</nav>{account && <button type="button" onClick={() => void logout()}>{copy.logout}</button>}</div></header>
    <section className={`aasa-content ${view === "login" && !account ? "aasa-auth-content" : ""}`}>{view === "login" && !account && <div className="aasa-super-hero-content"><div className="aasa-auth-heading"><p className="aasa-kicker">{accessMode === "super_admin" ? "AASA · PLATFORM SECURITY" : "AASA · ASSOCIATION SECURITY"}</p><h1>{portalTitle}</h1><p className="aasa-intro">{portalIntro}</p><div className="aasa-auth-feature-list"><span><b>01</b>{lang === "ha" ? "Izini na musamman" : lang === "ar" ? "وصول مخصص" : "Privileged access"}</span><span><b>02</b>{lang === "ha" ? "Tabbatar da matsayi" : lang === "ar" ? "التحقق من الصلاحيات" : "Verified permissions"}</span><span><b>03</b>{lang === "ha" ? "Tsaro a kowane mataki" : lang === "ar" ? "الأمان في كل خطوة" : "Security at every step"}</span></div></div></div>}
      {view === "login" && !account ? <form className={`aasa-panel aasa-login aasa-auth-card ${accessMode === "super_admin" ? "aasa-super-auth-card" : "aasa-association-auth-card"}`} onSubmit={sent ? verifyCode : sendCode}><div className="aasa-auth-card-brand"><img className="aasa-login-logo" src={import.meta.env.BASE_URL + "aasa-logo.svg"} alt="AASA association crest" /><span className="aasa-auth-card-seal">العلم نور</span></div><span className={`aasa-auth-role ${accessMode === "super_admin" ? "super" : "association"}`}>{accessMode === "super_admin" ? "SUPER ADMINISTRATOR" : "ASSOCIATION ADMINISTRATOR"}</span><h2>{accessMode === "super_admin" ? (lang === "ha" ? "Barka da dawowa" : lang === "ar" ? "مرحبًا بعودتك" : "Welcome back") : portalTitle}</h2><p>{accessMode === "super_admin" ? (lang === "ha" ? "Yi amfani da imel ɗin mai gudanarwa da aka ware maka domin ci gaba." : lang === "ar" ? "استخدم بريد المسؤول المخصص لك للمتابعة." : "Use your assigned administrator email to continue.") : portalCopy.loginHint}</p><label htmlFor="aasa-email">{copy.email}</label><input id="aasa-email" type="email" autoComplete="email" placeholder={accessMode === "super_admin" ? (lang === "ha" ? "Shigar da imel ɗin mai gudanarwa" : lang === "ar" ? "أدخل بريد المسؤول" : "Enter your administrator email") : ""} required value={email} disabled={sent || busy} onChange={e => setEmail(e.target.value)} />{sent && <><p className="aasa-notice" role="status">{copy.linkSent}</p><label htmlFor="aasa-otp">{copy.codeLabel}</label><input id="aasa-otp" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" maxLength={8} minLength={8} required value={otp} disabled={busy} onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 8))} /><button className="aasa-primary" disabled={busy || otp.length !== 8}>{busy ? copy.wait : copy.verify}</button></>}{!sent && <button className="aasa-primary" disabled={busy}>{busy ? copy.wait : copy.send}</button>}{sent && <button className="aasa-link" type="button" onClick={() => { setSent(false); setOtp(""); setNotice(""); setError(""); }}>{copy.back}</button>}<button className="aasa-secondary" type="button" disabled={busy || passkeyBusy} onClick={() => void signInWithPasskey()}>{passkeyBusy ? passkeyCopy.wait : passkeyCopy.signIn}</button><a className="aasa-link" href={accessMode === "super_admin" ? "?portal=association-admin" : "?portal=super-admin"}>{portalCopy.switchPortal}</a><div className="aasa-auth-assurance"><span>✓ {lang === "ha" ? "Amintaccen shiga" : lang === "ar" ? "دخول آمن" : "Secure sign-in"}</span><span>✓ {lang === "ha" ? "Ba a buɗe rajista ga jama’a ba" : lang === "ar" ? "التسجيل العام معطل" : "No public registration"}</span></div></form> : account ? <>{hasPortalRole && <section className="aasa-panel aasa-passkey-panel"><div><p className="aasa-kicker">ACCOUNT SECURITY · WEBAUTHN</p><h2>{passkeyCopy.title}</h2><p>{passkeyCopy.description}</p></div><button className="aasa-primary" type="button" disabled={passkeyBusy} onClick={() => void registerPasskey()}>{passkeyBusy ? passkeyCopy.wait : passkeyCopy.register}</button>{passkeys.length === 0 ? <p>{passkeyCopy.empty}</p> : <ul>{passkeys.map(passkey => <li key={passkey.id}><span><strong>{passkey.friendly_name || "Passkey"}</strong><small> · {new Date(passkey.created_at).toLocaleDateString()}</small></span><button className="aasa-link" type="button" disabled={passkeyBusy} onClick={() => void removePasskey(passkey.id)}>{passkeyCopy.remove}</button></li>)}</ul>}</section>}{portalMismatch ? <section className="aasa-panel aasa-portal-denied"><h2>{portalCopy.mismatchTitle}</h2><p>{portalCopy.mismatchText}</p><a className="aasa-link" href={accessMode === "super_admin" ? "?portal=association-admin" : "?portal=super-admin"}>{portalCopy.switchPortal}</a><button className="aasa-secondary" type="button" onClick={() => void logout()}>{copy.logout}</button></section> : !role ? <><section className="aasa-welcome"><div><p className="aasa-kicker">{accessMode === "super_admin" ? "PRIVILEGED ACCOUNT" : "AUTHORISED ACCOUNT"}</p><h2>{copy.access}</h2><p>{account.email}</p></div><span className="aasa-pill">{copy.noRole}</span></section><section className="aasa-panel"><h3>{copy.noRole}</h3><p>{copy.locked}</p><p>{copy.status}: <strong>{account.status}</strong></p>{accessMode === "super_admin" && account.email.toLowerCase() === SUPER_ADMIN_EMAIL && <><p>{copy.claimHint}</p><button className="aasa-primary" disabled={busy || account.status === "suspended" || account.status === "disabled"} onClick={() => void claim()}>{busy ? copy.wait : copy.claim}</button></>}</section></> : <div className="aasa-workspace">
        
        <div className="aasa-workspace-main">
          {section === "overview" && <><section className="aasa-dashboard-hero"><div className="aasa-dashboard-hero-copy"><p className="aasa-kicker">AASA · EXECUTIVE CONTROL CENTRE</p><h2>{copy.welcome}</h2><p>{copy.overviewText} One secure view of membership, governance, programmes and accountability.</p><div className="aasa-hero-meta"><span className="aasa-pill active">{roleLabel}</span><span className="aasa-hero-secure"><i/> Secure administrator session</span></div></div><div className="aasa-hero-seal"><img src={import.meta.env.BASE_URL + "aasa-logo.svg"} alt="AASA crest"/><strong>العلم نور</strong><small>ASSOCIATION ADMINISTRATION</small></div></section><div className="aasa-dashboard-section-title"><div><p className="aasa-kicker">LIVE ORGANISATION SNAPSHOT</p><h3>Association at a glance</h3></div><span>Live database counts · permission filtered</span></div><button type="button" className="aasa-membership-shortcut" onClick={() => setSection("membership")}><span className="aasa-shortcut-icon">♙</span><span><strong>{label(moduleSections.find(m => m.id === "membership")!)}</strong><small>Open member register, search and manage member records</small></span><span className="aasa-shortcut-arrow">Open register →</span></button><div className="aasa-overview-cards aasa-live-metrics"><article><span className="aasa-card-icon">♙</span><small>Member records</small><strong>{metricsLoading?"…":liveMetrics.members===null||liveMetrics.members===undefined?"—":liveMetrics.members}</strong><p>Live membership register count</p></article><article><span className="aasa-card-icon">♜</span><small>Serving committee members</small><strong>{metricsLoading?"…":liveMetrics.committees===null||liveMetrics.committees===undefined?"—":liveMetrics.committees}</strong><p>Current committee assignments</p></article><article><span className="aasa-card-icon">☑</span><small>Active elections</small><strong>{metricsLoading?"…":liveMetrics.elections===null||liveMetrics.elections===undefined?"—":liveMetrics.elections}</strong><p>Nominations or voting phase</p></article><article><span className="aasa-card-icon">▤</span><small>Scheduled events</small><strong>{metricsLoading?"…":liveMetrics.meetings===null||liveMetrics.meetings===undefined?"—":liveMetrics.meetings}</strong><p>Scheduled meetings and events</p></article><article><span className="aasa-card-icon">₦</span><small>Finance entries pending</small><strong>{metricsLoading?"…":liveMetrics.finance===null||liveMetrics.finance===undefined?"—":liveMetrics.finance}</strong><p>Awaiting independent review</p></article><article><span className="aasa-card-icon">♡</span><small>Open welfare cases</small><strong>{metricsLoading?"…":liveMetrics.welfare===null||liveMetrics.welfare===undefined?"—":liveMetrics.welfare}</strong><p>Open, under review or referred</p></article><article><span className="aasa-card-icon">▧</span><small>Active documents</small><strong>{metricsLoading?"…":liveMetrics.documents===null||liveMetrics.documents===undefined?"—":liveMetrics.documents}</strong><p>Non-archived official documents</p></article><article><span className="aasa-card-icon">◉</span><small>Account status</small><strong>{account.status}</strong><p>{account.email}</p></article></div><section className="aasa-dashboard-quick"><div className="aasa-dashboard-section-title"><div><p className="aasa-kicker">QUICK ACCESS</p><h3>Move work forward</h3></div><span>Open a secure workspace</span></div><div className="aasa-quick-grid">{visibleSections.filter(m => ["membership","id_center","governance","elections","meetings","projects","finance","payments","welfare","documents","communications","complaints"].includes(m.id)).slice(0,8).map(item => <button type="button" key={item.id} onClick={() => setSection(item.id)}><span>{item.icon}</span><strong>{label(item)}</strong><small>Open workspace <b>↗</b></small></button>)}</div></section><section className="aasa-panel aasa-module-panel"><div className="aasa-section-heading"><div><p className="aasa-kicker">WORKSPACE DIRECTORY</p><h3>{copy.moduleStatus}</h3></div></div><div className="aasa-module-list">{visibleSections.filter(m => m.id !== "overview").map(item => <button type="button" key={item.id} onClick={() => setSection(item.id)}><span className="aasa-module-icon">{item.icon}</span><span className="aasa-module-copy"><strong>{label(item)}</strong><small>{item.state === "available" ? "Open this workspace" : copy.coming}</small></span><span className={item.state === "available" ? "aasa-status-available" : "aasa-status-planned"}>{item.state === "available" ? copy.available : copy.planned}</span><span aria-hidden="true">›</span></button>)}</div></section><section className="aasa-panel"><p className="aasa-kicker">{copy.foundation}</p><h3>{copy.platformState}</h3><p>{copy.foundationText}</p></section></>}
          {section === "elections" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">ELECTIONS · NOMINATIONS</p><h2>{label(moduleSections.find(m => m.id === section)!)}</h2><p>Manage election phases and nominations, or cast a secret ballot if your verified member account is eligible.</p></div><span className="aasa-pill active">Permission controlled</span></div>{(role === "super_admin" || account.permissions.includes("elections.manage")) ? <ElectionsModule userId={account.id} canReviewResults={role === "super_admin" || account.permissions.includes("elections.results.review")} /> : account.permissions.includes("elections.results.review") ? <ElectionResultsModule /> : <ElectionVotingModule />}</>}
          {section === "welfare" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">WELFARE · RESTRICTED CASES</p><h2>{label(moduleSections.find(m => m.id === section)!)}</h2><p>Record and manage confidential welfare requests and cases.</p></div><span className="aasa-pill active">Connected</span></div><WelfareModule userId={account.id} /></>}
          {section === "complaints" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">COMPLAINTS · CONFIDENTIAL REVIEW</p><h2>{label(moduleSections.find(m => m.id === section)!)}</h2><p>Review confidential complaints and appeals separately from welfare support.</p></div><span className="aasa-pill active">Restricted access</span></div><ComplaintsModule userId={account.id} lang={lang} canReview={role === "super_admin" || account.permissions.includes("complaints.review") || account.permissions.includes("complaints.manage")} /></>}
          {section === "documents" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">DOCUMENTS · PRIVATE STORAGE</p><h2>{label(moduleSections.find(m => m.id === section)!)}</h2><p>Upload, securely open and archive official AASA documents.</p></div><span className="aasa-pill active">Connected</span></div><DocumentsModule userId={account.id} /></>}
          {section === "meetings" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">MEETINGS · EVENTS</p><h2>{label(moduleSections.find(m => m.id === section)!)}</h2><p>Schedule, track and close official association meetings and events.</p></div><span className="aasa-pill active">Connected</span></div><MeetingsModule userId={account.id} canManageMeetings={role === "super_admin" || account.permissions.includes("meetings.manage")} canManageEvents={role === "super_admin" || account.permissions.includes("events.manage")} canRecordAttendance={role === "super_admin" || account.permissions.includes("attendance.record") || account.permissions.includes("meetings.manage")} /></>}
          {section === "projects" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">PROJECTS · DEVELOPMENT · ACCOUNTABILITY</p><h2>{label(moduleSections.find(m => m.id === section)!)}</h2><p>Manage proposals, budgets, project teams, milestones, assigned tasks, risks and completion approvals.</p></div><span className="aasa-pill active">Connected</span></div><ProjectsModule userId={account.id} lang={lang} canManage={role === "super_admin" || account.permissions.includes("projects.manage")} canApprove={role === "super_admin" || account.permissions.includes("projects.approve")} canLinkDocs={role === "super_admin" || account.permissions.includes("documents.manage")} /></>}
          {section === "communications" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">COMMUNICATIONS · OFFICIAL MESSAGES</p><h2>{label(moduleSections.find(m => m.id === section)!)}</h2><p>Publish announcements to all active members, executive officers or a selected committee.</p></div><span className="aasa-pill active">In-app delivery</span></div><CommunicationsModule userId={account.id} lang={lang} /></>}
          {section === "finance" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">FINANCE · SEPARATION OF DUTIES</p><h2>{label(moduleSections.find(m => m.id === section)!)}</h2><p>Record financial activity and require independent review.</p></div><span className="aasa-pill active">Connected</span></div><FinanceModule userId={account.id} canRead={role === "super_admin" || account.permissions.includes("finance.records.read")} canCreate={role === "super_admin" || account.permissions.includes("finance.records.create")} canApprove={role === "super_admin" || account.permissions.includes("finance.transactions.approve")} canReconcile={role === "super_admin" || account.permissions.includes("finance.reconcile")} canAudit={role === "super_admin" || account.permissions.includes("finance.audit.read")} /></>}
          {section === "payments" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">PAYMENTS · RECEIPTS · MEMBER ACCOUNTABILITY</p><h2>{label(moduleSections.find(m => m.id === section)!)}</h2><p>Track member obligations, partial and full payments, and QR-verifiable receipts independently from the Finance Ledger and Dues & Contributions.</p></div><span className="aasa-pill active">Connected</span></div><PaymentsModule userId={account.id} lang={lang} canCreate={role === "super_admin" || account.permissions.includes("payments.create")} canManageObligations={role === "super_admin" || account.permissions.includes("payments.obligations.manage")} /></>}
          {section === "governance" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">GOVERNANCE · ACCOUNTABILITY</p><h2>{label(moduleSections.find(m => m.id === section)!)}</h2><p>Manage positions and committees without fabricated records.</p></div><span className="aasa-pill active">Connected</span></div><GovernanceModule userId={account.id} /></>}
          {section === "membership" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">MEMBERSHIP · VERIFIED RECORDS</p><h2>{label(moduleSections.find(m => m.id === section)!)}</h2><p>Member register, review status and accountable record updates.</p></div><span className="aasa-pill active">Connected</span></div><MembershipModule userId={account.id} /></>}
          {section === "id_center" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">IDENTITY · CARDS · VERIFICATION</p><h2>{label(moduleSections.find(m => m.id === section)!)}</h2><p>Centralised issue, print, reissue and revocation of official AASA membership identity cards.</p></div><span className="aasa-pill active">Connected</span></div><IDCenterModule lang={lang} canIssue={role === "super_admin" || account.permissions.includes("cards.issue")} canRevoke={role === "super_admin" || account.permissions.includes("cards.revoke")} /></>}
          {section === "administration" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">ACCESS CONTROL</p><h2>{copy.administration}</h2><p>Account controls are validated by database policies and trusted functions.</p></div></div><AdminAccountsPanel currentUserId={account.id} /></>}
          {section === "alumni" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">ALUMNI · MEMBER RELATIONS</p><h2>{label(moduleSections.find(m => m.id === section)!)}</h2><p>Maintain verified alumni profiles linked to the original AASA membership register.</p></div><span className="aasa-pill active">Permission controlled</span></div><AlumniModule userId={account.id} lang={lang} canManage={role === "super_admin" || account.permissions.includes("alumni.manage")} canLookupMembers={role === "super_admin" || account.permissions.includes("membership.read")} /></>}
          {section !== "overview" && section !== "administration" && moduleSections.find(m => m.id === section)?.state === "planned" && <><div className="aasa-page-heading"><div><p className="aasa-kicker">AASA MODULE</p><h2>{label(moduleSections.find(m => m.id === section)!)}</h2><p>{copy.comingText}</p></div><span className="aasa-status-planned">{copy.planned}</span></div><section className="aasa-panel aasa-coming-panel"><span className="aasa-coming-icon">{moduleSections.find(m => m.id === section)?.icon}</span><h3>{copy.coming}</h3><p>{copy.comingText}</p><button className="aasa-secondary" type="button" onClick={() => setSection("overview")}>← {copy.overview}</button></section></>}
        </div>
        <aside className="aasa-sidebar"><div className="aasa-sidebar-account"><span className="aasa-avatar">A</span><div><strong>{account.email}</strong><small>{roleLabel}</small></div></div><p className="aasa-nav-label">WORKSPACE</p><nav aria-label="AASA administration sections">{visibleSections.map(item => <button key={item.id} type="button" className={section === item.id ? "selected" : ""} onClick={() => setSection(item.id)}><span className="aasa-nav-icon">{item.icon}</span><span>{label(item)}</span>{item.state === "planned" && <i>•</i>}</button>)}</nav><div className="aasa-sidebar-foot"><span className="aasa-live-dot" /> {copy.status}: {account.status}</div></aside>
      </div>}</> : null}
      {notice && <p className="aasa-notice" role="status">{notice}</p>}{error && <p className="aasa-error" role="alert">{error}</p>}<footer>العلم نور · AASA · Secure · Accountable · Multilingual</footer>
    </section>
  </main>;
}