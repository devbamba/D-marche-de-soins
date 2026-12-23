import { useState } from "react";

function Progress({ label, filled, total, unit = "champs" }) {
  const count = total ? `${Math.min(filled, total)}/${total} ${unit}` : `0 ${unit}`;

  return (
    <em
      className={`progress-badge${total > 0 && filled === total ? " is-complete" : ""}${filled > 0 && filled < total ? " is-started" : ""}`}
      aria-label={`${label} : ${count}`}
    >
      {count}
    </em>
  );
}

function Field({ field, data, onChange, idPrefix = "f_" }) {
  const id = `${idPrefix}${field.id}`;
  const hidden = field.show && !field.show(data);
  const update = event => onChange(field.id, event.target.value);

  if (field.ty === "guide") {
    return <Guide data={data} />;
  }

  if (field.ty === "imc") {
    const weight = Number.parseFloat(data.poids);
    const height = Number.parseFloat(data.taille) / 100;
    const imc = weight > 0 && height > 0 ? weight / (height * height) : null;
    const category = imc === null ? "" : imc < 18.5 ? "Maigreur" : imc < 25 ? "Poids normal" : imc < 30 ? "Surpoids" : "Obésité";

    return (
      <div className={`fld full${hidden ? " hidden" : ""}`} data-f={field.id}>
        <span className="lab">{field.l}</span>
        <div className="imc" id="imcBox">
          {imc === null
            ? "Renseigner le poids et la taille dans les constantes du jour"
            : <><b>{imc.toFixed(1)}</b> kg/m² <span>· {category}</span></>}
        </div>
      </div>
    );
  }

  if (field.ty === "yn") {
    return (
      <div className={`fld${hidden ? " hidden" : ""}`} data-f={field.id}>
        <span className="lab">{field.l}</span>

        <div className="radios">
          {["Oui", "Non"].map(value => (
            <label key={value}>
              <input
                type="radio"
                name={field.id}
                data-k={field.id}
                value={value}
                checked={data[field.id] === value}
                onChange={update}
              />
              {value}
            </label>
          ))}
        </div>
      </div>
    );
  }

  const control = field.ty === "select" ? (
    <select
      id={id}
      data-k={field.id}
      value={data[field.id] || ""}
      onChange={update}
    >
      <option value="">Choisir…</option>
      {field.o.map(option => (
        <option key={option} value={option}>{option}</option>
      ))}
    </select>
  ) : field.ty === "area" ? (
    <textarea
      id={id}
      data-k={field.id}
      placeholder={field.ph || ""}
      value={data[field.id] || ""}
      onChange={update}
    />
  ) : (
    <input
      id={id}
      data-k={field.id}
      type={field.ty}
      min={field.min}
      max={field.max}
      step={field.step}
      placeholder={field.ph || ""}
      value={data[field.id] || ""}
      onChange={update}
    />
  );

  return (
    <div className={`fld${field.full ? " full" : ""}${hidden ? " hidden" : ""}`} data-f={field.id}>
      <label htmlFor={id} className={field.req ? "req" : ""}>
        {field.l}
      </label>
      {control}
    </div>
  );
}

