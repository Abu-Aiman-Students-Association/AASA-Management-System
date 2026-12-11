import { useEffect, useState } from "react";
import { copy } from "./PublicHome";
import "./public-home.css";

type Language = "en" | "ha" | "ar";

export default function PublicPolicies() {
  const params = new URLSearchParams(window.location.search);
  const [lang, setLang] = useState<Language>(() => {
    const requested = params.get("lang");
    const saved = window.localStorage.getItem("aasa-language");
    return (requested === "en" || requested === "ha" || requested === "ar" ? requested : saved === "en" || saved === "ha" || saved === "ar" ? saved : "ha") as Language;
  });
  useEffect(() => { window.localStorage.setItem("aasa-language", lang); }, [lang]);
  const t = copy[lang];
  const rtl = lang === "ar";
  const policies = [
    { n: "01", title: t.policy1, body: t.policy1P, icon: "♡" },
    { n: "02", title: t.policy2, body: t.policy2P, icon: "✧" },
    { n: "03", title: t.policy3, body: t.policy3P, icon: "✚" },
    { n: "04", title: t.policy4, body: t.policy4P, icon: "✦" },
    { n: "05", title: t.policy5, body: t.policy5P, icon: "◇" },
    { n: "06", title: t.policy6, body: t.policy6P, icon: "◎" }
  ];
  return <main className="aasa-v2 aasa-v2-policy-page" dir={rtl ? "rtl" : "ltr"}>
    <header className="aasa-v2-policy-page-header">
      <a href={`?lang=${lang}`}>← {lang === "ha" ? "Komawa shafin farko" : lang === "ar" ? "العودة إلى الرئيسية" : "Back to homepage"}</a>
      <div className="aasa-v2-languages" aria-label="Choose language">
        {(["en", "ha", "ar"] as const).map(value => <button key={value} type="button" onClick={() => setLang(value)} className={lang === value ? "active" : ""}>{value === "ar" ? "عربي" : value.toUpperCase()}</button>)}
      </div>
    </header>
    <div className="aasa-v2-container aasa-v2-policy-page-main">
      <div className="aasa-v2-policy-page-title">
        <span className="aasa-v2-label">{t.policyK}</span>
        <h1>{t.policyH}</h1>
        <p>{t.policyP}</p>
      </div>
      <div className="aasa-v2-policy-grid">
        {policies.map(item => <article key={item.n}>
          <div className="aasa-v2-policy-card-top"><span>{item.icon}</span><small>{item.n} / AASA POLICY</small></div>
          <h3>{item.title}</h3><p>{item.body}</p>
        </article>)}
      </div>
      <div className="aasa-v2-policy-note"><b>{t.policyNote}</b><p>{t.policyNoteP}</p></div>
    </div>
  </main>;
}
