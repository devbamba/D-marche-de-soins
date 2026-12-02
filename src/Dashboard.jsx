import { useEffect, useMemo, useState } from "react";
import { DRAFT_KEY, RECORDS_KEY } from "./lib/localData.js";
import { Icon } from "./Icon.jsx";

const requiredKeys = ["prenom", "nom", "age", "sexe", "entree", "lieu", "diag", "histoire"];

function readLocalData(key, fallback) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "null");
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function calculateProgress(data) {
  const requiredCompleted = requiredKeys.filter(key => String(data[key] || "").trim()).length;
  const documentedNeedIds = new Set(
    Object.keys(data)
      .map(key => key.match(/^(.+)_(bio|psy|socio)_(obs|dos)$/)?.[1])
      .filter(Boolean)
  );
  const selectedCount = Math.min(Math.max(Number.parseInt(data.nonsat_n, 10) || 1, 1), 30);
  const selectedNeeds = Array.from({ length: selectedCount }, (_, index) => index)
    .filter(index => String(data[`nonsat_${index}_besoin`] || "").trim());
  const objectives = selectedNeeds.filter(index => String(data[`obj_${index}_txt`] || "").trim()).length;
  const interventions = selectedNeeds.filter(index => String(data[`int_${index}_txt`] || "").trim()).length;
  const ratio = (value, total) => total ? Math.round((value / total) * 100) : 0;
  const recueil = Math.round((ratio(requiredCompleted, requiredKeys.length) + ratio(documentedNeedIds.size, 14)) / 2);
  const analyse = selectedNeeds.length
    ? ratio(selectedNeeds.filter(index => ["actions", "rang", "priorite", "justif"].every(key => String(data[`nonsat_${index}_${key}`] || "").trim())).length, selectedNeeds.length)
    : 0;
  const planification = selectedNeeds.length
    ? Math.round((ratio(objectives, selectedNeeds.length) + ratio(interventions, selectedNeeds.length)) / 2)
    : 0;
  return {
    overall: Math.round((recueil + analyse + planification) / 3),
    recueil,
    analyse,
    planification,
    selectedNeeds: selectedNeeds.length,
    objectives,
    interventions,
    missingRequired: requiredKeys.filter(key => !String(data[key] || "").trim()).length
  };
}

export function Dashboard() {
  const [data, setData] = useState(() => readLocalData(DRAFT_KEY, {})?.data || {});
  const [records, setRecords] = useState(() => readLocalData(RECORDS_KEY, []));

  useEffect(() => {
    const handleDataUpdate = event => setData(event.detail?.data || {});
    const handleRecordsUpdate = event => setRecords(event.detail?.records || []);
    window.addEventListener("demarche:data-updated", handleDataUpdate);
    window.addEventListener("demarche:records-updated", handleRecordsUpdate);
    return () => {
      window.removeEventListener("demarche:data-updated", handleDataUpdate);
      window.removeEventListener("demarche:records-updated", handleRecordsUpdate);
    };
  }, []);

  const progress = useMemo(() => calculateProgress(data), [data]);
  const latestRecord = records[0];

  function action(name) {
    window.dispatchEvent(new CustomEvent("demarche:dashboard-action", { detail: { action: name } }));
  }

  return (
    <main className="dashboard-page" aria-labelledby="dashboardTitle">
      <header className="dashboard-heading">
        <div>
          <p className="workflow-kicker">Espace de travail</p>
          <h2 id="dashboardTitle">Tableau de bord</h2>
          <p>Retrouvez votre avancement et accédez rapidement à la prochaine étape de votre démarche.</p>
        </div>
        <button type="button" className="btn" onClick={() => action("continue")}>Continuer la démarche</button>
      </header>

      <section className="dashboard-progress" aria-labelledby="dashboardProgressTitle">
        <div className="dashboard-progress-top">
          <div>
            <p className="workflow-kicker">Progression du dossier</p>
            <h3 id="dashboardProgressTitle">Votre démarche est complétée à {progress.overall}%</h3>
          </div>
          <strong>{progress.overall}%</strong>
        </div>
        <div className="progress-bar" role="progressbar" aria-valuenow={progress.overall} aria-valuemin="0" aria-valuemax="100" aria-label="Progression globale">
          <span style={{ width: `${progress.overall}%` }}/>
        </div>
        <div className="dashboard-metrics">
          {[
            ["Recueil", progress.recueil, "Données et besoins fondamentaux"],
            ["Analyse", progress.analyse, `${progress.selectedNeeds} besoin(s) retenu(s)`],
            ["Planification", progress.planification, `${progress.objectives} objectif(s), ${progress.interventions} intervention(s)`]
          ].map(([label, value, detail]) => (
            <div className="dashboard-metric" key={label}><strong>{label}</strong><b>{value}%</b><span>{detail}</span></div>
          ))}
        </div>
      </section>

      <section className="dashboard-cards" aria-label="Actions rapides">
        <button type="button" className="dashboard-card dashboard-card-primary" onClick={() => action("continue")}>
          <span className="dashboard-card-icon"><Icon name="arrow" /></span>
          <strong>{progress.overall ? "Reprendre mon dossier" : "Commencer mon dossier"}</strong>
          <span>Accéder au formulaire guidé</span>
        </button>
        <button type="button" className="dashboard-card" onClick={() => action("new") }>
          <span className="dashboard-card-icon"><Icon name="plus" /></span>
          <strong>Nouveau dossier</strong>
          <span>Commencer une nouvelle situation fictive</span>
        </button>
        <button type="button" className="dashboard-card" onClick={() => action("records")}>
          <span className="dashboard-card-icon"><Icon name="folder" /></span>
          <strong>Mes travaux</strong>
          <span>{records.length} dossier(s) enregistré(s)</span>
        </button>
      </section>

      <section className="dashboard-follow-up" aria-labelledby="dashboardFollowTitle">
        <div>
          <p className="workflow-kicker">À surveiller</p>
          <h3 id="dashboardFollowTitle">Prochaine attention</h3>
        </div>
        {progress.missingRequired > 0 ? (
          <p className="dashboard-alert">{progress.missingRequired} champ(s) obligatoire(s) restent à compléter avant la finalisation.</p>
        ) : progress.selectedNeeds > progress.objectives ? (
          <p className="dashboard-alert">Certains besoins retenus n’ont pas encore d’objectif de soins.</p>
        ) : progress.selectedNeeds > progress.interventions ? (
          <p className="dashboard-alert">Certains besoins retenus n’ont pas encore d’intervention renseignée.</p>
        ) : (
          <p className="dashboard-success">La structure du dossier est bien avancée. Relisez les données avec votre encadreur.</p>
        )}
        {latestRecord && <small>Dernier dossier : {latestRecord.title || "Dossier sans nom"}</small>}
      </section>
    </main>
  );
}
