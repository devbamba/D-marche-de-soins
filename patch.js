// Correctif « comptes séparés étudiant / encadreur » — à exécuter UNE SEULE FOIS à la racine du projet :
//   node patch-comptes.mjs
// Il modifie app.js, src/AdminPanel.jsx et style.css. Rien n'est écrit si un repère est introuvable.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

function fail(message) {
  console.error("\n✗ " + message + "\nAucun fichier n’a été modifié.");
  process.exit(1);
}

function load(path) {
  if (!existsSync(path)) fail("Fichier introuvable : " + path + " (lancez le script à la racine du projet).");
  const raw = readFileSync(path, "utf8");
  return { crlf: raw.includes("\r\n"), text: raw.replace(/\r\n/g, "\n") };
}

function save(path, file) {
  writeFileSync(path, file.crlf ? file.text.replace(/\n/g, "\r\n") : file.text, "utf8");
}

function replaceOnce(file, label, pattern, replacement) {
  const count = typeof pattern === "string"
    ? file.text.split(pattern).length - 1
    : (file.text.match(new RegExp(pattern.source, "g")) || []).length;
  if (count !== 1) {
    fail("Repère « " + label + " » trouvé " + count + " fois (attendu : 1). Le fichier a sans doute été modifié depuis.");
  }
  file.text = file.text.replace(pattern, () => replacement);
}

const app = load("app.js");
const admin = load("src/AdminPanel.jsx");
const css = load("style.css");

if (app.text.includes("function openRoleHome")) {
  console.log("Les modifications sont déjà appliquées. Rien à faire.");
  process.exit(0);
}

/* 1. Données locales séparées par compte (brouillon et dossiers en cache) */
replaceOnce(
  app,
  "import des clés locales",
  'import { DRAFT_KEY, RECORDS_KEY, migrateAccountLocalData } from "./src/lib/localData.js";',
  [
    'import { DRAFT_KEY as BASE_DRAFT_KEY, RECORDS_KEY as BASE_RECORDS_KEY, migrateAccountLocalData } from "./src/lib/localData.js";',
    "/* Chaque compte a ses propres clés de stockage : plus de mélange entre étudiant et encadreur sur un même appareil. */",
    "let DRAFT_KEY = BASE_DRAFT_KEY;",
    "let RECORDS_KEY = BASE_RECORDS_KEY;"
  ].join("\n")
);

/* 2. Démarrage selon le rôle */
const ROLE_FUNCTIONS = String.raw`/* ===== COMPTES : chaque rôle a son propre espace ===== */
function viewAllowed(view){
  if(appRole==="admin") return view==="admin";
  if(appRole==="supervisor") return view==="supervisor";
  return view==="records";
}
function openRoleHome(role){
  if(role==="supervisor"){
    setSupervisorMode(true);
    setRecordsView(true);
  }else if(role==="admin"){
    setSupervisorMode(false);
    window.dispatchEvent(new CustomEvent("demarche:view",{detail:{view:"admin"}}));
  }else{
    setSupervisorMode(false);
  }
}
`;
replaceOnce(
  app,
  "démarrage",
  'export function initializeLegacyApp({role="student"}={}){',
  ROLE_FUNCTIONS + 'export function initializeLegacyApp({role="student",userId=null}={}){'
);
replaceOnce(
  app,
  "rôle courant",
  "appRole=role;",
  'appRole=role;\n  if(userId){\n    RECORDS_KEY=BASE_RECORDS_KEY+"."+userId;\n    DRAFT_KEY=BASE_DRAFT_KEY+"."+userId;\n  }'
);
replaceOnce(app, "regroupement des comptes", "migrateAccountLocalData();", "if(!userId) migrateAccountLocalData();");
replaceOnce(app, "anciens comptes de démonstration", "migrateActiveAccountData();", "if(!userId) migrateActiveAccountData();");
replaceOnce(app, "fin du démarrage", "enableOfflineApp();", "enableOfflineApp();\n  openRoleHome(role);");