function Guide({ data }) {
  const [open, setOpen] = useState(false);

  const [showFirst, showAdmission] = [
    [data.sexe === "Féminin" ? "Mme" : data.sexe === "Masculin" ? "M." : "", data.prenom, data.nom].filter(Boolean).join(" ") || "[à compléter]",
    data.age ? `${data.age} ans` : "[à compléter]",
  ];

  const patient = [
    showFirst,
    showAdmission,
    data.profession,
    data.civil?.toLowerCase(),
    data.ant_med ? `antécédents médicaux : ${data.ant_med.trim()}` : "antécédents médicaux : [à compléter]"
  ].filter(Boolean).join(", ") + ".";

  const admission = `Le patient est ${data.sexe === "Féminin" ? "admise" : "admis"} le ${data.entree ? data.entree.split("-").reverse().join("/") : "[à compléter]"} dans le service ${data.lieu || "[à compléter]"} pour ${data.diag || "[à compléter]"}.`
    .replace("Le patient", data.sexe === "Féminin" ? "La patiente" : "Le patient");

  return (
    <div className="fld full" data-f="guide">
      <button
        type="button"
        className="btn alt"
        id="guideBtn"
        aria-expanded={open}
        onClick={() => setOpen(value => !value)}
      >
        Guide de rédaction
      </button>

      {open && (
        <div id="guidePanel" className="guide">
          <p className="lab">
            Plan conseillé : écris au passé et dans l’ordre chronologique,
            sans inventer de données.
          </p>

          <div className="sug">
            <b>1. Présentation du patient</b>
            <p>{patient}</p>
            <button type="button" className="btn alt" data-ins="0">
              Insérer dans le résumé
            </button>
          </div>

          {[
            ["Mode de début", "Quand les symptômes ont-ils commencé ? Début brutal ou progressif ? Dans quelles circonstances ?"],
            ["Évolution des symptômes", "Quels symptômes, dans quel ordre, avec quelle intensité ?"],
            ["Admission", "Pourquoi consulter à ce moment-là ? Quel était l’état du patient à l’entrée ?"],
            ["Depuis l’hospitalisation", "Amélioration ou aggravation ?"],
          ].map(([title, text], index) => (
            <div className="sug" key={title}>
              <b>{index + 2}. {title}</b>
              <p>{text}</p>

              {title === "Admission" && (
                <>
                  <p><i>{admission}</i></p>
                  <button type="button" className="btn alt" data-ins="1">
                    Insérer dans le résumé
                  </button>
                </>
              )}
            </div>
          ))}

          {(data.alcool === "Oui" || data.imc) && (
            <p className="lab">
              À mentionner si pertinent : {[data.alcool === "Oui" && "consommation d’alcool", data.imc && `IMC ${data.imc}`].filter(Boolean).join(", ")}.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function GeneralData({ schema, data, onChange }) {
  let total = 0;
  let filled = 0;

  schema.forEach(section => section.f.filter(field => field.ty !== "guide" && (!field.show || field.show(data))).forEach(field => {
    total += 1;
    if (String(data[field.id] || "").trim()) filled += 1;
  }));

  return (
    <fieldset className="general-data">
      <legend>
        Renseignements généraux
        {" "}
        <Progress label="Renseignements généraux" filled={filled} total={total} />
      </legend>

      <div className="general-sections">
        {schema.map((section, index) => {
          const fields = section.f.filter(field => !field.show || field.show(data));
          const count = fields.filter(field => field.ty !== "guide" && String(data[field.id] || "").trim()).length;
          const countable = fields.filter(field => field.ty !== "guide").length;

          return (
            <details className="bes section-details" data-s={index} key={section.id}>
              <summary>
                <span>{section.t}</span>
                <Progress label={section.t} filled={count} total={countable} />
              </summary>

              <div className="grid">
                {section.f.map(field => (
                  <Field key={field.id} field={field} data={data} onChange={onChange} />
                ))}
              </div>
            </details>
          );
        })}
      </div>
    </fieldset>
  );
}

function Needs({
  needs,
  aspects,
  aspectLabelOverrides = {},
  needTableHeaderOverrides = {},
  columns,
  hints,
  data,
  onChange,
  sectionIndex
}) {
  const filledNeeds = needs.filter(([id]) =>
    aspects.some(aspect =>
      columns.some(column => String(data[`${id}_${aspect[0]}_${column[0]}`] || "").trim())
    )
  );

  return (
    <fieldset data-s={sectionIndex}>
      <legend>
        Données sur les 14 besoins fondamentaux
        {" "}
        <Progress label="Données sur les 14 besoins" filled={filledNeeds.length} total={needs.length} unit="besoins" />
      </legend>

      {needs.map(([id, title], index) => {
        const filled = aspects.reduce(
          (sum, aspect) => sum + columns.filter(column => String(data[`${id}_${aspect[0]}_${column[0]}`] || "").trim()).length,
          0
        );

        return (
          <details className="bes" key={id}>
            <summary>
              <span>{index + 1}. {title}</span>
              <em className={`cnt${filled === 6 ? " done" : filled > 0 ? " partial" : ""}`}>
                {filled}/6
              </em>
            </summary>

            <div className="bt">
              <div className="bh">
                <span>{needTableHeaderOverrides[id]?.dimensions || "Aspect"}</span>
                {columns.map(column => (
                  <span key={column[0]}>
                    {needTableHeaderOverrides[id]?.columns?.[column[0]] || column[1]}
                  </span>
                ))}
              </div>

              {aspects.map((aspect, aspectIndex) => {
                const aspectLabel = aspectLabelOverrides[id]?.[aspectIndex] || aspect[1];
                const hintLines = hints[id][aspectIndex].split("\n").filter(Boolean);

                return (
                  <div className="br" key={aspect[0]}>
                    <div className="asp">
                      <b>{aspectLabel}</b>
                      <ul className="dimension-hints">
                        {hintLines.map((line, lineIndex) => (
                          <li key={lineIndex}>{line}</li>
                        ))}
                      </ul>
                    </div>

                    {columns.map(column => {
                      const key = `${id}_${aspect[0]}_${column[0]}`;

                      return (
                        <div className="bc" key={column[0]}>
                          <span className="cap">{column[1]}</span>
                          <textarea
                            data-k={key}
                            aria-label={`${title} : ${aspectLabel} : ${column[1]}`}
                            value={data[key] || ""}
                            onChange={event => onChange(key, event.target.value)}
                          />
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </details>
        );
      })}
    </fieldset>
  );
}

/* ===== OUTILS DES LISTES DYNAMIQUES ===== */
function countRows(data, group) {
  return Math.min(Math.max(Number.parseInt(data[`${group}_n`], 10) || 1, 1), 30);
}

function diagnosticChoices(data) {
  const choices = [];

  [
    ["dreel", "Diagnostic réel"],
    ["drisk", "Diagnostic à risque"]
  ].forEach(([group, label]) => {
    for (let index = 0; index < countRows(data, group); index += 1) {
      const text = String(data[`${group}_${index}_txt`] || "").trim();

      if (!text) continue;

      choices.push({
        value: `${group}_${index}`,
        label: `${label} : ${text}`
      });
    }
  });

  return choices;
}

/* ===== AFFICHAGE DES CHAMPS ===== */
function RowField({
  id,
  label,
  type,
  value,
  onChange,
  options = []
}) {
  const fieldId = `f_${id}`;

  const evaluationOptions = [
    "À évaluer",
    "Atteint",
    "Partiellement atteint",
    "Non atteint",
    "Non évaluable"
  ];

  const decisionOptions = [
    "Maintenir le plan",
    "Poursuivre les interventions et réévaluer",
    "Réajuster le plan de soins",
    "Clore l’objectif après vérification",
    "Transmettre / alerter l’équipe"
  ];

  let control;

  if (type === "area") {
    control = (
      <textarea
        id={fieldId}
        data-k={id}
        value={value || ""}
        onChange={event => onChange(id, event.target.value)}
      />
    );

  } else if (["sel", "diagnostic"].includes(type)) {
    control = (
      <select
        id={fieldId}
        data-k={id}
        value={value || ""}
        onChange={event => onChange(id, event.target.value)}
      >
        <option value="">
          {type === "diagnostic"
            ? "Choisir un diagnostic…"
            : "Choisir…"}
        </option>

        {options.map(option => {
          const optionValue = typeof option === "string" ? option : option.value;
          const optionLabel = typeof option === "string" ? option : option.label;

          return (
            <option key={optionValue} value={optionValue}>
              {optionLabel}
            </option>
          );
        })}
      </select>
    );

  } else if (type === "evaluation") {
    control = (
      <select
        id={fieldId}
        data-k={id}
        value={value || ""}
        onChange={event => onChange(id, event.target.value)}
      >
        <option value="">Choisir l’état…</option>
        {evaluationOptions.map(option => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    );

  } else if (type === "decision") {
    control = (
      <select
        id={fieldId}
        data-k={id}
        value={value || ""}
        onChange={event => onChange(id, event.target.value)}
      >
        <option value="">Choisir une décision…</option>
        {decisionOptions.map(option => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    );

  } else {
    control = (
      <input
        id={fieldId}
        data-k={id}
        type={
          type === "datetime"
            ? "datetime-local"
            : ["date", "time"].includes(type)
              ? type
              : "text"
        }
        value={value || ""}
        onChange={event => onChange(id, event.target.value)}
      />
    );
  }

  return (
    <div className="fld">
      <label htmlFor={fieldId}>{label}</label>
      {control}
    </div>
  );
}

/* ===== GROUPES DE SAISIE DYNAMIQUES ===== */
function DynamicGroup({ name, config, count, data, onChange, needs }) {
  const allNeedOptions = needs.map(([id, title], index) => `${index + 1}. ${title}`);

  const unmetNeedOptions = Array.from(
    { length: countRows(data, "nonsat") },
    (_, index) => String(data[`nonsat_${index}_besoin`] || "").trim()
  ).filter(Boolean);

  const existingRelationNeeds = Array.from(
    { length: count },
    (_, index) => String(data[`rel_${index}_besoin`] || "").trim()
  ).filter(Boolean);

  const diagnosticOptions = name === "care" ? diagnosticChoices(data) : [];

  const relationOptions = name === "rel"
    ? [...new Set([...unmetNeedOptions, ...existingRelationNeeds])]
    : allNeedOptions;

  return (
    <div>
      <div data-g={name}>
        {Array.from({ length: count }, (_, index) => (
          <div className="dyn-row" key={`${name}-${index}`}>
            <div className="dyn-head">
              <b>{index + 1}</b>

              {count > 1 && (
                <button type="button" className="btn alt" data-del={`${name}:${index}`}>
                  Retirer
                </button>
              )}
            </div>

            {config.f.map(([key, label, type]) => {
              const id = `${name}_${index}_${key}`;

              const fieldOptions = type === "diagnostic"
                ? diagnosticOptions
                : relationOptions;

              return (
                <RowField
                  key={key}
                  id={id}
                  label={label}
                  type={type}
                  value={data[id]}
                  onChange={onChange}
                  options={fieldOptions}
                />
              );
            })}

            {name === "rel" && data[`rel_${index}_auto`] === "AUTO" && (
              <p className="lab">
                Proposition reprise du besoin non satisfait :
                vérifiez et adaptez ces données cliniques si nécessaire.
              </p>
            )}

            {name === "rel" && (
              <button
                type="button"
                className="btn alt relation-diagnosis"
                data-diagnosis-from={index}
                disabled={!(
                  String(data[`rel_${index}_prob`] || "").trim() &&
                  String(data[`rel_${index}_cause`] || "").trim() &&
                  String(data[`rel_${index}_signes`] || "").trim()
                )}
              >
                Préremplir un diagnostic réel
              </button>
            )}
          </div>
        ))}
      </div>

      <button type="button" className="btn alt" data-add={name}>
        {config.add}
      </button>
    </div>
  );
}

function InterventionPlanningTable({ count, data, onChange }) {
  const columns = [
    ["actions", "Actions attendues par ordre de priorité"],
    ["difficultes", "Sources de difficultés"],
    ["suppleance", "Modes de suppléance"],
    ["txt", "Interventions"]
  ];

  return (
    <div className="intervention-planning-scroll">
      <table className="intervention-planning-table">
        <thead>
          <tr>
            {columns.map(([, label]) => (
              <th key={label} scope="col">{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: count }, (_, index) => {
            const need = data[`nonsat_${index}_besoin`] || "";

            return (
              <tr key={`intervention-plan-${index}`}>
                {columns.map(([suffix, label], columnIndex) => {
                  const key = `int_${index}_${suffix}`;

                  return (
                    <td key={suffix} data-label={label}>
                      {columnIndex === 0 && need && (
                        <b className="intervention-planning-need">{need}</b>
                      )}
                      <textarea
                        data-k={key}
                        aria-label={`${label} — ${need || `ligne ${index + 1}`}`}
                        value={data[key] || ""}
                        onChange={event => onChange(key, event.target.value)}
                      />
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function CarePlanTable({ data, dynamic, onChange }) {
  const count = countRows(data, "care");
  const fields = Object.fromEntries(
    dynamic.care.f.map(([key, label, type]) => [key, { label, type }])
  );
  const unmetNeedOptions = Array.from(
    { length: countRows(data, "nonsat") },
    (_, index) => String(data[`nonsat_${index}_besoin`] || "").trim()
  ).filter(Boolean);
  const existingPlanNeeds = Array.from(
    { length: count },
    (_, index) => String(data[`care_${index}_besoin`] || "").trim()
  ).filter(Boolean);
  const needOptions = [...new Set([...unmetNeedOptions, ...existingPlanNeeds])];

  const renderField = (index, key) => {
    const field = fields[key];
    const id = `care_${index}_${key}`;

    return (
      <RowField
        id={id}
        label={field.label}
        type={field.type}
        value={data[id]}
        onChange={onChange}
        options={field.type === "sel" ? needOptions : []}
      />
    );
  };

  const renderDateAndTime = (index, dateKey, timeKey) => (
    <div className="care-plan-date-time">
      {renderField(index, dateKey)}
      {renderField(index, timeKey)}
    </div>
  );

  return (
    <fieldset id="care-plan-sec">
      <legend>Plan de soins infirmiers</legend>

      <div className="care-plan-form-scroll">
        <table className="care-plan-form-table">
          <colgroup>
            <col className="care-plan-date-column" />
            <col className="care-plan-problem-column" />
            <col className="care-plan-objective-column" />
            <col className="care-plan-intervention-datetime-column" />
            <col className="care-plan-intervention-nature-column" />
            <col className="care-plan-evaluation-datetime-column" />
            <col className="care-plan-results-column" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" rowSpan={2}>{fields.date.label}</th>
              <th scope="col" rowSpan={2}>{fields.besoin.label}</th>
              <th scope="col" rowSpan={2}>{fields.objectif.label}</th>
              <th scope="colgroup" colSpan={2}>Interventions</th>
              <th scope="colgroup" colSpan={2}>Évaluation</th>
            </tr>
            <tr>
              <th scope="col">Date et heure</th>
              <th scope="col">Nature</th>
              <th scope="col">Date et heure</th>
              <th scope="col">Résultats</th>
            </tr>
          </thead>
          <tbody data-g="care">
            {Array.from({ length: count }, (_, index) => (
              <tr key={`care-plan-${index}`}>
                <td data-label={fields.date.label}>
                  {renderField(index, "date")}
                  {count > 1 && (
                    <button
                      type="button"
                      className="btn alt care-plan-remove"
                      data-del={`care:${index}`}
                      aria-label={`Retirer le plan de soins ${index + 1}`}
                    >
                      Retirer
                    </button>
                  )}
                </td>
                <td data-label={fields.besoin.label}>{renderField(index, "besoin")}</td>
                <td data-label={fields.objectif.label}>{renderField(index, "objectif")}</td>
                <td className="care-plan-responsive-group">Interventions</td>
                <td data-label="Date et heure">
                  {renderDateAndTime(index, "intervention_date", "intervention_heure")}
                </td>
                <td data-label="Nature">{renderField(index, "intervention_nature")}</td>
                <td className="care-plan-responsive-group">Évaluation</td>
                <td data-label="Date et heure">
                  {renderDateAndTime(index, "evaluation_date", "evaluation_heure")}
                </td>
                <td data-label="Résultats">{renderField(index, "evaluation_resultats")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button type="button" className="btn alt" data-add="care">
        {dynamic.care.add}
      </button>
    </fieldset>
  );
}

/* ===== ÉCRANS DU FORMULAIRE ===== */
export function FormScreens({
  stage,
  schema,
  needs,
  aspects,
  aspectLabelOverrides,
  needTableHeaderOverrides,
  columns,
  hints,
  dynamic,
  data,
  onChange,
  filledNeeds
}) {
  if (stage === 0) {
    return (
      <>
        <GeneralData schema={schema} data={data} onChange={onChange} />

        <Needs
          needs={needs}
          aspects={aspects}
          aspectLabelOverrides={aspectLabelOverrides}
          needTableHeaderOverrides={needTableHeaderOverrides}
          columns={columns}
          hints={hints}
          data={data}
          onChange={onChange}
          sectionIndex={schema.length}
        />
      </>
    );
  }

  if (stage === 1) {
    const count = countRows(data, "nonsat");

    const selected = new Set(
      Array.from({ length: count }, (_, index) => data[`nonsat_${index}_besoin`]).filter(Boolean)
    );

    const suggestions = filledNeeds().filter(([id]) =>
      !selected.has(`${needs.findIndex(([needId]) => needId === id) + 1}. ${needs.find(([needId]) => needId === id)?.[1]}`)
    );

    const unmetNeedLabels = Array.from(
      { length: count },
      (_, index) => String(data[`nonsat_${index}_besoin`] || "").trim()
    ).filter(Boolean);

    return (
      <>
        <fieldset id="nonsat-sec">
          <legend>Besoins non satisfaits</legend>

          <p className="diag-format">
            Suggestions fondées sur les informations déjà saisies dans les
            14 besoins. Une donnée renseignée ne signifie pas automatiquement
            que le besoin est non satisfait : vérifiez chaque proposition.
          </p>

          <div className="need-suggestions" data-need-suggestions>
            {suggestions.length > 0 && (
              <>
                <p className="suggestion-title">Besoins renseignés à examiner :</p>

                {suggestions.map(([id, title]) => (
                  <button
                    key={id}
                    type="button"
                    className="btn alt need-suggestion"
                    data-suggest-need={id}
                  >
                    Proposer : {needs.findIndex(([needId]) => needId === id) + 1}. {title}
                  </button>
                ))}
              </>
            )}
          </div>

          <DynamicGroup
            name="nonsat"
            config={dynamic.nonsat}
            count={count}
            data={data}
            onChange={onChange}
            needs={needs}
          />
        </fieldset>

        <fieldset id="relation-sec">
          <legend>Analyse clinique : relation entre les éléments</legend>

          <p className="lab">
            Sélectionnez un besoin déjà déclaré non satisfait. Les actions saisies
            pour ce besoin pourront être proposées automatiquement comme données
            cliniques. Vérifiez-les avant de formuler un diagnostic.
          </p>

          {unmetNeedLabels.length === 0 && (
            <p className="diag-format">
              Aucun besoin non satisfait n’est encore renseigné. Ajoutez d’abord
              un besoin dans la section précédente.
            </p>
          )}

          <DynamicGroup
            name="rel"
            config={dynamic.rel}
            count={countRows(data, "rel")}
            data={data}
            onChange={onChange}
            needs={needs}
          />
        </fieldset>

        <fieldset id="diagnostics-sec">
          <legend>Diagnostics infirmiers</legend>

          <h3 className="dyn-h">Réels et actuels</h3>

          <p className="diag-format">
            Format : [Problème] + lié à + [Étiologie/Cause] + se manifestant
            par + [Signes et symptômes]. Vérifiez que chaque élément est
            justifié par les données du recueil.
          </p>

          <DynamicGroup
            name="dreel"
            config={dynamic.dreel}
            count={countRows(data, "dreel")}
            data={data}
            onChange={onChange}
            needs={needs}
          />

          <h3 className="dyn-h">À risque ou potentiels</h3>

          <p className="diag-format">
            Format : [Risque de…] + lié à + [Facteurs de risque].
            Un diagnostic de risque se justifie par des facteurs de risque
            et non par des manifestations déjà présentes.
          </p>

          <DynamicGroup
            name="drisk"
            config={dynamic.drisk}
            count={countRows(data, "drisk")}
            data={data}
            onChange={onChange}
            needs={needs}
          />

        </fieldset>
      </>
    );
  }

  if (stage === 2) {
    const count = countRows(data, "nonsat");

    return (
      <>
        <fieldset id="interventions-sec">
          <legend>Planification des interventions</legend>

          <InterventionPlanningTable
            count={count}
            data={data}
            onChange={onChange}
          />
        </fieldset>

        <CarePlanTable
          data={data}
          dynamic={dynamic}
          onChange={onChange}
        />

      </>
    );
  }

  return null;
  /* return (
    <fieldset id="documentation">
      <legend>Documentation</legend>

      <div className="documentation-content">
        <p>Mode d’emploi rapide :</p>

        <ul>
          <li>
            Renseignez les données du patient et les sections ; les champs
            marqués d’un astérisque (*) sont obligatoires.
          </li>

          <li>
            Suivez les quatre étapes avec les boutons « Continuer » et
            « Précédent » ; vous pouvez aussi utiliser les étapes en haut
            pour naviguer directement.
          </li>

          <li>
            Les indicateurs affichent le nombre de champs renseignés par
            section ; une alerte signale les besoins non satisfaits sans objectif.
          </li>

          <li>
            Cliquez sur « Enregistrer le dossier » : retrouvez-le ensuite
            dans « Mes dossiers enregistrés », accessible depuis le menu
            de navigation.
          </li>

          <li>
            « Exporter le dossier en PDF » ouvre un aperçu en paysage,
            à imprimer ou à enregistrer. La fiche comporte des lignes à
            compléter pour le nom de l’étudiant et son école.
          </li>

          <li>
            Dans « Besoins non satisfaits », examinez les propositions
            provenant des besoins renseignés ; confirmez seulement celles
            qui sont réellement non satisfaites.
          </li>

          <li>
            Dans « Relation entre les éléments », associez un problème
            et une cause puis préremplissez un diagnostic réel à compléter
            avec les signes et symptômes.
          </li>

          <li>
            Dans la planification structurée, rattachez chaque plan à un
            diagnostic, formulez un objectif mesurable et distinguez rôle
            propre, prescription et collaboration.
          </li>

          <li>
            « Sauvegarder (JSON) » crée un fichier de secours de tous
            les dossiers ; « Restaurer » le recharge.
          </li>

          <li>
            Pour l’installation, ouvrez d’abord l’application en ligne avec
            une adresse HTTPS : utilisez « Installer l’application » quand
            le bouton apparaît, ou le menu du navigateur (« Installer » /
            « Ajouter à l’écran d’accueil »). Sur iPhone/iPad, utilisez
            Safari puis Partager &gt; Sur l’écran d’accueil.
          </li>

          <li>
            Une première ouverture avec connexion est nécessaire pour
            mettre l’application en cache. Ensuite, elle peut s’ouvrir
            hors ligne sur ce même appareil et dans ce même navigateur.
          </li>

          <li>
            Version de démonstration : utilisez uniquement des patients fictifs.
          </li>
        </ul>
      </div>
    </fieldset>
  ); */
}
