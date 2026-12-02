import { useEffect, useState } from "react";
import { ReportPreview } from "./ReportPreview.jsx";
import { TRASH_KEY } from "./lib/localData.js";

export function TrashPanel() {
  const [trash, setTrash] = useState(() => {
    try { return JSON.parse(localStorage.getItem(TRASH_KEY) || "[]"); }
    catch { return []; }
  });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const update = event => setTrash(event.detail?.trash || []);
    window.addEventListener("demarche:trash-updated", update);
    return () => window.removeEventListener("demarche:trash-updated", update);
  }, []);

  if (!trash.length) return null;

  function action(name, id) {
    window.dispatchEvent(new CustomEvent("demarche:record-action", {detail: {action: name, id}}));
  }

  return (
    <section className={`trash-panel${open ? " is-open" : ""}`} aria-labelledby="trashTitle">
      <button type="button" className="trash-toggle" onClick={() => setOpen(value => !value)} aria-expanded={open}>
        <span><strong id="trashTitle">Corbeille</strong><small>{trash.length} dossier(s)</small></span>
        <span aria-hidden="true">{open ? "Masquer" : "Afficher"}</span>
      </button>
      {open && <div className="trash-list">
        {trash.map(record => (
          <div className="trash-row" key={record.id}>
            <div><strong>{record.title || "Dossier sans nom"}</strong><small>Supprimé le {record.deletedAt ? new Date(record.deletedAt).toLocaleDateString("fr-FR") : "date inconnue"}</small></div>
            <div className="trash-actions">
              <button type="button" className="btn alt" onClick={() => action("restore", record.id)}>Restaurer</button>
              <button type="button" className="btn danger" onClick={() => action("delete-permanent", record.id)}>Supprimer définitivement</button>
            </div>
          </div>
        ))}
      </div>}
    </section>
  );
}

function ReportDocument({ data }) {
  const [reportProps, setReportProps] = useState(null);

  useEffect(() => {
    let active = true;
    setReportProps(null);
    import("../app.js").then(({ buildReportProps }) => {
      if (active) setReportProps(buildReportProps(data || {}));
    });
    return () => { active = false; };
  }, [data]);

  return reportProps
    ? <ReportPreview {...reportProps} />
    : <p className="status">Préparation de l’aperçu…</p>;
}

const correctionSections = [
  ["general", "Renseignements généraux"],
  ["needs", "14 besoins fondamentaux"],
  ["analysis", "Analyse et diagnostics"],
  ["planning", "Planification des soins"],
  ["finalization", "Finalisation du dossier"]
];

