import { useEffect } from "react";
import { ThemeToggle } from "./ThemeToggle.jsx";

export function LandingPage({ hidden = false, publicOnly = false }) {
  const appUrl = new URL(window.location.href);
  appUrl.searchParams.delete("landing");
  appUrl.hash = "";
  const appPath = `${appUrl.pathname}${appUrl.search}`;

  useEffect(() => {
    const elements = document.querySelectorAll("#landingPage .scroll-reveal");
    if (!("IntersectionObserver" in window)) {
      elements.forEach(element => element.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

    elements.forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div className={`landing-page${hidden ? " hidden" : ""}`} id="landingPage">
      <header className="landing-header">
        <a className="landing-brand" href="#accueil" aria-label="Accueil">
          <img src="./icon-192.png" alt=""/>
        </a>
        <ThemeToggle />
      </header>
      <main id="accueil">
        <section className="landing-hero">
          <div className="landing-copy">
            <p className="landing-eyebrow"><span/> Un outil pratique pour les étudiants en soins infirmiers</p>
            <h1>Construisez votre démarche de soins, <span>étape par étape.</span></h1>
            <p className="landing-description">Du recueil de données au plan de soins, retrouvez vos repères dans un espace clair, conçu pour vous accompagner dans votre travail.</p>
            <div className="landing-actions">
              {publicOnly
                ? <a className="btn landing-primary" href={appPath}>Commencer <span aria-hidden="true">→</span></a>
                : <button type="button" className="btn landing-primary" data-open-app>Commencer <span aria-hidden="true">→</span></button>}
            </div>
          </div>
          <div className="landing-hero-image">
            <img
              src="./nurse-consultation-tablet.png"
              alt="Infirmière consultante utilisant une tablette auprès d’un patient"
            />
          </div>
        </section>
        <section className="landing-features" id="fonctionnalites">
          <div className="features-heading scroll-reveal">
            <p className="landing-eyebrow">Un accompagnement structuré</p>
            <h2>Tout le parcours, au même endroit</h2>
            <p>Avancez à votre rythme et gardez une vue claire sur chaque partie de votre démarche.</p>
          </div>
          <div className="features-journey scroll-reveal">
            <svg className="journey-lines" viewBox="0 0 1000 518" preserveAspectRatio="none" aria-hidden="true">
              <line x1="90" y1="88" x2="270" y2="106"/>
              <line x1="910" y1="88" x2="730" y2="106"/>
              <line x1="90" y1="430" x2="270" y2="412"/>
              <line x1="910" y1="430" x2="730" y2="412"/>
            </svg>
            <figure className="features-visual">
              <img
                src="./parcours-soins-formation.png"
                alt="Professionnel en tenue infirmière utilisant une tablette, entouré d’icônes représentant les étapes du parcours de soins."
              />
            </figure>
            <article className="feature-card journey-step journey-step-one"><span className="feature-icon icon-teal" aria-hidden="true"><svg viewBox="0 0 32 32"><circle cx="13" cy="10" r="5"/><path d="M4.5 26v-2.2a8.5 8.5 0 0 1 17 0V26zM23 7.5a4.5 4.5 0 0 1 0 8.8M25 19a7 7 0 0 1 3 5.8V26h-4"/></svg></span><h3>Recueillir les données</h3><p>Organisez les renseignements du patient et explorez les 14 besoins fondamentaux.</p></article>
            <article className="feature-card journey-step journey-step-two"><span className="feature-icon icon-blue" aria-hidden="true"><svg viewBox="0 0 32 32"><circle cx="7" cy="8" r="3"/><circle cx="25" cy="8" r="3"/><circle cx="16" cy="24" r="3"/><path d="M10 8h6a5 5 0 0 1 5 5v1M22 11l-2 3 4 1M9 11v5a5 5 0 0 0 5 5h1M13 18l2 3-3 2"/></svg></span><h3>Faire les liens</h3><p>Repérez les besoins non satisfaits et reliez les problèmes aux causes observées.</p></article>
            <article className="feature-card journey-step journey-step-three"><span className="feature-icon icon-violet" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M16 4 27 9v7c0 6.4-4.5 10.6-11 13-6.5-2.4-11-6.6-11-13V9z"/><path d="m11 16 3.2 3.2L21.5 12"/></svg></span><h3>Préparer les soins</h3><p>Formulez des diagnostics, des objectifs mesurables et des interventions adaptées.</p></article>
            <article className="feature-card journey-step journey-step-four"><span className="feature-icon icon-amber" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M5 26V17M13 26V11M21 26V6M29 26V14"/><path d="m4 11 8-4 8 2 8-5M24 4h4v4"/></svg></span><h3>Suivre sa progression</h3><p>Visualisez les sections renseignées et repérez les objectifs qu’il reste à compléter.</p></article>
          </div>
        </section>
      </main>
    </div>
  );
}
