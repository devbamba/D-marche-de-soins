import { useState } from "react";
import { supabase, supabaseConfigured } from "./lib/supabaseClient.js";
import { ThemeToggle } from "./ThemeToggle.jsx";

export function AuthScreen() {
  const [mode, setMode] = useState(() => new URLSearchParams(window.location.search).get("auth") === "signup" ? "signup" : "login");
  const [accountType, setAccountType] = useState("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const landingUrl = new URL(window.location.href);
  landingUrl.searchParams.delete("auth");
  landingUrl.searchParams.set("landing", "promo");
  landingUrl.hash = "";

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    if (!supabase) {
      setMessage("La connexion n’est pas configurée pour ce site. Contactez son administrateur.");
      return;
    }
    setLoading(true);
    try {
      const result = mode === "login"
        ? await supabase.auth.signInWithPassword({email, password})
        : await supabase.auth.signUp({
          email,
          password,
          options: {data: {requested_role: accountType}}
        });
      if (result.error) throw result.error;
      if (mode === "signup" && !result.data.session) setMessage("Compte créé. Consultez votre e-mail pour confirmer votre adresse.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Impossible de se connecter.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="auth-page">
    <header className="auth-header">
      <a className="landing-brand" href={landingUrl.pathname + landingUrl.search} aria-label="Retour à l’accueil">
        <img src="./icon-192.png" alt=""/>
      </a>
      <ThemeToggle />
    </header>
    <section className="auth-hero">
      <div className="auth-copy">
        <p className="landing-eyebrow"><span/> Un outil pratique pour les étudiants en soins infirmiers</p>
        <h1>Construisez votre démarche de soins, <span>étape par étape.</span></h1>
        <p className="landing-description">Du recueil de données au plan de soins, retrouvez vos repères dans un espace clair, conçu pour vous accompagner dans votre travail.</p>
      </div>
      <div className="auth-visual">
        <img src="./nurse-consultation-tablet.png" alt="Infirmière consultante utilisant une tablette auprès d’un patient"/>
        <section className="auth-card" aria-labelledby="authTitle">
          <p className="workflow-kicker">Espace sécurisé</p>
          <div className="auth-account-switch" role="group" aria-label="Type de compte">
            <button type="button" className={accountType === "student" ? "is-active" : ""} aria-pressed={accountType === "student"} onClick={() => { setAccountType("student"); setMessage(""); }}>Étudiant</button>
            <button type="button" className={accountType === "supervisor" ? "is-active" : ""} aria-pressed={accountType === "supervisor"} onClick={() => { setAccountType("supervisor"); setMessage(""); }}>Encadreur</button>
          </div>
          <h2 id="authTitle">{mode === "login" ? "Se connecter" : "Créer un compte"} {accountType === "supervisor" ? "encadreur" : "étudiant"}</h2>
          <p className="auth-intro">Accédez à vos dossiers et à votre espace de suivi.</p>
          {!supabaseConfigured && <p className="auth-message" role="alert">La connexion n’est pas configurée pour cette publication. L’administrateur doit renseigner les paramètres Supabase dans GitHub Actions.</p>}
          <form onSubmit={submit}>
            <label htmlFor="authEmail">Adresse e-mail</label>
            <input id="authEmail" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required />
            <label htmlFor="authPassword">Mot de passe</label>
            <div className="auth-password-field">
              <input id="authPassword" type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength="6" value={password} onChange={event => setPassword(event.target.value)} required />
              <button
                type="button"
                className="auth-password-visibility"
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                aria-pressed={showPassword}
                title={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                onClick={() => setShowPassword(visible => !visible)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {showPassword
                    ? <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></>
                    : <><path d="M3 3l18 18"/><path d="M10.6 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a15.8 15.8 0 0 1-3 3.8M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7c1.6 0 3-.4 4.2-1"/></>}
                </svg>
              </button>
            </div>
            {message && <p className="auth-message" role="status">{message}</p>}
            <button type="submit" className="btn" disabled={loading || !supabaseConfigured}>{loading ? "Chargement…" : mode === "login" ? "Se connecter" : `Créer mon compte ${accountType === "supervisor" ? "encadreur" : "étudiant"}`}</button>
          </form>
          <button type="button" className="auth-switch" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setMessage(""); }}>
            {mode === "login"
              ? accountType === "student" ? "Pas de compte ? Créer un compte" : "Pas de compte encadreur ? Créer un compte encadreur"
              : "Déjà un compte ? Se connecter"}
          </button>
        </section>
      </div>
    </section>
  </main>;
}
