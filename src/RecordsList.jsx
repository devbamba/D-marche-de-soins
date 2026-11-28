import { useEffect, useState } from "react";
import { buildReportProps } from "../app.js";
import { ReportPreview } from "./ReportPreview.jsx";

export function RecordsList() {
  const [records, setRecords] = useState([]);
  const [supervisorMode, setSupervisorMode] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [correction, setCorrection] = useState("");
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
    setCorrection(selectedRecord?.correction || "");
    setComment(selectedRecord?.feedback || "");
    setNote(selectedRecord?.note ?? "");
  }, [selectedRecord]);

  function sendReviewAction(action) {
    if (!selectedRecord) return;
    window.dispatchEvent(new CustomEvent("demarche:review-action", {
      detail: {action, id: selectedRecord.id, correction, comment, note}
    }));
  }

  const visibleRecords = supervisorMode
    ? records.filter(record => ["submitted", "revision", "validated"].includes(record.status))
    : records;

  if (!visibleRecords.length) {
    return <p className="empty-records">{supervisorMode
      ? "Aucun dossier soumis. Pour afficher le travail d’un étudiant, utilisez « Restaurer » et choisissez le fichier qu’il vous a envoyé."
      : "Aucun dossier enregistré pour le moment."}</p>;
  }

  return <>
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
            <ReportPreview {...buildReportProps(selectedRecord.data || {})} />
          </article>
        </div>
        <section className="supervisor-review-form" aria-labelledby="supervisorReviewTitle">
          <h4 id="supervisorReviewTitle">Travail de l’encadreur</h4>
          <label htmlFor="supervisorCorrection">Correction</label>
          <textarea id="supervisorCorrection" value={correction} onChange={event => setCorrection(event.target.value)} placeholder="Saisissez ici la correction ou les observations détaillées…" />
          <label htmlFor="supervisorComment">Commentaire de l’encadreur</label>
          <textarea id="supervisorComment" value={comment} onChange={event => setComment(event.target.value)} placeholder="Expliquez les points à améliorer ou les réussites…" />
          <label htmlFor="supervisorNote">Note sur 20</label>
          <input id="supervisorNote" type="number" min="0" max="20" step="0.5" value={note} onChange={event => setNote(event.target.value)} placeholder="Ex. 15" />
          <div className="supervisor-review-actions">
            <button type="button" className="btn alt" onClick={() => sendReviewAction("save")}>Enregistrer la correction</button>
            <button type="button" className="btn" onClick={() => sendReviewAction("return")}>Renvoyer à l’étudiant</button>
          </div>
        </section>
        <p className="supervisor-readonly-note">Le dossier de l’étudiant reste en lecture seule. Après avoir enregistré votre correction, utilisez « Exporter la correction » dans la liste ci-dessous et renvoyez le fichier à l’étudiant : il le retrouvera avec « Restaurer » dans « Mes travaux ».</p>
      </section>
    )}
    {visibleRecords.map(record => (
    <div className={`record-row${selectedRecord?.id === record.id ? " is-selected" : ""}`} key={record.id}>
      <div className="record-info">
        <strong>{record.title}</strong>
        <span className={`record-status status-${record.status || "draft"}`}>
          {{draft: "Brouillon", submitted: "Soumis à l’encadreur", revision: "Correction demandée", validated: "Validé"}[record.status || "draft"]}
        </span>
        {record.note !== undefined && record.note !== "" && <small className="record-note">Note : {record.note}/20</small>}
        {record.feedback && <small className="record-feedback">Commentaire : {record.feedback}</small>}
        {!supervisorMode && record.correction && <small className="record-correction">Correction de l’encadreur : {record.correction}</small>}
        <small>Enregistré le {new Date(record.savedAt).toLocaleString("fr-FR")}</small>
      </div>
      <div className="record-actions">
        <button type="button" className="btn alt" data-record-action={supervisorMode ? "supervisor-view" : "open"} data-record-id={record.id}>{supervisorMode ? "Consulter" : "Ouvrir"}</button>
        <button type="button" className="btn alt" data-record-action="pdf" data-record-id={record.id}>PDF</button>
        {!supervisorMode && (record.status === "submitted" || record.status === "validated"
          ? <button type="button" className="btn alt" data-record-action="export" data-record-id={record.id}>Exporter le fichier</button>
          : <button type="button" className="btn" data-record-action="submit" data-record-id={record.id}>Envoyer à l’encadreur</button>)}
        {supervisorMode && <button type="button" className="btn alt" data-record-action="supervisor-view" data-record-id={record.id}>Correction</button>}
        {supervisorMode && <button type="button" className="btn alt" data-record-action="feedback" data-record-id={record.id}>Commentaire</button>}
        {supervisorMode && record.status !== "validated" && <button type="button" className="btn alt" data-record-action="return" data-record-id={record.id}>Renvoyer à l’étudiant</button>}
        {supervisorMode && <button type="button" className="btn" data-record-action="note" data-record-id={record.id}>Note</button>}
        {supervisorMode && record.status !== "validated" && <button type="button" className="btn" data-record-action="validate" data-record-id={record.id}>Valider</button>}
        {supervisorMode && <button type="button" className="btn alt" data-record-action="export" data-record-id={record.id}>Exporter la correction</button>}
        {!supervisorMode && <button type="button" className="btn alt" data-record-action="delete" data-record-id={record.id}>Supprimer</button>}
      </div>
    </div>
    ))}
  </>;
}