/* 3. Un rôle ne peut ouvrir que ses propres vues */
replaceOnce(
  app,
  "navigation par rôle",
  'setSupervisorMode(t.dataset.view==="supervisor" && (appRole==="supervisor" || appRole==="admin"));',
  'if(!viewAllowed(t.dataset.view)) return;\n      setSupervisorMode(t.dataset.view==="supervisor" && appRole==="supervisor");'
);

/* 4. L'étudiant n'envoie plus sa correction ni son statut : il enregistre seulement son travail */
replaceOnce(
  app,
  "enregistrement du dossier",
  /status:record\.status,\s*section_corrections:record\.sectionCorrections,\s*correction:record\.correction,\s*feedback:record\.feedback,\s*note:record\.note===""\?null:record\.note,\s*reviewed_at:record\.reviewedAt,\s*updated_at:savedAt,\s*submitted_at:record\.status==="submitted"\?savedAt:null/,
  "updated_at:savedAt"
);

/* 5. Envoi à l'encadreur : direct, sans fichier à transmettre */
const SEND_FUNCTION = String.raw`async function sendRecordToSupervisor(id){
  const records=readRecords();
  const record=records.find(item=>item.id===id);
  if(!record) throw new Error("Ce dossier n’existe plus dans le stockage local.");
  let assigned=true;
  if(supabaseConfigured){
    const now=new Date().toISOString();
    const {data:updated,error}=await supabase.from("records").update({status:"submitted",submitted_at:now,updated_at:now}).eq("id",id).select("id,supervisor_id");
    if(error) throw error;
    if(!updated||!updated.length) throw new Error("Enregistrez d’abord le dossier avant de l’envoyer.");
    assigned=Boolean(updated[0].supervisor_id);
  }else{
    record.status="submitted";
    localStorage.setItem(recordsKey(),JSON.stringify(records));
  }
  await refreshRecords();
  return assigned;
}
`;
replaceOnce(app, "fonction d’envoi", "async function submitRecord(id){", SEND_FUNCTION + "async function submitRecord(id){");
replaceOnce(app, "envoi : mise à jour", 'await updateRecordReview(id,"submitted","");', "const assigned=await sendRecordToSupervisor(id);");
replaceOnce(
  app,
  "envoi : message",
  /exportOneRecord\(id,"Dossier soumis[^"]*"\);/,
  'setAppMessage(assigned?"Votre travail a été envoyé à l’encadreur.":"Votre travail est marqué comme envoyé, mais aucun encadreur ne vous a encore été attribué. Contactez l’administrateur.",assigned);'
);
save("app.js", app);

/* 6. Administration : l'encadreur est rattaché à l'étudiant (donc aussi à ses futurs dossiers) */
replaceOnce(
  admin,
  "attribution",
  'const {error} = await supabase.from("records").update({supervisor_id: selectedSupervisor}).eq("student_id", selectedStudent);',
  [
    'const {error: profileError} = await supabase.from("profiles").update({supervisor_id: selectedSupervisor}).eq("id", selectedStudent);',
    '    const {error} = profileError ? {error: profileError} : await supabase.from("records").update({supervisor_id: selectedSupervisor}).eq("student_id", selectedStudent);'
  ].join("\n")
);
save("src/AdminPanel.jsx", admin);

/* 7. Badge du rôle */
if (!css.text.includes(".role-badge")) {
  css.text = css.text.replace(/\s*$/, "\n") +
    "\n/* ===== Badge du rôle (étudiant, encadreur, administrateur) ===== */\n" +
    ".role-badge{display:inline-block;margin:2px 0 0;padding:2px 9px;border-radius:999px;background:var(--soft);color:var(--acc);font-size:.72rem;font-weight:700}\n";
  save("style.css", css);
}

console.log("✓ app.js, src/AdminPanel.jsx et style.css mis à jour.");
console.log("  Étapes suivantes : remplacez src/AppShell.jsx et src/NavigationMenu.jsx par les fichiers fournis,");
console.log("  exécutez 006_separation_roles.sql dans Supabase, puis lancez « npm run dev ».");