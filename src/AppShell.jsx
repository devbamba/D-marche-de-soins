import { useEffect, useRef, useState } from "react";
import { LandingPage } from "./LandingPage.jsx";
import { RecordsList, TrashPanel } from "./RecordsList.jsx";
import { AuthScreen } from "./AuthScreen.jsx";
import { AdminPanel } from "./AdminPanel.jsx";
import { PedagogicalLibrary } from "./PedagogicalLibrary.jsx";
import { Dashboard } from "./Dashboard.jsx";
import { supabase, supabaseConfigured } from "./lib/supabaseClient.js";
import { Icon } from "./Icon.jsx";
import { ThemeToggle } from "./ThemeToggle.jsx";

const onboardingSteps = [
  {
    title: "Recueillir les données",
    description: "Rassemblez les informations générales et explorez les besoins fondamentaux de la personne."
  },
  {
    title: "Analyser la situation",
    description: "Repérez les besoins perturbés et reliez les signes observés aux problèmes et à leurs causes."
  },
  {
    title: "Planifier les soins",
    description: "Définissez des objectifs adaptés et les interventions qui permettront de les atteindre."
  },
  {
    title: "Finaliser le dossier",
    description: "Relisez votre démarche, enregistrez le dossier et préparez-le pour l’impression ou l’export."
  }
];

const roleLabels = { student: "Étudiant", supervisor: "Encadreur", admin: "Administrateur" };

