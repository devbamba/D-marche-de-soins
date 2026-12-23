
import { useEffect, useState } from "react";

const REPORT_STYLES = String.raw`
.report-document{color:#172033;background:#fff;font:10pt/1.45 Arial,Helvetica,sans-serif;max-width:100%}
.report-document *{box-sizing:border-box}
.report-document .report-header{display:grid;grid-template-columns:54px minmax(0,1fr) auto;align-items:center;gap:14px;padding:0 0 14px;border-bottom:3px solid #244a86;margin-bottom:16px}
.report-document .report-mark{display:grid;place-items:center;width:48px;height:48px;border-radius:12px;background:#244a86;color:#fff;font-size:15pt;font-weight:800}
.report-document .report-kicker{margin:0 0 3px;color:#52647d;font-size:7.5pt;font-weight:700;letter-spacing:1.2px;text-transform:uppercase}
.report-document .report-header h1{margin:0;color:#17345f;font-size:19pt;line-height:1.15;font-weight:800}
.report-document .report-subtitle{margin:4px 0 0;color:#58677d;font-size:9pt}
.report-document .report-datebox{text-align:right;color:#58677d;font-size:8.5pt;white-space:nowrap}
.report-document .report-datebox strong{display:block;color:#243b5b;font-size:9pt}
.report-document .report-identity{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:14px 0 20px;padding:13px 15px;border:1px solid #d8e0eb;border-radius:7px;background:#f7f9fc}
.report-document .report-identity p{display:flex;align-items:baseline;gap:9px;min-width:0;margin:0;font-size:10pt}
.report-document .report-identity strong{flex:none;color:#244a86}
.report-document .report-identity span{flex:1;min-width:24px;min-height:1.4em;border-bottom:1px solid #aab5c4;overflow-wrap:anywhere;color:#172033}
.report-document .report-section{margin:16px 0 18px;break-inside:auto;page-break-inside:auto}
.report-document .report-section h2{display:flex;align-items:center;gap:8px;margin:0 0 8px;padding:7px 9px;border-left:4px solid #244a86;background:#edf2f8;color:#17345f;font-size:11pt;font-weight:800;break-after:avoid;page-break-after:avoid}
.report-document .report-section h2 small{margin-left:auto;color:#66758b;font-size:7.5pt;font-weight:500}
.report-document .report-section p{margin:5px 0;color:#556277;font-size:9pt}
.report-document .report-table-wrap{width:100%;overflow-x:auto}
.report-document table{width:100%;border-collapse:collapse;border-spacing:0;font-size:8.3pt;table-layout:auto}
.report-document th,.report-document td{padding:6px 7px;border:1px solid #d5dce6;text-align:left;vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal}
.report-document thead th{background:#eaf0f7;color:#263d5d;font-weight:700}
.report-document tbody th{width:28%;background:#f7f9fc;color:#3e4e65;font-weight:700}
.report-document tbody tr:nth-child(even) td{background:#fbfcfe}
.report-document .report-grid-table{table-layout:fixed}
.report-document .report-grid-table--needs th:first-child{width:16%}
.report-document .report-grid-table--plan th:nth-child(1){width:19%}
.report-document .report-grid-table--plan th:nth-child(2){width:18%}
.report-document .report-grid-table--plan th:nth-child(3){width:24%}
.report-document .report-grid-table--plan th:nth-child(4){width:19%}
.report-document .report-grid-table--plan th:nth-child(5){width:20%}
.report-document .report-grid-table--care-plan col:nth-child(1){width:12%}
.report-document .report-grid-table--care-plan col:nth-child(2){width:15%}
.report-document .report-grid-table--care-plan col:nth-child(3){width:20%}
.report-document .report-grid-table--care-plan col:nth-child(4){width:11%}
.report-document .report-grid-table--care-plan col:nth-child(5){width:15%}
.report-document .report-grid-table--care-plan col:nth-child(6){width:11%}
.report-document .report-grid-table--care-plan col:nth-child(7){width:16%}
.report-document .report-grid-table--wide{font-size:7.2pt}
.report-document .report-grid-table--wide th,.report-document .report-grid-table--wide td{padding:4px 5px}
.report-document .report-empty{padding:9px 11px;border:1px dashed #cbd5e1;border-radius:6px;color:#64748b;background:#fafbfd;font-style:italic}
.report-document .report-callout{margin:9px 0;padding:9px 11px;border:1px solid #d7e2ef;border-left:4px solid #587aa9;border-radius:5px;background:#f7f9fc;color:#41536c;font-size:8.5pt}
.report-document .report-chapter-label{margin:20px 0 7px;color:#244a86;font-size:8pt;font-weight:800;letter-spacing:1px;text-transform:uppercase}
.report-document .report-footer{display:flex;justify-content:space-between;gap:12px;margin-top:22px;padding-top:8px;border-top:1px solid #d5dce6;color:#69778b;font-size:7.5pt}
.report-document .report-footer strong{color:#3e506a}

.report-version-toolbar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:0 0 16px;padding:15px;border:1px solid #d7e0eb;border-radius:9px;background:#f7f9fc;color:#243b5b;font:9pt Arial,Helvetica,sans-serif}
.report-version-toolbar .version-title{grid-column:1/-1;margin:0;color:#17345f;font-size:12pt;font-weight:800}
.report-version-toolbar .version-field{min-width:0}
.report-version-toolbar label{display:block;margin-bottom:5px;color:#40536e;font-size:9pt;font-weight:700}
.report-version-toolbar input,.report-version-toolbar select{width:100%;min-width:0;min-height:39px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#172033;font:inherit}
.report-version-toolbar button{min-height:39px;padding:8px 12px;border:1px solid #244a86;border-radius:6px;background:#244a86;color:#fff;font:inherit;font-weight:700;cursor:pointer}
.report-version-toolbar button.secondary{background:#fff;color:#244a86}
.report-version-toolbar button:disabled{opacity:.45;cursor:not-allowed}
.report-version-toolbar .version-help,.report-version-toolbar .version-message{grid-column:1/-1;margin:0;font-size:8pt;line-height:1.4}
.report-version-toolbar .version-help{color:#64748b}
.report-version-toolbar .version-message{color:#245b3d;font-weight:700}
.report-version-actions {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.report-version-actions button {
  flex: 1;
  min-width: 180px;
}
@media(max-width:600px){
  .report-document .report-header{grid-template-columns:42px minmax(0,1fr)}
  .report-document .report-mark{width:40px;height:40px}
  .report-document .report-datebox{grid-column:2;text-align:left}
  .report-document .report-identity{grid-template-columns:1fr}
}

@media print{
  @page{size:landscape;margin:12mm}
  #printReport{color:#172033!important;background:#fff!important;font:9pt/1.4 Arial,Helvetica,sans-serif!important}
  #printReport .report-version-toolbar{display:none!important}
  #printReport .report-document{width:100%;max-width:none;padding:0;color:#172033;background:#fff;font:9pt/1.4 Arial,Helvetica,sans-serif}
  #printReport .report-header{grid-template-columns:44px minmax(0,1fr) auto;gap:10px;margin-bottom:10px;padding-bottom:9px}
  #printReport .report-mark{width:40px;height:40px;border-radius:8px}
  #printReport .report-header h1{font-size:17pt;color:#17345f}
  #printReport .report-kicker{font-size:7pt}
  #printReport .report-datebox{grid-column:auto;text-align:right;font-size:7.5pt}
  #printReport .report-identity{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;margin:8px 0 12px;padding:9px 11px;break-inside:avoid}
  #printReport .report-identity p{font-size:8.5pt}
  #printReport .report-section{margin:11px 0 13px}
  #printReport .report-section h2{margin:0 0 6px;padding:5px 7px;font-size:10pt;break-after:avoid;page-break-after:avoid}
  #printReport table{width:100%;border-collapse:collapse;break-inside:auto}
  #printReport th,#printReport td{padding:4pt 5pt;border:1px solid #cbd5e1;font-size:7.5pt;white-space:pre-wrap;overflow-wrap:anywhere}
  #printReport .report-grid-table{table-layout:fixed}
  #printReport .report-grid-table thead{display:table-header-group}
  #printReport tr{break-inside:avoid;page-break-inside:avoid}
  #printReport .report-grid-table--wide th,#printReport .report-grid-table--wide td{padding:3pt 4pt;font-size:6.8pt}
  #printReport .report-footer{margin-top:14px;padding-top:5px;font-size:6.8pt;break-inside:avoid}
}
`;

