import { useState, type FormEvent } from "react";
import { supabase } from "./lib/supabase";

const OLD_EMAIL = "aimanossaas@gmail.com";
const NEW_EMAIL = "alimusagalamaji87@gmail.com";

export default function PresidentEmailChange() {
  const [code, setCode] = useState("");
  const [verified, setVerified] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function sendCode(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const result = await supabase.auth.signInWithOtp({ email: OLD_EMAIL, options: { shouldCreateUser: false } });
    if (result.error) setError(result.error.message);
    else { setSent(true); setMessage("An OTP code has been sent to the current President email."); }
    setBusy(false);
  }

  async function verify(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const result = await supabase.auth.verifyOtp({ email: OLD_EMAIL, token: code, type: "email" });
    if (result.error) { setError(result.error.message); setBusy(false); return; }
    const user = await supabase.auth.getUser();
    if (user.error || user.data.user?.email?.toLowerCase() !== OLD_EMAIL) {
      await supabase.auth.signOut();
      setError("The signed-in account does not match the current President email.");
    } else {
      setVerified(true);
      setMessage("Current President account verified. You may request the email change.");
    }
    setBusy(false);
  }

  async function changeEmail(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const user = await supabase.auth.getUser();
    if (user.error || user.data.user?.email?.toLowerCase() !== OLD_EMAIL) {
      setError("Please verify the current President account first.");
      setBusy(false); return;
    }
    const emailRedirectTo = `${window.location.origin}${window.location.pathname}?president-email-update=1`;
    const result = await supabase.auth.updateUser({ email: NEW_EMAIL }, { emailRedirectTo });
    if (result.error) setError(result.error.message);
    else setMessage("Email-change request submitted. Open the confirmation email sent to the new address to finish. Existing account roles and membership are unchanged.");
    setBusy(false);
  }

  return <main className="aasa-admin"><section className="aasa-content">
    <p className="aasa-kicker">AASA · SECURE ACCOUNT RECOVERY</p>
    <h1>President account email update</h1>
    <p>Verify the current email first. The change is completed only after Supabase email confirmation.</p>
    <form className="aasa-panel aasa-login" style={{ width: "100%", maxWidth: 520, boxSizing: "border-box", marginInline: "auto", padding: "clamp(16px, 4vw, 28px)", overflow: "hidden" }} onSubmit={verified ? changeEmail : sent ? verify : sendCode}>
      <label style={{ display: "block", marginBottom: 8 }}>Current email</label><input style={{ display: "block", width: "100%", maxWidth: "100%", minWidth: 0, boxSizing: "border-box", marginBottom: 16 }} type="email" value={OLD_EMAIL} readOnly />
      {!verified && sent && <><label>8-digit verification code</label><input value={code} onChange={e => setCode(e.target.value.replace(/\D/g,"").slice(0,8))} inputMode="numeric" autoComplete="one-time-code" required /></>}
      {verified && <><label style={{ display: "block", marginBottom: 8 }}>New email</label><input style={{ display: "block", width: "100%", maxWidth: "100%", minWidth: 0, boxSizing: "border-box", marginBottom: 16 }} type="email" value={NEW_EMAIL} readOnly /></>}
      <button className="aasa-primary" style={{ display: "block", width: "100%", maxWidth: "100%", boxSizing: "border-box", whiteSpace: "normal", overflowWrap: "anywhere", marginTop: 8 }} disabled={busy || (!verified && sent && code.length !== 8)}>{busy ? "Please wait…" : verified ? "Request email change" : sent ? "Verify current account" : "Send code to current email"}</button>
      {message && <p className="aasa-notice" role="status">{message}</p>}
      {error && <p className="aasa-error" role="alert">{error}</p>}
      <a className="aasa-link" style={{ display: "inline-block", marginTop: 18, maxWidth: "100%", overflowWrap: "anywhere" }} href="./">Back to AASA</a>
    </form>
  </section></main>;
}
