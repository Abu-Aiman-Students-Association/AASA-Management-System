import { useEffect, useState } from "react";
import AdminDashboard from "./AdminDashboard";
import PublicHome from "./PublicHome";
import PublicPolicies from "./PublicPolicies";
import MemberLogin from "./MemberLogin";
import MemberDashboard from "./MemberDashboard";
import PresidentDashboard from "./PresidentDashboard";
import VerifyMemberCard from "./VerifyMemberCard";
import PublicMemberRegistration from "./PublicMemberRegistration";
import PresidentEmailChange from "./PresidentEmailChange";
import { supabase } from "./lib/supabase";
import "./aasa-dashboard.css";
import "./super-admin-login-redesign.css";
import "./super-admin-reference-layout.css";

type Route = "loading" | "choose" | "admin" | "member_login" | "member" | "president";
type AdminAccessMode = "super_admin" | "association_admin";

export default function App() {
  const params = new URLSearchParams(window.location.search);
  if (params.has("policies")) return <PublicPolicies />;
  if (params.has("register")) return <PublicMemberRegistration />;
  if (params.has("president-email-update")) return <PresidentEmailChange />;
  const requestedPortal = params.get("portal");
  const initialMode: AdminAccessMode = requestedPortal === "super-admin" ? "super_admin" : "association_admin";
  const [route, setRoute] = useState<Route>("loading");
  const [adminMode, setAdminMode] = useState<AdminAccessMode>(initialMode);

  useEffect(() => {
    if (params.has("verify")) return;
    let alive = true;
    async function resolveAccount(session: Awaited<ReturnType<typeof supabase.auth.getSession>>["data"]["session"]) {
      if (!alive) return;
      if (!session?.user) {
        if (requestedPortal === "member" || requestedPortal === "president") { setRoute("member_login"); }
        else if (params.has("portal")) {
          setAdminMode(params.get("portal") === "super-admin" ? "super_admin" : "association_admin");
          setRoute("admin");
        } else {
          setRoute("choose");
        }
        return;
      }
      setRoute("loading");
      const userId = session.user.id;
      // Honour an explicitly selected Member Portal before considering administrator roles.
      // Some association officers may also be active members; portal selection must remain distinct.
      if (requestedPortal === "member") {
        try {
          const { data: member, error } = await supabase.from("aasa_members").select("id")
            .eq("auth_user_id", userId).eq("status", "active").maybeSingle();
          if (!error && member) { if (alive) setRoute("member"); return; }
        } catch {
          // Fail closed to the member sign-in screen when membership cannot be confirmed.
        }
        if (alive) setRoute("member_login");
        return;
      }
      try {
        const [{ data: profile }, { data: roleRows }] = await Promise.all([
          supabase.from("profiles").select("account_status").eq("user_id", userId).maybeSingle(),
          supabase.from("user_roles").select("role_id,roles(role_key),expires_at").eq("user_id", userId).is("revoked_at", null)
        ]);
        const now = Date.now();
        const activeRoleKeys = (roleRows ?? []).filter((row: any) => !row.expires_at || Date.parse(row.expires_at) > now)
          .map((row: any) => row.roles?.role_key).filter((key: unknown): key is string => typeof key === "string");
        const hasAdminPortalRole = profile?.account_status === "active" &&
          activeRoleKeys.some((key: string) => key === "super_admin" || key === "platform_admin" || key === "association_admin");
        if (hasAdminPortalRole) {
          // The database role is authoritative. A stale/wrong portal URL must never
          // force an administrator into the wrong workspace.
          const mode: AdminAccessMode = activeRoleKeys.includes("super_admin") || activeRoleKeys.includes("platform_admin")
            ? "super_admin" : "association_admin";
          if (alive) { setAdminMode(mode); setRoute("admin"); }
          return;
        }
        if (profile?.account_status === "active" && activeRoleKeys.includes("president")) {
          const { data: presidentMember, error: presidentMemberError } = await supabase.from("aasa_members").select("id")
            .eq("auth_user_id", userId).eq("status", "active").maybeSingle();
          if (!presidentMemberError && presidentMember) { if (alive) setRoute("president"); return; }
        }
      } catch {
        // A member must never gain administrator access from a failed role lookup.
      }
      try {
        const { data: member, error } = await supabase.from("aasa_members").select("id")
          .eq("auth_user_id", userId).eq("status", "active").maybeSingle();
        if (!error && member) { if (alive) setRoute("member"); return; }
      } catch {
        // Fall through to the locked administrator sign-in screen.
      }
      if (alive) {
        setAdminMode(initialMode);
        setRoute(requestedPortal === "member" ? "member_login" : params.has("portal") ? "admin" : "choose");
      }
    }

    // Ignore Supabase's initial cached-session event until the role check below completes.
    // This prevents the auth listener racing the Super Admin sign-out guard.
    let bootstrapComplete = false;
    let requiresExplicitSignIn = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!bootstrapComplete) return;
      if (requiresExplicitSignIn && event !== "SIGNED_IN") return;
      if (event === "SIGNED_IN") requiresExplicitSignIn = false;
      window.setTimeout(() => { void resolveAccount(session); }, 0);
    });
    supabase.auth.getSession().then(async ({ data, error }) => {
      if (error) {
        if (alive) setRoute(requestedPortal === "member" ? "member_login" : params.has("portal") ? "admin" : "choose");
        bootstrapComplete = true;
        return;
      }
      // Do not silently restore a remembered Super Admin session after a fresh page load.
      // The administrator must explicitly authenticate again with email OTP or a registered passkey.
      if (data.session?.user) {
        const { data: roleRows, error: roleError } = await supabase.from("user_roles")
          .select("roles(role_key),expires_at").eq("user_id", data.session.user.id).is("revoked_at", null);
        if (roleError) {
          // Fail closed: wait for an explicit OTP or passkey sign-in before accepting any cached session.
          requiresExplicitSignIn = true;
          if (alive) setRoute(requestedPortal === "member" ? "member_login" : params.has("portal") ? "admin" : "choose");
          bootstrapComplete = true;
          return;
        }
        const now = Date.now();
        const activeRoleKeys = (roleRows ?? [])
          .filter((row: any) => !row.expires_at || Date.parse(row.expires_at) > now)
          .map((row: any) => row.roles?.role_key);
        if (activeRoleKeys.some((key: unknown) => key === "super_admin" || key === "platform_admin")) {
          // Require fresh explicit authentication; local scope does not revoke other devices.
          requiresExplicitSignIn = true;
          await supabase.auth.signOut({ scope: "local" });
          if (alive) setRoute(requestedPortal === "super-admin" ? "admin" : "choose");
          bootstrapComplete = true;
          return;
        }
      }
      bootstrapComplete = true;
      void resolveAccount(data.session);
    }).catch(() => {
      if (alive) setRoute(requestedPortal === "member" ? "member_login" : params.has("portal") ? "admin" : "choose");
      bootstrapComplete = true;
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  if (params.has("verify")) return <VerifyMemberCard token={params.get("verify") || ""} />;
  if (route === "loading") return <main className="aasa-admin"><section className="aasa-content"><p className="aasa-kicker">AASA · SECURE ACCESS</p><h1>Checking your account…</h1></section></main>;
  if (route === "choose") return <PublicHome />;
  if (route === "member_login") return <MemberLogin />;
  if (route === "president") return <PresidentDashboard />;
  return route === "member" ? <MemberDashboard /> : <AdminDashboard accessMode={adminMode} />;
}