export function RecordsList({ supervisorView = false }) {
  const [records, setRecords] = useState([]);
  const [supervisorMode, setSupervisorMode] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [openCorrectionId, setOpenCorrectionId] = useState(null);
  const [correction, setCorrection] = useState("");
  const [sectionCorrections, setSectionCorrections] = useState({});
  const [comment, setComment] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    const handleRecordsUpdate = event => {
      const nextRecords = event.detail.records;
      setRecords(nextRecords);
      setSelectedRecord(previous => previous ? nextRecords.find(record => record.id === previous.id) || previous : previous);
    };
    const handleSupervisorMode = event => setSupervisorMode(Boolean(event.detail?.enabled));
    const handleSupervisorRecord = event => setSelectedRecord(event.detail?.record || null);
    window.addEventListener("demarche:records-updated", handleRecordsUpdate);
    window.addEventListener("demarche:supervisor-mode", handleSupervisorMode);
    window.addEventListener("demarche:supervisor-record-selected", handleSupervisorRecord);
    return () => {
      window.removeEventListener("demarche:records-updated", handleRecordsUpdate);
      window.removeEventListener("demarche:supervisor-mode", handleSupervisorMode);
      window.removeEventListener("demarche:supervisor-record-selected", handleSupervisorRecord);
    };
  }, []);

  useEffect(() => {
    setSupervisorMode(Boolean(supervisorView));
  }, [supervisorView]);

  useEffect(() => {
    setCorrection(selectedRecord?.correction || "");
    setSectionCorrections(selectedRecord?.sectionCorrections || {});
    setComment(selectedRecord?.feedback || "");
    setNote(selectedRecord?.note ?? "");
  }, [selectedRecord]);

  function sendReviewAction(action) {
    if (!selectedRecord) return;
    const sectionSummary = correction || correctionSections
      .filter(([key]) => String(sectionCorrections[key] || "").trim())
      .map(([key, label]) => `${label} : ${sectionCorrections[key].trim()}`)
      .join("\n\n");
    window.dispatchEvent(new CustomEvent("demarche:review-action", {
      detail: {action, id: selectedRecord.id, correction: sectionSummary, comment, note, sectionCorrections}
    }));
  }

  function triggerRecordAction(event, action, id) {
    event.stopPropagation();
    window.dispatchEvent(new CustomEvent("demarche:record-action", {detail: {action, id}}));
  }

  const visibleRecords = supervisorMode
    ? records.filter(record => ["submitted", "revision", "validated"].includes(record.status))
    : records;

  if (!visibleRecords.length) {
    return <p className="empty-records">{supervisorMode
      ? "Aucun dossier soumis. Pour afficher le travail d’un étudiant, utilisez « Restaurer » et choisissez le fichier qu’il vous a envoyé."
      : "Aucun dossier enregistré pour le moment."}</p>;
  }

  const studentCounts = {
    total: records.length,
    drafts: records.filter(record => (record.status || "draft") === "draft").length,
    revisions: records.filter(record => record.status === "revision").length,
    validated: records.filter(record => record.status === "validated").length
  };
  const latestRevision = records.find(record => record.status === "revision");

  return <>
    {!supervisorMode && <section className="student-dashboard" aria-labelledby="studentDashboardTitle">
      <div className="student-dashboard-heading">
        <div>
          <p className="workflow-kicker">Votre espace de travail</p>
          <h3 id="studentDashboardTitle">Vue d’ensemble</h3>
        </div>
        <span className="student-dashboard-total">{studentCounts.total} {studentCounts.total > 1 ? "dossiers" : "dossier"}</span>
      </div>
      <div className="student-dashboard-stats">
        <div><strong>{studentCounts.drafts}</strong><span>Brouillon{studentCounts.drafts > 1 ? "s" : ""}</span></div>
        <div className={studentCounts.revisions ? "has-alert" : ""}><strong>{studentCounts.revisions}</strong><span>À corriger</span></div>
        <div><strong>{studentCounts.validated}</strong><span>Validé{studentCounts.validated > 1 ? "s" : ""}</span></div>
      </div>
      {latestRevision && <div className="student-dashboard-alert" role="status">
        <strong>Une correction est demandée.</strong>
        <span>Consultez le retour de l’encadreur dans le document corrigé ci-dessous.</span>
      </div>}
    </section>}
    {supervisorMode && selectedRecord && (
      <section className="supervisor-record-view" aria-labelledby="supervisorRecordTitle">
        <div className="supervisor-record-view-heading">
          <div>
            <p className="workflow-kicker">Dossier terminé par l’étudiant</p>
            <h3 id="supervisorRecordTitle">{selectedRecord.title}</h3>
          </div>
          <button type="button" className="btn alt" onClick={() => setSelectedRecord(null)}>Fermer le dossier</button>
        </div>
        <div className="pdf-preview supervisor-report">
          <article className="print-report" aria-label="Dossier de l’étudiant en lecture seule">
            <ReportDocument data={selectedRecord.data || {}} />
          </article>
        </div>
        <section className="supervisor-review-form" aria-labelledby="supervisorReviewTitle">
          <h4 id="supervisorReviewTitle">Travail de l’encadreur</h4>
          <p className="supervisor-review-intro">Corrigez chaque partie du dossier séparément. L’étudiant pourra consulter ces observations en lecture seule.</p>
          <div className="section-corrections">
            {correctionSections.map(([key, label]) => (
              <div className="section-correction" key={key}>
                <label htmlFor={`supervisorCorrection-${key}`}>{label}</label>
                <textarea
                  id={`supervisorCorrection-${key}`}
                  value={sectionCorrections[key] || ""}
                  onChange={event => setSectionCorrections(previous => ({...previous, [key]: event.target.value}))}
                  placeholder={`Observation ou correction pour « ${label} »…`}
                />
              </div>
            ))}
          </div>
          <label htmlFor="supervisorComment">Commentaire de l’encadreur</label>
          <textarea id="supervisorComment" value={comment} onChange={event => setComment(event.target.value)} placeholder="Expliquez les points à améliorer ou les réussites…" />
          <label htmlFor="supervisorNote">Note sur 20</label>
          <input id="supervisorNote" type="number" min="0" max="20" step="0.5" value={note} onChange={event => setNote(event.target.value)} placeholder="Ex. 15" />
          <div className="supervisor-review-actions">
            <button type="button" className="btn alt" onClick={() => sendReviewAction("save")}>Enregistrer la correction</button>
            <button type="button" className="btn" onClick={() => sendReviewAction("return")}>Renvoyer à l’étudiant</button>
          </div>
        </section>
        <p className="supervisor-readonly-note">Après avoir enregistré votre correction, cliquez sur « Renvoyer à l’étudiant » pour lui transmettre le travail corrigé.</p>
      </section>
    )}
    {!supervisorMode && visibleRecords.filter(record => record.id === openCorrectionId && (record.correction || Object.values(record.sectionCorrections || {}).some(value => String(value || "").trim()))).map(record => (
      <section className="student-correction-file" aria-labelledby={`studentCorrectionTitle-${record.id}`} key={`correction-${record.id}`}>
        <div className="student-correction-heading">
          <div>
            <p className="workflow-kicker">Document reçu de l’encadreur</p>
            <h3 id={`studentCorrectionTitle-${record.id}`}>Correction de « {record.title} »</h3>
          </div>
          <span className="readonly-badge">Lecture seule</span>
          <button type="button" className="btn alt" onClick={event => triggerRecordAction(event, "pdf", record.id)}>Exporter en PDF</button>
        </div>
        <div className="student-correction-report">
          <article className="print-report" aria-label="Travail corrigé en lecture seule">
            <ReportDocument data={record.data || {}} />
          </article>
          <aside className="student-correction-comments">
            <h4>Retour de l’encadreur</h4>
            {Object.entries(record.sectionCorrections || {}).filter(([, value]) => String(value || "").trim()).map(([key, value]) => (
              <div className="student-section-feedback" key={key}>
                <h5>{correctionSections.find(([sectionKey]) => sectionKey === key)?.[1] || key}</h5>
                <p>{value}</p>
              </div>
            ))}
            {!Object.values(record.sectionCorrections || {}).some(value => String(value || "").trim()) && <p>{record.correction}</p>}
            {record.feedback && <><h4>Commentaire</h4><p>{record.feedback}</p></>}
            {record.note !== undefined && record.note !== "" && <p className="record-note">Note : {record.note}/20</p>}
          </aside>
        </div>
      </section>
    ))}
    {visibleRecords.map(record => (
    <div className={`record-row${selectedRecord?.id === record.id ? " is-selected" : ""}`} key={record.id}>
      <div className="record-info">
        <strong>{record.title}</strong>
        <span className={`record-status status-${record.status || "draft"}`}>
          {{draft: "Brouillon", submitted: "Soumis à l’encadreur", revision: "Correction demandée", validated: "Validé"}[record.status || "draft"]}
        </span>
        {record.submittedAt && <small>Envoyé le {new Date(record.submittedAt).toLocaleString("fr-FR")}</small>}
        <small>Enregistré le {new Date(record.savedAt).toLocaleString("fr-FR")}</small>
      </div>
      <div className={`record-actions${supervisorMode ? " supervisor-record-actions" : ""}`}>
        <button type="button" className="btn alt" onClick={event => triggerRecordAction(event, supervisorMode ? "supervisor-view" : "open", record.id)} data-record-action={supervisorMode ? "supervisor-view" : "open"} data-record-id={record.id}>{supervisorMode ? "Consulter" : "Ouvrir"}</button>
        <button type="button" className="btn alt" onClick={event => triggerRecordAction(event, "pdf", record.id)} data-record-action="pdf" data-record-id={record.id}>PDF</button>
        {!supervisorMode && (record.status === "draft"
          ? <button type="button" className="btn" data-record-action="submit" data-record-id={record.id}>Envoyer à l’encadreur</button>
          : <button type="button" className="btn alt" data-record-action="export" data-record-id={record.id}>Exporter le fichier</button>)}
        {!supervisorMode && (record.correction || Object.values(record.sectionCorrections || {}).some(value => String(value || "").trim())) && <button type="button" className="btn alt" onClick={() => setOpenCorrectionId(current => current === record.id ? null : record.id)}>{openCorrectionId === record.id ? "Masquer la correction" : "Voir la correction"}</button>}
        {supervisorMode && <button type="button" className="btn alt" data-record-action="supervisor-view" data-record-id={record.id}>Correction</button>}
        {supervisorMode && <button type="button" className="btn alt" data-record-action="feedback" data-record-id={record.id}>Commentaire</button>}
        {supervisorMode && record.status !== "validated" && <button type="button" className="btn alt" data-record-action="return" data-record-id={record.id}>Renvoyer à l’étudiant</button>}
        {supervisorMode && <button type="button" className="btn" data-record-action="note" data-record-id={record.id}>Note</button>}
        {supervisorMode && record.status !== "validated" && <button type="button" className="btn" data-record-action="validate" data-record-id={record.id}>Valider</button>}
        {supervisorMode && <button type="button" className="btn alt" data-record-action="export" data-record-id={record.id}>Exporter la correction</button>}
        {supervisorMode && <button type="button" className="btn danger" onClick={event => triggerRecordAction(event, "delete", record.id)} data-record-action="delete" data-record-id={record.id}>Supprimer le dossier</button>}
        {!supervisorMode && <button type="button" className="btn alt" data-record-action="delete" data-record-id={record.id}>Supprimer</button>}
      </div>
    </div>
    ))}
  </>;
}
