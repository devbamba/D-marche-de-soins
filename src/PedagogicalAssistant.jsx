function rowCount(data, group) {
  return Math.min(Math.max(Number.parseInt(data[`${group}_n`], 10) || 1, 1), 30);
}

function filled(value) {
  return String(value || "").trim().length > 0;
}

export function PedagogicalAssistant({ data, schema }) {
  const checks = [];
  const requiredMissing = schema
    .flatMap(section => section.f)
    .filter(field => field.req && !filled(data[field.id]));

  if (requiredMissing.length > 0) {
    checks.push({
      type: "attention",
      title: "Champs obligatoires à compléter",
      detail: requiredMissing.map(field => field.l).join(", "),
      tip: "Complétez ces informations avant de considérer le dossier comme finalisé."
    });
  }

  for (let index = 0; index < rowCount(data, "nonsat"); index += 1) {
    const need = String(data[`nonsat_${index}_besoin`] || "").trim();
    if (!need) continue;

    const missing = [];
    if (!filled(data[`nonsat_${index}_rang`])) missing.push("un rang");
    if (!filled(data[`nonsat_${index}_priorite`])) missing.push("un niveau de priorité");
    if (!filled(data[`nonsat_${index}_justif`])) missing.push("une justification");

    if (missing.length > 0) {
      checks.push({
        type: "attention",
        title: `Priorité à préciser : ${need}`,
        detail: `Il manque ${missing.join(", ")}.`,
        tip: "La priorité doit être argumentée à partir des données réellement recueillies."
      });
    }

    if (!filled(data[`obj_${index}_txt`])) {
      checks.push({
        type: "suggestion",
        title: `Objectif à formuler : ${need}`,
        detail: "Aucun objectif de soins n’est encore renseigné pour ce besoin.",
        tip: "Décrivez un résultat attendu, observable et associé à un délai."
      });
    }

    if (!filled(data[`int_${index}_txt`])) {
      checks.push({
        type: "suggestion",
        title: `Interventions à préciser : ${need}`,
        detail: "Aucune intervention n’est encore renseignée pour ce besoin.",
        tip: "Reliez chaque intervention à une donnée recueillie et au rôle infirmier."
      });
    }
  }

  for (let index = 0; index < rowCount(data, "rel"); index += 1) {
    const values = ["besoin", "prob", "cause", "signes"];
    const hasContent = values.some(key => filled(data[`rel_${index}_${key}`]));
    const complete = values.every(key => filled(data[`rel_${index}_${key}`]));
    if (hasContent && !complete) {
      checks.push({
        type: "attention",
        title: `Analyse clinique incomplète (ligne ${index + 1})`,
        detail: "Le besoin, le problème, la cause et les signes doivent être vérifiés.",
        tip: "Distinguez ce qui est observé, la cause supposée et les signes qui justifient l’analyse."
      });
    }
  }

  const planReferences = new Set();
  for (let index = 0; index < rowCount(data, "care"); index += 1) {
    const reference = String(data[`care_${index}_diagnostic`] || "").trim();
    if (reference) planReferences.add(reference);
  }

  ["dreel", "drisk"].forEach(group => {
    for (let index = 0; index < rowCount(data, group); index += 1) {
      if (!filled(data[`${group}_${index}_txt`])) continue;
      if (!planReferences.has(`${group}_${index}`)) {
        checks.push({
          type: "suggestion",
          title: "Diagnostic à relier à un plan",
          detail: `« ${String(data[`${group}_${index}_txt`]).slice(0, 120)} » n’est associé à aucun plan structuré.`,
          tip: "Si ce diagnostic est retenu, rattachez-le à un objectif, un indicateur et des interventions."
        });
      }
    }
  });

  const attentionCount = checks.filter(check => check.type === "attention").length;

  return (
    <section className="pedagogical-assistant" aria-labelledby="assistantTitle">
      <div className="pedagogical-assistant-heading">
        <div>
          <p className="workflow-kicker">Relecture pédagogique</p>
          <h3 id="assistantTitle">Assistant de vérification</h3>
        </div>
        <span className={`assistant-status${attentionCount ? " has-attention" : ""}`}>
          {checks.length ? `${checks.length} point(s) à relire` : "Dossier bien renseigné"}
        </span>
      </div>
      <p className="assistant-intro">
        Ces indications portent sur la structure du dossier. Elles ne remplacent pas
        l’analyse clinique, les protocoles ni la validation de l’encadreur.
      </p>
      {checks.length === 0 ? (
        <p className="assistant-success">Aucun point de structure n’a été détecté. Relisez tout de même les données avant l’envoi.</p>
      ) : (
        <ul className="assistant-checks">
          {checks.map((check, index) => (
            <li className={`assistant-check is-${check.type}`} key={`${check.title}-${index}`}>
              <strong>{check.title}</strong>
              <span>{check.detail}</span>
              <small>Piste : {check.tip}</small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
