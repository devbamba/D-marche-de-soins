import { useState } from "react";
import { supabase } from "./lib/supabaseClient.js";

export function AuthScreen() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      const result = mode === "login"
        ? await supabase.auth.signInWithPassword({email, password})
        : await supabase.auth.signUp({email, password});
      if (result.error) throw result.error;
      if (mode === "signup" && !result.data.session) setMessage("Compte créé. Consultez votre e-mail pour confirmer votre adresse.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Impossible de se connecter.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="auth-screen">
    <section className="auth-card" aria-labelledby="authTitle">
      <img className="auth-logo" src="./icon-192.png" alt="Démarche de Soins" />
      <p className="workflow-kicker">Espace sécurisé</p>
      <h1 id="authTitle">{mode === "login" ? "Se connecter" : "Créer un compte"}</h1>
      <p className="auth-intro">Accédez à vos dossiers et à votre espace de suivi.</p>
      <form onSubmit={submit}>
        <label htmlFor="authEmail">Adresse e-mail</label>
        <input id="authEmail" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required />
        <label htmlFor="authPassword">Mot de passe</label>
        <input id="authPassword" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength="6" value={password} onChange={event => setPassword(event.target.value)} required />
        {message && <p className="auth-message" role="status">{message}</p>}
        <button type="submit" className="btn" disabled={loading}>{loading ? "Chargement…" : mode === "login" ? "Se connecter" : "Créer mon compte"}</button>
      </form>
      <button type="button" className="auth-switch" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setMessage(""); }}>
        {mode === "login" ? "Créer un compte étudiant" : "J’ai déjà un compte"}
      </button>
    </section>
  </main>;
}
