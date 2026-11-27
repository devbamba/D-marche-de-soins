import { useEffect, useState } from "react";

export function RecordsList() {
  const [records, setRecords] = useState([]);
  const [supervisorMode, setSupervisorMode] = useState(false);

  useEffect(() => {
    const handleRecordsUpdate = event => setRecords(event.detail.records);
    const handleSupervisorMode = event => setSupervisorMode(Boolean(event.detail?.enabled));
    window.addEventListener("demarche:records-updated", handleRecordsUpdate);
    window.addEventListener("demarche:supervisor-mode", handleSupervisorMode);
    return () => {
      window.removeEventListener("demarche:records-updated", handleRecordsUpdate);
      window.removeEventListener("demarche:supervisor-mode", handleSupervisorMode);
    };
  }, []);

  const visibleRecords = supervisorMode
    ? records.filter(record => ["submitted", "revision", "validated"].includes(record.status))
    : records;

  if (!visibleRecords.length) {
    return <p className="empty-records">{supervisorMode ? "Aucun dossier soumis à l’encadreur." : "Aucun dossier enregistré pour le moment."}</p>;
  }

  return visibleRecords.map(record => (
    <div className="record-row" key={record.id}>
      <div className="record-info">
        <strong>{record.title}</strong>
        <span className={`record-status status-${record.status || "draft"}`}>
          {{draft: "Brouillon", submitted: "Soumis à l’encadreur", revision: "Correction demandée", validated: "Validé"}[record.status || "draft"]}
        </span>
        <small>Enregistré le {new Date(record.savedAt).toLocaleString("fr-FR")}</small>
      </div>
      <div className="record-actions">
        <button type="button" className="btn alt" data-record-action="open" data-record-id={record.id}>Ouvrir</button>
        <button type="button" className="btn alt" data-record-action="pdf" data-record-id={record.id}>PDF</button>
        {!supervisorMode && record.status !== "submitted" && record.status !== "validated" && <button type="button" className="btn" data-record-action="submit" data-record-id={record.id}>Soumettre</button>}
        {supervisorMode && record.status !== "validated" && <button type="button" className="btn alt" data-record-action="feedback" data-record-id={record.id}>Demander une correction</button>}
        {supervisorMode && record.status !== "validated" && <button type="button" className="btn" data-record-action="validate" data-record-id={record.id}>Valider</button>}
        {!supervisorMode && <button type="button" className="btn alt" data-record-action="delete" data-record-id={record.id}>Supprimer</button>}
      </div>
    </div>
  ));
}
