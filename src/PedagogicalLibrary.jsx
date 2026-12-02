import { useMemo, useState } from "react";
import { pedagogicalLibrary } from "./data/pedagogicalLibrary.js";

function copyText(item) {
  return [
    item.title,
    `Contexte : ${item.context}`,
    `Modèle : ${item.content}`,
    `Objectif : ${item.objective}`,
    `Interventions :\n${item.interventions.map(intervention => `- ${intervention}`).join("\n")}`
  ].join("\n\n");
}

function normalizeSearchText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
}

function resourceSearchText(item) {
  return normalizeSearchText(JSON.stringify(item));
}

export function PedagogicalLibrary() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Toutes");
  const [need, setNeed] = useState("Tous les besoins");
  const [level, setLevel] = useState("Tous les niveaux");
  const [selectedId, setSelectedId] = useState(pedagogicalLibrary[0]?.id || "");
  const [copyMessage, setCopyMessage] = useState("");

  const categories = useMemo(
    () => ["Toutes", ...new Set(pedagogicalLibrary.map(item => item.category))],
    []
  );
  const needs = useMemo(
    () => ["Tous les besoins", ...new Set(pedagogicalLibrary.flatMap(item => item.needs || []))],
    []
  );
  const levels = ["Tous les niveaux", "Débutant", "Intermédiaire", "Avancé"];

  const results = useMemo(() => {
    const queryTerms = normalizeSearchText(query).trim().split(/\s+/).filter(Boolean);
    return pedagogicalLibrary.filter(item => {
      const matchesCategory = category === "Toutes" || item.category === category;
      const matchesNeed = need === "Tous les besoins" || (item.needs || []).includes(need);
      const matchesLevel = level === "Tous les niveaux" || item.level === level;
      const searchable = resourceSearchText(item);
      const matchesQuery = queryTerms.every(term => searchable.includes(term));
      return matchesCategory && matchesNeed && matchesLevel && matchesQuery;
    });
  }, [category, level, need, query]);

  const selected = results.find(item => item.id === selectedId) || results[0] || null;

  async function handleCopy() {
    if (!selected) return;
    const text = copyText(selected);
    try {
      await navigator.clipboard.writeText(text);
      setCopyMessage("Modèle copié dans le presse-papiers.");
    } catch {
      setCopyMessage("La copie automatique n’est pas disponible dans ce navigateur.");
    }
    window.setTimeout(() => setCopyMessage(""), 3000);
  }

  return (
    <main className="library-page" aria-labelledby="libraryTitle">
      <header className="library-header">
        <div>
          <p className="workflow-kicker">Ressources pédagogiques</p>
          <h2 id="libraryTitle">Bibliothèque pédagogique</h2>
          <p>
            Consultez des exemples fictifs pour guider votre raisonnement. Adaptez
            toujours les modèles aux données réellement recueillies.
          </p>
        </div>
        <span className="library-disclaimer">Exemples fictifs · à vérifier avec l’encadreur</span>
      </header>

      <div className="library-toolbar">
        <label className="library-search">
          <span>Rechercher</span>
          <input
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Ex. respiration, douleur, objectif…"
          />
        </label>
        <label className="library-filter">
          <span>Catégorie</span>
          <select value={category} onChange={event => setCategory(event.target.value)}>
            {categories.map(option => <option key={option}>{option}</option>)}
          </select>
        </label>
        <label className="library-filter">
          <span>Besoin fondamental</span>
          <select value={need} onChange={event => setNeed(event.target.value)}>
            {needs.map(option => <option key={option}>{option}</option>)}
          </select>
        </label>
        <label className="library-filter">
          <span>Niveau</span>
          <select value={level} onChange={event => setLevel(event.target.value)}>
            {levels.map(option => <option key={option}>{option}</option>)}
          </select>
        </label>
      </div>

      <div className="library-layout">
        <aside className="library-results" aria-label="Modèles disponibles">
          <p className="library-results-count">{results.length} ressource(s)</p>
          {results.length === 0 ? (
            <p className="empty-records">Aucun modèle ne correspond à votre recherche.</p>
          ) : results.map(item => (
            <button
              type="button"
              className={`library-result${selected?.id === item.id ? " is-selected" : ""}`}
              key={item.id}
              onClick={() => setSelectedId(item.id)}
            >
              <span>{item.category}</span>
              <strong>{item.title}</strong>
              <small>{item.tags.join(" · ")}</small>
            </button>
          ))}
        </aside>

        <article className="library-detail">
          {selected ? (
            <>
              <div className="library-detail-heading">
                <div>
                  <p className="workflow-kicker">{selected.category}</p>
                  <h3>{selected.title}</h3>
                </div>
                <button type="button" className="btn alt" onClick={handleCopy}>Copier le modèle</button>
              </div>
              {copyMessage && <p className="library-copy-message" role="status">{copyMessage}</p>}
              <p className="library-context"><strong>Contexte fictif :</strong> {selected.context}</p>
              <section>
                <h4>Modèle de formulation</h4>
                <p className="library-example">{selected.content}</p>
              </section>
              <section>
                <h4>Exemple d’objectif</h4>
                <p>{selected.objective}</p>
              </section>
              <section>
                <h4>Interventions possibles</h4>
                <ul>{selected.interventions.map(intervention => <li key={intervention}>{intervention}</li>)}</ul>
              </section>
              <p className="library-adaptation">
                Cet exemple ne doit pas être copié automatiquement dans un dossier réel :
                vérifiez la situation, les prescriptions, les protocoles et les consignes de votre établissement.
              </p>
            </>
          ) : <p className="empty-records">Sélectionnez une ressource pour afficher son contenu.</p>}
        </article>
      </div>
    </main>
  );
}