function safeText(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function getEntry(entries, label) {
  return entries?.find(([key]) => key === label)?.[1] || "";
}

function formatDate(value) {
  const raw = safeText(value);

  if (!raw) return "Non renseignée";

  const date = raw.includes("T") ? raw.split("T")[0] : raw;

  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date.split("-").reverse().join("/");
  }

  return raw;
}

function formatLongDate(value) {
  const date = value ? new Date(value) : new Date();

  if (Number.isNaN(date.getTime())) {
    return safeText(value) || "Date non renseignée";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  }).format(date);
}

/* ===== HISTORIQUE DES VERSIONS ===== */

const REPORT_ARCHIVE_KEY = "demarcheSoins.reportVersions.v1";
const MAX_REPORT_VERSIONS = 12;

function makeReportFingerprint(props) {
  const identification = props.sections?.find(section =>
    /identification du patient/i.test(section.title || "")
  );

  const entries = identification?.entries || [];

  const parts = [
    getEntry(entries, "Prénom"),
    getEntry(entries, "Nom"),
    getEntry(entries, "Âge (ans)"),
    getEntry(entries, "Date d’entrée"),
    getEntry(entries, "Lieu d’hospitalisation (service)")
  ].map(value => safeText(value).toLocaleLowerCase("fr-FR"));

  const raw = parts.join("|");

  let hash = 2166136261;

  for (let index = 0; index < raw.length; index += 1) {
    hash ^= raw.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return `report-${(hash >>> 0).toString(36)}`;
}

function readReportArchive() {
  try {
    const raw = localStorage.getItem(REPORT_ARCHIVE_KEY);

    if (!raw) return {};

    const parsed = JSON.parse(raw);

    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};

  } catch {
    return {};
  }
}

