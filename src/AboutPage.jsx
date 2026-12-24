import { ThemeToggle } from "./ThemeToggle.jsx";

const journey = [
  {
    number: "01",
    title: "Recueillir les données",
    description: "Rassemblez les renseignements, observations et éléments utiles autour de la situation, dont les 14 besoins fondamentaux.",
    icon: <><circle cx="10" cy="8" r="3"/><path d="M4 19a6 6 0 0 1 12 0M17 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 3 5"/></>,
  },
  {
    number: "02",
    title: "Analyser la situation",
    description: "Organisez les données, repérez les besoins non satisfaits et construisez vos liens de raisonnement clinique.",
    icon: <><circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M8 7h6a4 4 0 0 1 4 4v1m-8 1v1a4 4 0 0 0 4 4"/></>,
  },
  {
    number: "03",
    title: "Planifier les soins",
    description: "Reliez les besoins retenus à des objectifs, des interventions et des éléments de suivi à préciser.",
    icon: <><path d="M12 3 20 6v6c0 5-3.3 8-8 10-4.7-2-8-5-8-10V6z"/><path d="m8 12 2.5 2.5L16 9"/></>,
  },
  {
    number: "04",
    title: "Relire et partager",
    description: "Vérifiez la structure de votre dossier, puis enregistrez-le ou préparez une version imprimable à relire avec votre encadreur.",
    icon: <><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/><path d="m16 17 2 2 4-5"/></>,
  },
];

const tools = [
  {
    eyebrow: "S’organiser",
    title: "Un tableau de bord clair",
    description: "Suivez l’avancement du recueil, de l’analyse et de la planification, puis reprenez votre travail là où vous l’avez laissé.",
    icon: <><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 15v-3m5 3V8m5 7v-5"/></>,
  },
  {
    eyebrow: "Retrouver",
    title: "Des dossiers à portée de main",
    description: "Créez et consultez vos travaux. Selon votre configuration, vous pouvez les sauvegarder localement, les exporter et les imprimer en PDF.",
    icon: <><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 10h18"/></>,
  },
  {
    eyebrow: "Apprendre",
    title: "Des repères pour progresser",
    description: "Explorez des exemples pédagogiques fictifs et recevez des indications de structure pour repérer les points à relire.",
    icon: <><path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H20v17H7.5A3.5 3.5 0 0 0 4 22z"/><path d="M4 5.5V22m4-15h8m-8 4h8"/></>,
  },
];

function LineIcon({ children }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export function AboutPage({ homePath, loginPath, signupPath }) {
  return (
    <div className="about-page">
      <header className="about-header">
        <a className="about-brand" href={homePath} aria-label="Démarche de Soins, accueil">
          <img src="./icon-192.png" alt=""/>
          <span>Démarche de Soins</span>
        </a>
        <nav className="about-nav" aria-label="Navigation principale">
          <a href={homePath}>Accueil</a>
          <a href={loginPath}>Se connecter</a>
          <ThemeToggle />
        </nav>
      </header>

      <main>
        <section className="about-hero">
          <div className="about-hero-copy">
            <p className="landing-eyebrow"><span/> À propos de la plateforme</p>
            <h1>De l’observation à un plan de soins <span>structuré.</span></h1>
            <p className="about-lead">
              Démarche de Soins est un outil pédagogique conçu pour aider les étudiants en sciences infirmières
              à organiser leur réflexion, étape par étape, et à rendre leur travail plus lisible.
            </p>
            <div className="about-actions">
              <a className="btn landing-primary" href={signupPath}>Découvrir l’application <span aria-hidden="true">→</span></a>
              <a className="about-secondary" href="#demarche">Voir comment ça marche</a>
            </div>
          </div>
          <div className="about-hero-art">
            <img src="./nurse-consultation-tablet.png" alt="Professionnelle de santé utilisant une tablette auprès d’un patient"/>
            <div className="about-progress-card">
              <span className="about-progress-icon"><LineIcon><path d="M4 18V9m5 9V5m5 13v-7m5 7V3"/><path d="m3 6 5-3 5 2 7-4"/></LineIcon></span>
              <span><small>Votre démarche</small><strong>Avancez à votre rythme</strong></span>
              <span className="about-progress-check" aria-hidden="true">✓</span>
            </div>
            <div className="about-art-label"><span/> Un parcours guidé, du recueil au suivi</div>
          </div>
        </section>

        <section className="about-section about-workflow" id="demarche" aria-labelledby="aboutWorkflowTitle">
          <div className="about-section-heading">
            <p className="landing-eyebrow">Un cheminement progressif</p>
            <h2 id="aboutWorkflowTitle">Les grandes étapes de votre démarche</h2>
            <p>Chaque partie vous aide à structurer votre dossier sans perdre de vue le raisonnement qui le relie.</p>
          </div>
          <div className="about-journey-grid">
            {journey.map(item => (
              <article className="about-journey-card" key={item.number}>
                <div className="about-journey-card-top">
                  <span className="about-icon"><LineIcon>{item.icon}</LineIcon></span>
                  <span className="about-number">{item.number}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="about-section about-tools" aria-labelledby="aboutToolsTitle">
          <div className="about-section-heading">
            <p className="landing-eyebrow">Un espace de travail pensé pour apprendre</p>
            <h2 id="aboutToolsTitle">Des outils utiles à chaque moment</h2>
          </div>
          <div className="about-tools-grid">
            {tools.map(item => (
              <article className="about-tool-card" key={item.title}>
                <span className="about-icon"><LineIcon>{item.icon}</LineIcon></span>
                <p className="about-tool-eyebrow">{item.eyebrow}</p>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="about-roles" aria-labelledby="aboutRolesTitle">
          <div className="about-roles-intro">
            <p className="landing-eyebrow">Un travail accompagné</p>
            <h2 id="aboutRolesTitle">Étudiants et encadreurs avancent ensemble</h2>
            <p>L’application facilite la préparation et la relecture des travaux dans un cadre pédagogique.</p>
          </div>
          <div className="about-role-card">
            <span className="about-role-tag">Espace étudiant</span>
            <h3>Construire et suivre son travail</h3>
            <p>Complétez les différentes parties, suivez votre progression et préparez votre dossier pour la relecture.</p>
          </div>
          <div className="about-role-card">
            <span className="about-role-tag about-role-tag-alt">Espace encadreur</span>
            <h3>Relire et accompagner</h3>
            <p>Consultez les travaux transmis et formulez des retours pour guider l’étudiant dans ses apprentissages.</p>
          </div>
        </section>

        <aside className="about-notice">
          <span className="about-notice-mark" aria-hidden="true">i</span>
          <p><strong>Un support pédagogique, pas un outil de décision clinique.</strong> Les contenus et exemples doivent être vérifiés avec l’encadreur. Utilisez uniquement des situations fictives et n’y saisissez pas de données personnelles ou médicales réelles.</p>
        </aside>

        <section className="about-cta" aria-labelledby="aboutCtaTitle">
          <div>
            <p className="landing-eyebrow">Prêt à commencer ?</p>
            <h2 id="aboutCtaTitle">Faites avancer votre démarche, une étape à la fois.</h2>
          </div>
          <a className="btn landing-primary" href={signupPath}>Créer un compte <span aria-hidden="true">→</span></a>
        </section>
      </main>
      <footer className="about-footer">
        <a href={homePath}>← Retour à l’accueil</a>
        <span>© {new Date().getFullYear()} Démarche de Soins</span>
      </footer>
    </div>
  );
}