export function AppShell({ onReady }) {
  const params = new URLSearchParams(window.location.search);
  const authRequested = params.has("auth");
  const isGitHubPages = import.meta.env.PROD && window.location.hostname.endsWith(".github.io");
  const publicLanding = params.get("landing") === "promo" || (isGitHubPages && !params.has("auth"));
  const [view, setView] = useState("landing");
  const [supervisorMode, setSupervisorMode] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(null);
  const [onboardingError, setOnboardingError] = useState("");
  const [authReady, setAuthReady] = useState(!supabaseConfigured);
  const [session, setSession] = useState(null);
  const [role, setRole] = useState("student");
  const lastUserId = useRef(undefined);
  const userId = session?.user?.id ?? null;

  /* Chaque rôle a sa propre page d’accueil : l’encadreur n’accède jamais à la démarche de l’étudiant, ni l’étudiant à l’administration. */
  const currentView = role === "supervisor" ? "records" : role === "admin" ? "admin" : view;
  const supervisorView = supervisorMode || role === "supervisor";

  useEffect(() => {
    if (publicLanding || !supabaseConfigured) return;
    let mounted = true;
    async function loadSession(nextSession) {
      if (!mounted) return;
      const nextId = nextSession?.user?.id ?? null;
      if (nextId === lastUserId.current) {
        /* Même compte (renouvellement du jeton, retour sur l’onglet) : on ne recharge pas l’application. */
        setSession(nextSession);
        return;
      }
      lastUserId.current = nextId;
      setAuthReady(false);
      setSession(nextSession);
      setView("landing");
      setSupervisorMode(false);
      if (nextSession) {
        const {data: profile} = await supabase.from("profiles").select("role").eq("id", nextId).maybeSingle();
        if (mounted) setRole(["supervisor", "admin"].includes(profile?.role) ? profile.role : "student");
      } else if (mounted) {
        setRole("student");
      }
      if (mounted) setAuthReady(true);
    }
    supabase.auth.getSession().then(({data}) => loadSession(data.session));
    const {data: subscription} = supabase.auth.onAuthStateChange((_event, nextSession) => { loadSession(nextSession); });
    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [publicLanding]);

  useEffect(() => {
    if (publicLanding || !authReady || (supabaseConfigured && !userId)) return;
    const handleViewChange = event => {
      const next = event.detail.view;
      if (role === "supervisor" && next !== "records") return;
      if (role === "admin" && next !== "admin") return;
      if (role === "student" && next === "admin") return;
      setView(next);
    };
    const handleSupervisorMode = event => setSupervisorMode(Boolean(event.detail?.enabled));
    window.addEventListener("demarche:view", handleViewChange);
    window.addEventListener("demarche:supervisor-mode", handleSupervisorMode);
    onReady({role, userId});
    return () => {
      window.removeEventListener("demarche:view", handleViewChange);
      window.removeEventListener("demarche:supervisor-mode", handleSupervisorMode);
    };
  }, [onReady, publicLanding, authReady, userId, role]);

  useEffect(() => {
    if (currentView === "records") document.querySelector("#recordsHeading")?.focus();
  }, [currentView]);

  useEffect(() => {
    if (onboardingStep === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [onboardingStep]);

  useEffect(() => {
    if (publicLanding || !authReady || role !== "student" || !window.matchMedia("(max-width: 650px)").matches) return;
    try {
      if (localStorage.getItem("demarcheSoins.onboarding.v1") !== "completed") {
        setOnboardingStep(0);
      }
    } catch (error) {
      setOnboardingError(`La présentation est disponible, mais sa préférence ne peut pas être lue : ${error instanceof Error ? error.message : "stockage indisponible"}`);
      setOnboardingStep(0);
    }
  }, [publicLanding, authReady, role]);

  function finishOnboarding() {
    try {
      localStorage.setItem("demarcheSoins.onboarding.v1", "completed");
    } catch (error) {
      const status = document.querySelector("#status");
      if (status) {
        status.textContent = `La présentation est terminée, mais ce choix ne peut pas être enregistré : ${error instanceof Error ? error.message : "stockage indisponible"}`;
      }
    }
    setOnboardingStep(null);
    setView("dashboard");
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function continueOnboarding() {
    if (onboardingStep === null) return;
    if (onboardingStep < onboardingSteps.length - 1) {
      setOnboardingStep(onboardingStep + 1);
      return;
    }
    finishOnboarding();
  }

  if (publicLanding) {
    return <LandingPage publicOnly />;
  }

  if (supabaseConfigured && !authReady) return <main className="auth-loading">Chargement de votre espace…</main>;
  if ((authRequested || supabaseConfigured) && !session) return <AuthScreen />;

  const displayName = session?.user?.user_metadata?.first_name
    || session?.user?.user_metadata?.given_name
    || session?.user?.user_metadata?.full_name
    || session?.user?.email?.split("@")[0]
    || "Utilisateur";
  const userInitial = displayName.trim().charAt(0).toUpperCase() || "U";
const formActive = !["landing", "records", "admin", "library", "dashboard", "profile"].includes(currentView);

return (
  <>
    {role === "student" && <LandingPage hidden={currentView !== "landing"} />}
    <div className={`wrap app-view${currentView === "landing" ? " hidden" : ""}`} id="appView">
      <header className="top">
        <div className="app-brand">
          {role === "student" ? (
            <button type="button" className="app-logo-link" id="backHome" aria-label="Retour à la page d’accueil">
              <img className="app-logo" src="./icon-192.png" alt=""/>
            </button>
          ) : (
            <img className="app-logo" src="./icon-192.png" alt="Démarche de Soins"/>
          )}
          <div>
            <h1 className="sr-only">Démarche de Soins</h1>
          </div>
        </div>
        <button type="button" className="account-trigger" id="accountTrigger" aria-expanded="false" aria-controls="nav" aria-label="Ouvrir le menu du compte">
          <span className="account-avatar" aria-hidden="true">{userInitial}</span>
          <span className="account-arrow" aria-hidden="true" />
        </button>
        {role === "student" && <ThemeToggle className="app-theme-toggle" />}
        <nav id="nav" className="nav hidden" aria-label="Navigation principale"/>
      </header>
      {role === "student" && (
        <nav className="app-side" aria-label="Navigation">
          <button type="button" data-view="dashboard" aria-current={currentView === "dashboard" ? "page" : undefined}>
            <Icon name="dashboard" size={18} /><span>Tableau</span>
          </button>
          <button type="button" data-view="app" aria-current={formActive ? "page" : undefined}>
            <Icon name="arrow" size={18} /><span>Démarche</span>
          </button>
          <button type="button" data-view="records" aria-current={currentView === "records" ? "page" : undefined}>
            <Icon name="folder" size={18} /><span>Travaux</span>
          </button>
          <button type="button" data-view="library" aria-current={currentView === "library" ? "page" : undefined}>
            <Icon name="library" size={18} /><span>Ressources</span>
          </button>
        </nav>
      )}
      <div className="app-main">
        <button type="button" className="btn alt install-app hidden" id="installApp">Installer l’application</button>
        <div className={currentView === "records" ? "" : "hidden"}><TrashPanel/></div>
        <section id="recordsPanel" className={`records-panel${currentView === "records" ? "" : " hidden"}`} aria-labelledby="recordsHeading">
          <div className="records-heading">
            <h2 id="recordsHeading" tabIndex="-1">{supervisorView ? "Espace encadreur" : "Mes travaux"}</h2>
            {!supervisorView && <button type="button" className="btn alt" id="backToForm">Retour à la démarche</button>}
          </div>
          {!supervisorView && <>
            <div className="records-actions">
              <button type="button" className="btn alt" id="newRecord">Nouveau dossier</button>
              <button type="button" className="btn alt" id="importRecords">Restaurer</button>
              <input type="file" id="importFile" accept=".json,application/json" className="hidden" aria-label="Choisir un fichier de sauvegarde"/>
            </div>
            <p className="demo-warning compact">Stockage local à ce navigateur : les dossiers ne sont pas synchronisés entre appareils et peuvent être effacés en supprimant les données du navigateur.</p>
          </>}
          <section className="review-workflow hidden" aria-labelledby="reviewWorkflowTitle">
            <div className="review-workflow-heading">
              <div>
                <p className="workflow-kicker">Suivi pédagogique</p>
                <h3 id="reviewWorkflowTitle">Parcours de validation avec l’encadreur</h3>
              </div>
              <span className="workflow-hint">Les dossiers avancent dans cet ordre</span>
            </div>
            <ol className="review-workflow-steps">
              <li><span>1</span><strong>Brouillon</strong><small>L’étudiant remplit son travail</small></li>
              <li><span>2</span><strong>Soumis</strong><small>L’encadreur peut le consulter</small></li>
              <li><span>3</span><strong>Correction</strong><small>L’encadreur demande des modifications</small></li>
              <li><span>4</span><strong>Validé</strong><small>Le travail est accepté</small></li>
            </ol>
          </section>
          <div id="recordsList"><RecordsList supervisorView={supervisorView}/></div>
        </section>
        {role === "admin" && <div className={currentView === "admin" ? "" : "hidden"}><AdminPanel/></div>}
        <div className={currentView === "library" ? "" : "hidden"}>
          <PedagogicalLibrary/>
        </div>
        <div className={currentView === "dashboard" ? "" : "hidden"}>
          <Dashboard/>
        </div>
        <div className={currentView === "profile" ? "" : "hidden"}>
          <section className="profile-panel" aria-labelledby="profileHeading">
            <h2 id="profileHeading">Mon profil</h2>
            <div className="profile-card">
              <span className="profile-large-avatar" aria-hidden="true">{userInitial}</span>
              <div><strong>{displayName}</strong><span>{session?.user?.email || ""}</span><small>{roleLabels[role]}</small></div>
            </div>
          </section>
        </div>
        <div id="msg" className="msg" role="alert"/>
        <div id="status" className="status" role="status"/>
        <div id="form" className={currentView === "records" || currentView === "admin" || currentView === "library" || currentView === "dashboard" || currentView === "profile" ? "hidden" : ""}/>
        <pre id="out" className="hidden"/>
        <section id="pdfPreview" className="pdf-preview hidden" aria-labelledby="pdfPreviewHeading">
          <div className="pdf-preview-toolbar">
            <div>
              <h2 id="pdfPreviewHeading">Aperçu du dossier</h2>
              <p>Relisez le document ci-dessous. Choisissez ensuite de l’enregistrer en PDF, de l’imprimer ou de fermer l’aperçu.</p>
            </div>
            <div className="pdf-preview-actions">
              <button type="button" className="btn alt" id="closePreview">Fermer sans imprimer</button>
              <button type="button" className="btn alt" id="printPreview">Imprimer</button>
              <button type="button" className="btn" id="savePreviewPdf">Enregistrer en PDF</button>
            </div>
            <p className="pdf-save-hint">Après avoir choisi « Enregistrer en PDF », sélectionnez cette option comme destination dans la fenêtre du navigateur, puis enregistrez le fichier sur votre appareil.</p>
          </div>
          <article id="printReport" className="print-report" aria-label="Dossier patient à imprimer"/>
        </section>
      </div>
    </div>
    {onboardingStep !== null && (
      <div className="onboarding-backdrop">
        <section className="onboarding-card" role="dialog" aria-modal="true" aria-labelledby="onboardingTitle" aria-describedby="onboardingDescription">
          <header className="onboarding-brand">
            <img src="./icon-192.png" alt="Démarche de Soins"/>
          </header>
          <p className="onboarding-count" aria-live="polite">Étape {onboardingStep + 1} sur {onboardingSteps.length}</p>
          <div className="onboarding-progress" aria-hidden="true">
            {onboardingSteps.map((step, index) => (
              <span key={step.title} className={index <= onboardingStep ? "is-current" : ""}/>
            ))}
          </div>
          <p className="onboarding-eyebrow">Votre parcours de soins</p>
          <h2 id="onboardingTitle" tabIndex="-1" autoFocus>{onboardingSteps[onboardingStep].title}</h2>
          <p className="onboarding-description" id="onboardingDescription">{onboardingSteps[onboardingStep].description}</p>
          <p className="onboarding-notice">Utilisez uniquement des situations fictives. Les dossiers restent enregistrés sur cet appareil.</p>
          {onboardingError && <p className="onboarding-error" role="alert">{onboardingError}</p>}
          <div className="onboarding-actions">
            <button type="button" className="btn" onClick={continueOnboarding}>Continuer</button>
            <button type="button" className="onboarding-skip" onClick={finishOnboarding}>Passer</button>
          </div>
        </section>
      </div>
    )}
  </>
);
}