function createVersionId() {
  return globalThis.crypto?.randomUUID?.()
    || `version-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function createStudentIdentity(name, school) {
  return [
    ["Nom de l’étudiant", safeText(name)],
    ["École", safeText(school)]
  ];
}

/* ===== COMPOSANTS DU RAPPORT ===== */

function TextSection({ title, entries }) {
  if (!entries?.length) return null;

  return (
    <section className="report-section">
      <h2>{title}</h2>

      <div className="report-table-wrap">
        <table className="report-text-table">
          <tbody>
            {entries.map(([label, value], index) => (
              <tr key={`${title}-${label}-${index}`}>
                <th scope="row">{label}</th>
                <td>{safeText(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function TableSection({ title, headings = [], rows = [], tableKind = "" }) {
  if (!rows?.length) return null;

  const wide = headings.length >= 7;

  const className = [
    "report-grid-table",
    tableKind === "needs" ? "report-grid-table--needs" : "",
    tableKind === "plan" ? "report-grid-table--plan" : "",
    tableKind === "care-plan" ? "report-grid-table--care-plan" : "",
    wide ? "report-grid-table--wide" : ""
  ].filter(Boolean).join(" ");

  return (
    <section className="report-section">
      <h2>{title}</h2>

      <div className="report-table-wrap">
        <table className={className}>
          {tableKind === "care-plan" && (
            <colgroup>
              {headings.map((heading, index) => (
                <col key={`${heading}-${index}`} />
              ))}
            </colgroup>
          )}
          <thead>
            {tableKind === "care-plan" && headings.length === 7 ? (
              <>
                <tr>
                  {headings.slice(0, 3).map((heading, index) => (
                    <th scope="col" rowSpan={2} key={`${heading}-${index}`}>
                      {heading}
                    </th>
                  ))}
                  <th scope="colgroup" colSpan={2}>Interventions</th>
                  <th scope="colgroup" colSpan={2}>Évaluation</th>
                </tr>
                <tr>
                  {headings.slice(3).map((heading, index) => (
                    <th scope="col" key={`${heading}-${index + 3}`}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </>
            ) : (
              <tr>
                {headings.map((heading, index) => (
                  <th scope="col" key={`${heading}-${index}`}>
                    {heading}
                  </th>
                ))}
              </tr>
            )}
          </thead>

          <tbody>
            {rows.map((row, index) => (
              <tr key={`${title}-${index}`}>
                {headings.map((heading, cellIndex) => (
                  <td key={`${cellIndex}-${heading}`}>
                    {safeText(row?.[cellIndex])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ===== CONTENU DU PDF ===== */

function ReportDocument({
  title = "Démarche de soins — Dossier patient",
  identity = [],
  sections = [],
  needSections = [],
  unmetRows = [],
  relationshipRows = [],
  realDiagnosisRows = [],
  riskDiagnosisRows = [],
  interventionRows = [],
  medicalRows = [],
  planRows = [],
  headings = [],
  reportDate = ""
}) {
  const reportDateLabel = formatLongDate(reportDate);

  // L'identification administrative du patient est volontairement
  // exclue du rapport imprimable.
  const clinicalSections = sections.filter(section =>
    !/identification du patient/i.test(section.title || "")
  );

  const studentName = getEntry(identity, "Nom de l’étudiant");
  const school = getEntry(identity, "École");

  const filledNeedSections = needSections.filter(section =>
    section.rows?.length
  );

  return (
    <>
      <style>{REPORT_STYLES}</style>

      <div className="report-document">

        {/* EN-TÊTE SANS IDENTIFICATION DU PATIENT */}
        <header className="report-header">
          <div className="report-mark" aria-hidden="true">
            DS
          </div>

          <div>
            <p className="report-kicker">
              Dossier pédagogique · Sciences infirmières
            </p>

            <h1>{title}</h1>

            <p className="report-subtitle">
              Recueil · Analyse · Planification · Évaluation
            </p>
          </div>

          <div className="report-datebox">
            <span>Document établi le</span>
            <strong>{reportDateLabel}</strong>
          </div>
        </header>

        {/* SEULEMENT LES DONNÉES DE L'ÉTUDIANT */}
        <div className="report-identity">
          <p>
            <strong>Étudiant(e) :</strong>
            <span>{studentName || "À compléter"}</span>
          </p>

          <p>
            <strong>École / Institut :</strong>
            <span>{school || "À compléter"}</span>
          </p>
        </div>

        {/* 01 - RECUEIL */}
        <div className="report-chapter-label">
          01 · Recueil des données
        </div>

        {clinicalSections.map(section => (
          <TextSection
            key={section.title}
            title={section.title}
            entries={section.entries}
          />
        ))}

        <section className="report-section">
          <h2>
            Données sur les besoins fondamentaux
            <small>
              {filledNeedSections.length} besoin(s) documenté(s) / {needSections.length || 14}
            </small>
          </h2>

          {filledNeedSections.length === 0 ? (
            <p className="report-empty">
              Aucune donnée sur les besoins fondamentaux n’a été renseignée.
            </p>
          ) : (
            filledNeedSections.map(section => (
              <TableSection
                key={section.title}
                title={section.title}
                headings={section.headings || ["Aspect", "Observations", "Dossier"]}
                rows={section.rows}
                tableKind="needs"
              />
            ))
          )}
        </section>

        {/* 02 - ANALYSE */}
        <div className="report-chapter-label">
          02 · Analyse clinique
        </div>

        <TableSection
          title="Besoins non satisfaits"
          headings={[
            "Besoin non satisfait",
            "Actions montrant la non-satisfaction"
          ]}
          rows={unmetRows}
        />

        <TextSection
          title="Relations entre les éléments"
          entries={relationshipRows}
        />

        <TextSection
          title="Diagnostics infirmiers réels ou actuels"
          entries={realDiagnosisRows}
        />

        <TextSection
          title="Diagnostics infirmiers à risque ou potentiels"
          entries={riskDiagnosisRows}
        />

        <div className="report-callout">
          <strong>Rappel pédagogique :</strong> la hiérarchisation des diagnostics
          relève du raisonnement de l’étudiant, fondé sur les données cliniques,
          les risques et les priorités de prise en charge. Elle ne remplace jamais
          l’évaluation d’une urgence par l’équipe soignante.
        </div>

        {/* 03 - PLANIFICATION */}
        <div className="report-chapter-label">
          03 · Planification des soins
        </div>

        <TableSection
          title="Planification des interventions"
          headings={[
            "Actions attendues par ordre de priorité",
            "Sources de difficultés",
            "Modes de suppléance",
            "Interventions"
          ]}
          rows={interventionRows}
        />

        <TableSection
          title="Problèmes médicaux et soins prescrits"
          headings={[
            "Problème médical",
            "Signes cliniques / biologiques",
            "Cause",
            "Objectifs des soins prescrits",
            "Interventions de soins",
            "Voie d’administration",
            "Effets attendus",
            "Effets secondaires à dépister"
          ]}
          rows={medicalRows}
        />

        <TableSection
          title="Plan de soins infirmiers"
          headings={headings.length === 7 ? headings : [
            "Date",
            "Problème de soins infirmiers",
            "Objectifs de soins (actions attendues)",
            "Date et heure",
            "Nature",
            "Date et heure",
            "Résultats"
          ]}
          rows={planRows}
          tableKind="care-plan"
        />

        <footer className="report-footer">
          <span>
            <strong>Démarche de soins</strong> · Document pédagogique de travail
          </span>

          <span>
            À vérifier et à compléter par l’étudiant et son encadreur
          </span>
        </footer>

      </div>
    </>
  );
}

/* ===== COMPOSANT PRINCIPAL ===== */

export function ReportPreview(props) {
  const archiveId = makeReportFingerprint(props);

  const [versions, setVersions] = useState(
    () => readReportArchive()[archiveId] || []
  );

  const [studentName, setStudentName] = useState(
    () => getEntry(props.identity, "Nom de l’étudiant")
  );

  const [school, setSchool] = useState(
    () => getEntry(props.identity, "École")
  );

  const [versionLabel, setVersionLabel] = useState("");
  const [selectedVersionId, setSelectedVersionId] = useState("");
  const [activeVersion, setActiveVersion] = useState(null);
  const [message, setMessage] = useState("");

  // Réinitialiser les informations lorsque l'on ouvre un autre dossier.
  useEffect(() => {
    const archive = readReportArchive();

    setVersions(
      Array.isArray(archive[archiveId])
        ? archive[archiveId]
        : []
    );

    setStudentName(getEntry(props.identity, "Nom de l’étudiant"));
    setSchool(getEntry(props.identity, "École"));
    setSelectedVersionId("");
    setActiveVersion(null);
    setVersionLabel("");
    setMessage("");

  }, [props, archiveId]);

  const isViewingArchive = Boolean(activeVersion);

  const archivedIdentity = activeVersion?.snapshot?.identity;

  const displayedStudentName = isViewingArchive
    ? getEntry(archivedIdentity, "Nom de l’étudiant")
    : studentName;

  const displayedSchool = isViewingArchive
    ? getEntry(archivedIdentity, "École")
    : school;

  const currentIdentity = createStudentIdentity(studentName, school);

  function createPrintableSnapshot(source, identity, date) {
    const snapshot = JSON.parse(JSON.stringify(source));

    // Éliminer la section d'identification du patient de l'archive également.
    snapshot.sections = (snapshot.sections || []).filter(section =>
      !/identification du patient/i.test(section.title || "")
    );

    // Ne conserver que les renseignements de l'étudiant.
    snapshot.identity = identity;
    snapshot.reportDate = date;

    return snapshot;
  }

  function saveCurrentVersion() {
    try {
      const createdAt = new Date().toISOString();

      const snapshot = createPrintableSnapshot(
        props,
        createStudentIdentity(studentName, school),
        createdAt
      );

      const entry = {
        id: createVersionId(),
        createdAt,
        label: versionLabel.trim() ||
          `Version du ${formatLongDate(createdAt)} à ${
            new Intl.DateTimeFormat("fr-FR", {
              hour: "2-digit",
              minute: "2-digit"
            }).format(new Date(createdAt))
          }`,
        snapshot
      };

      const archive = readReportArchive();

      const previous = Array.isArray(archive[archiveId])
        ? archive[archiveId]
        : [];

      const next = [entry, ...previous].slice(0, MAX_REPORT_VERSIONS);

      archive[archiveId] = next;

      localStorage.setItem(
        REPORT_ARCHIVE_KEY,
        JSON.stringify(archive)
      );

      setVersions(next);
      setSelectedVersionId(entry.id);
      setVersionLabel("");
      setActiveVersion(null);

      setMessage("Version enregistrée avec les informations de l’étudiant.");

    } catch (error) {
      setMessage(
        `Impossible d’enregistrer cette version : ${
          error instanceof Error
            ? error.message
            : "stockage local indisponible"
        }`
      );
    }
  }

  function openSelectedVersion() {
    const version = versions.find(
      item => item.id === selectedVersionId
    );

    if (!version) {
      setMessage("Sélectionnez une version à consulter.");
      return;
    }

    setActiveVersion(version);
    setMessage(`Aperçu de la version : ${version.label}`);
  }

  function deleteSelectedVersion() {
    const version = versions.find(
      item => item.id === selectedVersionId
    );

    if (!version) {
      setMessage("Sélectionnez une version à supprimer.");
      return;
    }

    if (!window.confirm(
      `Supprimer l’archive « ${version.label} » ? Cette action est définitive.`
    )) return;

    try {
      const next = versions.filter(
        item => item.id !== selectedVersionId
      );

      const archive = readReportArchive();

      if (next.length) {
        archive[archiveId] = next;
      } else {
        delete archive[archiveId];
      }

      localStorage.setItem(
        REPORT_ARCHIVE_KEY,
        JSON.stringify(archive)
      );

      setVersions(next);
      setSelectedVersionId("");

      if (activeVersion?.id === version.id) {
        setActiveVersion(null);
      }

      setMessage("Version archivée supprimée.");

    } catch (error) {
      setMessage(
        `Impossible de supprimer cette version : ${
          error instanceof Error
            ? error.message
            : "stockage local indisponible"
        }`
      );
    }
  }

  const displayedProps = activeVersion?.snapshot
    ? activeVersion.snapshot
    : {
        ...props,
        identity: currentIdentity,
        reportDate: new Date().toISOString()
      };

  return (
    <>
      <div
        className="report-version-toolbar"
        aria-label="Paramètres du rapport et historique des versions"
      >
        <h3 className="version-title">
          Identification de l’étudiant
        </h3>

        <div className="version-field">
          <label htmlFor="reportStudentName">
            Étudiant(e)
          </label>

          <input
            id="reportStudentName"
            type="text"
            maxLength={120}
            placeholder="Saisir votre prénom et nom"
            value={displayedStudentName}
            onChange={event => setStudentName(event.target.value)}
            disabled={isViewingArchive}
          />
        </div>

        <div className="version-field">
          <label htmlFor="reportStudentSchool">
            École / Institut
          </label>

          <input
            id="reportStudentSchool"
            type="text"
            maxLength={160}
            placeholder="Nom de votre école ou institut"
            value={displayedSchool}
            onChange={event => setSchool(event.target.value)}
            disabled={isViewingArchive}
          />
        </div>

        <p className="version-help">
          Renseignez ces deux informations avant de télécharger ou d'imprimer
          votre rapport. Elles apparaîtront sur le document final.
        </p>

        <div className="report-version-actions">

  <button
    type="button"
    id="downloadReportPdf"
  >
    <span>↓</span> Télécharger directement en PDF
  </button>

  <button
    type="button"
    id="printPreview"
    className="secondary"
  >
    Imprimer le rapport
  </button>

</div>

        <h3 className="version-title">
          Historique des rapports
        </h3>

        <div className="version-field">
          <label htmlFor="reportVersionLabel">
            Nom de la version (facultatif)
          </label>

          <input
            id="reportVersionLabel"
            type="text"
            maxLength={80}
            placeholder="Ex. Bilan initial"
            value={versionLabel}
            onChange={event => setVersionLabel(event.target.value)}
            disabled={isViewingArchive}
          />
        </div>

        <div className="version-field">
          <label htmlFor="reportVersionSelect">
            Versions archivées ({versions.length}/{MAX_REPORT_VERSIONS})
          </label>

          <select
            id="reportVersionSelect"
            value={selectedVersionId}
            onChange={event => setSelectedVersionId(event.target.value)}
          >
            <option value="">Choisir une version…</option>

            {versions.map(version => (
              <option key={version.id} value={version.id}>
                {version.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={saveCurrentVersion}
          disabled={isViewingArchive || versions.length >= MAX_REPORT_VERSIONS}
        >
          Enregistrer cette version
        </button>

        <button
          type="button"
          className="secondary"
          onClick={openSelectedVersion}
          disabled={!selectedVersionId}
        >
          Consulter
        </button>

        <button
          type="button"
          className="secondary"
          onClick={deleteSelectedVersion}
          disabled={!selectedVersionId}
        >
          Supprimer
        </button>

        {isViewingArchive && (
          <button
            type="button"
            className="secondary"
            onClick={() => setActiveVersion(null)}
          >
            Revenir au rapport actuel
          </button>
        )}

        <p className="version-help">
          Les versions sont conservées dans le navigateur utilisé.
          Elles ne sont pas encore synchronisées avec Supabase.
        </p>

        {message && (
          <p className="version-message" role="status">
            {message}
          </p>
        )}
      </div>

      <ReportDocument {...displayedProps} />
    </>
  );
}
