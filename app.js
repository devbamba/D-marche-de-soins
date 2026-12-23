import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { NavigationMenu } from "./src/NavigationMenu.jsx";
import { WizardScreen } from "./src/WizardScreen.jsx";
import { ReportPreview } from "./src/ReportPreview.jsx";
import { supabase, supabaseConfigured } from "./src/lib/supabaseClient.js";
import { DRAFT_KEY, RECORDS_KEY, TRASH_KEY, migrateAccountLocalData } from "./src/lib/localData.js";

/* ===== 1. CONFIGURATION ===== */
const OPT = {
  sexe:["Masculin","Féminin"],
  religion:["Musulman(e)","Chrétien(ne)","Animiste","Autre"],
  civil:["Célibataire","Marié(e)","Veuf / Veuve","Divorcé(e)"],
  menage:["Monogame","Polygame","Autre"]
};

const S = [
 {id:"a", t:"Identification du patient", f:[
  {id:"prenom",l:"Prénom",ty:"text",req:1},
  {id:"nom",l:"Nom",ty:"text",req:1},
  {id:"age",l:"Âge (ans)",ty:"number",req:1,min:0,max:120},
  {id:"sexe",l:"Sexe",ty:"select",o:OPT.sexe,req:1},
  {id:"religion",l:"Religion",ty:"select",o:OPT.religion},
  {id:"ethnie",l:"Ethnie",ty:"text"},
  {id:"civil",l:"État civil",ty:"select",o:OPT.civil},
  {id:"menage",l:"Type de ménage",ty:"select",o:OPT.menage},
  {id:"profession",l:"Profession",ty:"text"},
  {id:"travail",l:"Lieu de travail",ty:"text"},
  {id:"adresse",l:"Adresse du domicile",ty:"text",full:1},
  {id:"entree",l:"Date d’entrée",ty:"date",req:1},
  {id:"lieu",l:"Lieu d’hospitalisation (service)",ty:"text",req:1},
  {id:"perception_maladie",l:"Perception par le client de sa maladie",ty:"area",full:1},
  {id:"diag",l:"Diagnostic d’entrée",ty:"text",req:1,full:1}
 ]},
 {id:"b", t:"Antécédents", f:[
  {id:"ant_med",l:"Personnels : médicaux",ty:"area",full:1},
  {id:"ant_chir",l:"Personnels : chirurgicaux",ty:"area",full:1},
  {id:"ant_obs",l:"Personnels : obstétricaux",ty:"area",full:1,show:d=>d.sexe==="Féminin"},
  {id:"ant_fam",l:"Familiaux",ty:"area",full:1}
 ]},
 {id:"c", t:"Modes de vie", f:[
  {id:"imc",l:"Obésité : IMC",ty:"imc",full:1},
  {id:"alcool",l:"Alcoolisme",ty:"yn"},
  {id:"sport",l:"Pratique du sport",ty:"yn"},
  {id:"sport_freq",l:"Fréquence du sport",ty:"text",show:d=>d.sport==="Oui",full:1},
  {id:"alim",l:"Habitudes alimentaires",ty:"area",full:1}
 ]},
 {id:"d", t:"Résumé de l’histoire de la maladie", f:[
  {id:"histoire",l:"Résumé",ty:"area",full:1,req:1}
 ]},
 {id:"e", t:"Examen clinique", f:[
  {id:"examen",l:"Observations de l’examen clinique",ty:"area",full:1}
 ]},
 {id:"f", t:"Constantes du jour", f:[
  {id:"c_date",l:"Date et heure",ty:"datetime-local"},
  {id:"temp",l:"Température (°C)",ty:"number",step:"0.1",min:30,max:45},
  {id:"ta",l:"Tension artérielle (mmHg)",ty:"text",ph:"ex. 120/80"},
  {id:"pouls",l:"Pouls (bpm)",ty:"number",min:20,max:250},
  {id:"fr",l:"Fréquence respiratoire (/min)",ty:"number",min:4,max:80},
  {id:"spo2",l:"SpO₂ (%)",ty:"number",min:50,max:100},
  {id:"glycemie",l:"Glycémie (g/L)",ty:"number",min:0,max:10,step:"0.01"},
  {id:"diurese",l:"Diurèse (mL/24 h)",ty:"number",min:0,max:10000,step:"1"},
  {id:"poids",l:"Poids (kg)",ty:"number",min:1,max:300,step:"0.1"},
  {id:"taille",l:"Taille (cm)",ty:"number",min:30,max:250}
 ]},
 {id:"g", t:"Données supplémentaires", f:[
  {id:"supp",l:"Données paracliniques…",ty:"area",ph:"Autres informations utiles : ",full:1}
 ]}
];

/* ===== 2. ÉTAT ===== */
const data = {};
const $ = s => document.querySelector(s);
const APPEARANCE_KEY = "demarcheSoins.appearance.v1";
const systemAppearanceQuery = window.matchMedia("(prefers-color-scheme: dark)");

let currentRecordId = null;
let deferredInstallPrompt = null;
let currentWizardStep = 0;
let navigationCloseTimer = null;
let navigationRoot = null;
let navigationResetKey = 0;
let wizardRoot = null;
let appRole = "student";
let reportRoot = null;
let visibleRecords = [];
let supervisorViewActive = false;

const WIZARD_STEPS = [
  {title:"Recueil",description:"Rassemblez les renseignements généraux et les données sur les besoins fondamentaux."},
  {title:"Analyse",description:"Repérez les besoins non satisfaits, établissez les liens et formulez les diagnostics."},
  {title:"Planification",description:"Définissez les objectifs, les interventions et le plan de soins."},
  {title:"Finalisation",description:"Relisez les consignes, enregistrez le dossier ou préparez son export PDF."}
];

function applyAppearance(appearance){
  const root=document.documentElement;
  if(appearance==="system") delete root.dataset.theme;
  else root.dataset.theme=appearance;

  const dark=appearance==="dark"||(appearance==="system"&&systemAppearanceQuery.matches);
  const themeColor=document.querySelector('meta[name="theme-color"]');

  if(themeColor) themeColor.content=dark?"#10348f":"#123caa";
}

systemAppearanceQuery.addEventListener("change",event=>{
  if(!document.documentElement.dataset.theme){
    const themeColor=document.querySelector('meta[name="theme-color"]');
    if(themeColor) themeColor.content=event.matches?"#10348f":"#123caa";
  }
});

function initializeAppearance(){
  let appearance="system";

  try{
    const saved=localStorage.getItem(APPEARANCE_KEY);
    if(saved==="light"||saved==="dark"||saved==="system") appearance=saved;
  }catch(error){
    setAppMessage(`Impossible de charger la préférence d’apparence : ${error instanceof Error?error.message:"stockage indisponible"}`);
  }

  applyAppearance(appearance);
}

function closeNavigationMenu({restoreFocus=false}={}){
  const nav=$("#nav");

  if(navigationCloseTimer) window.clearTimeout(navigationCloseTimer);

  nav.classList.remove("is-open");
  nav.inert=true;
  nav.setAttribute("aria-hidden","true");

  if(navigationRoot) navigationRoot.render(createElement(NavigationMenu,{key:++navigationResetKey,role:appRole}));

  navigationCloseTimer=window.setTimeout(()=>{
    if(!nav.classList.contains("is-open")) nav.classList.add("hidden");
    navigationCloseTimer=null;
  },360);

  const trigger = $("#accountTrigger") || $("#menuToggle");
  if(trigger){
    trigger.setAttribute("aria-expanded","false");
    trigger.setAttribute("aria-label","Ouvrir le menu du compte");
  }

  if(restoreFocus && trigger) trigger.focus();
}

async function setRecordsView(show){
  if(show){
    try{
      await refreshRecords();
    }catch(error){
      setAppMessage(`Impossible de charger les dossiers : ${error instanceof Error?error.message:"données illisibles"}`);
    }
  }

  window.dispatchEvent(new CustomEvent("demarche:view",{detail:{view:show?"records":"app"}}));
  window.scrollTo({top:0,behavior:"auto"});
}

function readJSON(key, fallback){
  const raw=localStorage.getItem(key);
  return raw===null?fallback:JSON.parse(raw);
}

function makeId(){
  return crypto.randomUUID
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
}

function recordsKey(){ return RECORDS_KEY; }
function draftKey(){ return DRAFT_KEY; }
function readRecords(){ return readJSON(RECORDS_KEY,[]); }

function setAppMessage(text,ok=false,kind=""){
  const m=$("#msg");
  m.textContent=text;
  m.classList.toggle("ok",ok&&!!text);

  if(kind) m.dataset.kind=kind;
  else delete m.dataset.kind;
}

function readableError(error,fallback="erreur inconnue"){
  if(error&&typeof error.message==="string"&&error.message.trim()) return error.message;
  if(error&&typeof error.details==="string"&&error.details.trim()) return error.details;
  if(error&&typeof error.hint==="string"&&error.hint.trim()) return error.hint;
  return fallback;
}

function migrateActiveAccountData(){
  const userId=sessionStorage.getItem("demarcheSoins.demo.user");
  if(!userId) return;

  try{
    const users=readJSON("demarcheSoins.demo.users.v1",[]);
    if(!Array.isArray(users)||!users.some(user=>user.id===userId)) return;

    const oldRecords=localStorage.getItem(`demarcheSoins.demo.records.${userId}`);
    const oldDraft=localStorage.getItem(`demarcheSoins.demo.draft.${userId}`);

    if(localStorage.getItem(RECORDS_KEY)===null&&oldRecords!==null) localStorage.setItem(RECORDS_KEY,oldRecords);
    if(localStorage.getItem(DRAFT_KEY)===null&&oldDraft!==null) localStorage.setItem(DRAFT_KEY,oldDraft);

  }catch(error){
    setAppMessage(`Les anciens dossiers de démonstration n’ont pas pu être importés : ${error instanceof Error?error.message:"stockage local indisponible"}`);
  }
}

/* ===== 3. AFFICHAGE ===== */
function build(){
  $("#nav").inert=true;
  $("#nav").setAttribute("aria-hidden","true");

  navigationRoot=createRoot($("#nav"));
  navigationRoot.render(createElement(NavigationMenu,{role:appRole}));

  migrateHistoryTemplate();
  syncHistoryTemplate();
  setupWizard();
  update();
}

function setupWizard(){
  wizardRoot=createRoot($("#form"));

  const formProps={
    schema:S,
    needs:BESOINS,
    aspects:ASPECTS,
    aspectLabelOverrides:ASPECT_LABEL_OVERRIDES,
    needTableHeaderOverrides:NEED_TABLE_HEADER_OVERRIDES,
    columns:COLS,
    hints:HINTS,
    dynamic:DYN,
    data:{...data},

    onChange:(key,value)=>{
      const previousValue=data[key];
      data[key]=value;

   // Actualiser automatiquement les actions lorsque les données
// d'un besoin fondamental sont modifiées.
const needDataMatch=key.match(
  /^(.+)_(bio|psy|socio)_(obs|dos)$/
);

if(needDataMatch){
  const needId=needDataMatch[1];

  const needIndex=BESOINS.findIndex(
    ([id])=>id===needId
  );

  if(needIndex!==-1){
    const needLabel=
      `${needIndex+1}. ${BESOINS[needIndex][1]}`;

    for(let i=0;i<rowCount("nonsat");i++){
      if(data[`nonsat_${i}_besoin`]===needLabel){
        syncUnmetNeedActions(i);
      }
    }
  }
}

// Si l'étudiant modifie lui-même les actions,
// ne plus écraser sa saisie manuelle.
const manualActionsMatch = key.match(/^nonsat_(\d+)_actions$/);

if (manualActionsMatch) {
  data[`nonsat_${manualActionsMatch[1]}_actions_auto`] =
    String(value || "").trim() ? "MANUAL" : "";
}


      // Lorsqu'un besoin non satisfait est renommé ou remplacé,
      // actualiser les analyses qui lui étaient rattachées.
      // const unmetNeedMatch=key.match(/^nonsat_(\d+)_besoin$/);

      // if(unmetNeedMatch&&previousValue&&previousValue!==value){
      //   for(let i=0;i<rowCount("rel");i++){
      //     if(data[`rel_${i}_besoin`]===previousValue){
      //       data[`rel_${i}_besoin`]=value;
      //       syncRelationSignsFromNeed(i);
      //     }
      //   }
      // }



// Remplir automatiquement les actions à partir des données
// déjà saisies dans les 14 besoins fondamentaux.
const unmetNeedMatch = key.match(/^nonsat_(\d+)_besoin$/);

if(unmetNeedMatch){
  syncUnmetNeedActions(Number(unmetNeedMatch[1]),true);
}

if (unmetNeedMatch) {
  const index = Number(unmetNeedMatch[1]);
  const selectedNeed = String(value || "").trim();

  data[`nonsat_${index}_actions_auto`] = "";
  data[`nonsat_${index}_actions`] =
    buildUnmetNeedActions(selectedNeed);

  data[`nonsat_${index}_actions_auto`] =
    data[`nonsat_${index}_actions`] ? "AUTO" : "";
}



      // Lorsqu'un besoin est sélectionné dans une analyse clinique.
      const relationNeedMatch=key.match(/^rel_(\d+)_besoin$/);

      if(relationNeedMatch){
        syncRelationSignsFromNeed(Number(relationNeedMatch[1]));
      }

      // Actualiser les signes proposés si les actions du besoin changent.
      const actionsMatch=key.match(/^nonsat_(\d+)_actions$/);

      if(actionsMatch){
  const index=Number(actionsMatch[1]);

  data[`nonsat_${index}_actions_auto`] =
    String(value||"").trim()?"MANUAL":"";
}

      if(actionsMatch){
        const unmetIndex=Number(actionsMatch[1]);
        const needLabel=String(data[`nonsat_${unmetIndex}_besoin`]||"").trim();

        if(needLabel){
          for(let i=0;i<rowCount("rel");i++){
            if(data[`rel_${i}_besoin`]===needLabel) syncRelationSignsFromNeed(i);
          }
        }
      }

      // Dès que l'étudiant modifie les signes, protéger sa saisie manuelle.
      const signsMatch=key.match(/^rel_(\d+)_signes$/);

      if(signsMatch) data[`rel_${signsMatch[1]}_auto`]=String(value||"").trim()?"MANUAL":"";

      const field=document.querySelector(`[data-k="${CSS.escape(key)}"]`);
      field?.classList.remove("bad");

      update();
      saveDraft();
      refreshValidation();
    },

    filledNeeds
  };

  wizardRoot.render(createElement(WizardScreen,{
    steps:WIZARD_STEPS,
    formProps,

    actions:[
      createElement("button",{type:"button",className:"btn alt",id:"exportPdf",key:"export"},"Exporter le dossier en PDF"),
      createElement("button",{type:"button",className:"btn alt",id:"save",key:"save"},"Enregistrer le dossier"),
      createElement("button",{type:"button",className:"btn",id:"submitFinal",key:"submit"},"Envoyer à l’encadreur")
    ],

    onStepChange:setWizardStep
  }));

  setWizardStep(0,{scroll:false});
}

function setWizardStep(index,{scroll=true}={}){
  if(!Number.isInteger(index)||index<0||index>=WIZARD_STEPS.length) return;

  currentWizardStep=index;

  window.dispatchEvent(new CustomEvent("demarche:wizard-step",{detail:{index}}));

  if(scroll) requestAnimationFrame(()=>$("#form").scrollIntoView({behavior:"smooth",block:"start"}));
}

function update(){
  calcIMC();
  syncHistoryTemplate();

  window.dispatchEvent(new CustomEvent("demarche:data-updated",{detail:{data:{...data}}}));
}

function calcIMC(){
  const p=parseFloat(data.poids);
  const t=parseFloat(data.taille)/100;

  data.imc=p>0&&t>0?(p/(t*t)).toFixed(1):"";
}

/* ===== PRÉREMPLISSAGE : histoire de la maladie ===== */
let lastHistoryTemplate = "";

function fdate(d){
  return d?d.split("-").reverse().join("/"):"[à compléter]";
}

function todayISO(){
  const now=new Date();
  const month=String(now.getMonth()+1).padStart(2,"0");
  const day=String(now.getDate()).padStart(2,"0");

  return `${now.getFullYear()}-${month}-${day}`;
}

function admissionDate(){
  if(!data.entree) return "[à compléter]";

  return data.entree===todayISO()?"à ce jour":`le ${fdate(data.entree)}`;
}

function historyTemplate(){
  const age=data.age||"[à compléter]";
  const antecedents=String(data.ant_med||"").trim();
  const normalizedAntecedents=antecedents.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const noAntecedents=/^(sans anteced|aucun|aucune|neant|ras\b)/.test(normalizedAntecedents);
  const date=admissionDate();
  const lieu=data.lieu||"[à compléter]";
  const diagnostic=data.diag||"[à compléter]";
  const female=data.sexe==="Féminin";
  const male=data.sexe==="Masculin";
  const patient=female?"d'une patiente":male?"d'un patient":"d'un(e) patient(e)";
  const aged=female?"âgée":male?"âgé":"âgé(e)";
  const admitted=female?"admise":male?"admis":"admis(e)";
  const antecedentsText=antecedents&&!noAntecedents?`, aux antécédents de ${antecedents}`:"";

  return `Il s'agit ${patient} ${aged} de ${age} ans${antecedentsText}, ${admitted} ${date} au service de ${lieu} pour ${diagnostic}.`;
}

function syncHistoryTemplate(){
  const next=historyTemplate();
  const current=String(data.histoire||"").trim();

  if(!current||data.histoire===lastHistoryTemplate) data.histoire=next;

  lastHistoryTemplate=next;
}

function migrateHistoryTemplate(){
  const current=String(data.histoire||"").trim();

  const looksGenerated=current.startsWith("Il s'agit ")
    && current.includes(" au service de ")
    && current.endsWith(".");

  if(looksGenerated) data.histoire=historyTemplate();
}

/* ===== 14 BESOINS FONDAMENTAUX ===== */
const BESOINS = [
  ["respirer","Respirer"],
  ["boire_manger","Boire et manger"],
  ["eliminer","Éliminer les déchets"],
  ["mouvoir","Se mouvoir et maintenir une bonne posture"],
  ["dormir","Dormir et se reposer"],
  ["vetir","Se vêtir et se dévêtir"],
  ["temperature","Maintenir la température du corps dans les limites de la normale"],
  ["hygiene","Être propre et protéger ses téguments"],
  ["dangers","Éviter les dangers"],
  ["communiquer","Communiquer avec ses semblables"],
  ["croyances","Agir selon ses croyances"],
  ["occuper","S’occuper de façon à se sentir utile"],
  ["recreer","Se récréer"],
  ["apprendre","Apprendre"]
];

const ASPECTS = [["bio","Biologique"],["psy","Psychologique"],["socio","Sociologique"]];
const ASPECT_LABEL_OVERRIDES = {
  respirer:["BIO-PHYSIOLOGIQUE","PSYCHOLOGIQUE","SOCIO-CULTURELLE"],
  boire_manger:["BIO-PHYSIOLOGIQUE","PSYCHOLOGIQUE","SOCIO-CULTURELLE"],
  eliminer:["BIO-PHYSIOLOGIQUE","PSYCHOLOGIQUE","SOCIO-CULTURELLE"],
  mouvoir:["BIO-PHYSIOLOGIQUE","PSYCHOLOGIQUE","SOCIO-CULTURELLE"],
  dormir:["BIO-PHYSIOLOGIQUE","PSYCHOLOGIQUE","SOCIO-CULTURELLE"],
  vetir:["BIO-PHYSIOLOGIQUE","PSYCHOLOGIQUE","SOCIO-CULTURELLE"],
  temperature:["BIO-PHYSIOLOGIQUE","PSYCHOLOGIQUE","SOCIO-CULTURELLE"],
  hygiene:["BIO-PHYSIOLOGIQUE","PSYCHOLOGIQUE","SOCIO-CULTURELLE"],
  dangers:["BIO-PHYSIOLOGIQUE","PSYCHOLOGIQUE","SOCIO-CULTURELLE"],
  communiquer:["BIO-PHYSIOLOGIQUE","PSYCHOLOGIQUE","SOCIO-CULTURELLE"],
  croyances:["BIO-PHYSIOLOGIQUE","PSYCHOLOGIQUE","SOCIO-CULTURELLE"],
  occuper:["BIO-PHYSIOLOGIQUE","PSYCHOLOGIQUE","SOCIO-CULTURELLE"],
  recreer:["BIO-PHYSIOLOGIQUE","PSYCHOLOGIQUE","SOCIO-CULTURELLE"],
  apprendre:["BIO-PHYSIOLOGIQUE","PSYCHOLOGIQUE","SOCIO-CULTURELLE"]
};

const COLS = [
  ["obs","Ce que l’on observe et ce que le client ou l’accompagnant dit"],
  ["dos","Ce que l’on lit dans le dossier médical et ce que les autres membres de l’équipe disent"]
];

const PATIENT_OBSERVATION_HEADER = {
  dimensions:"DIMENSIONS",
  columns:{obs:"CE QUE L’ON OBSERVE ET CE QUE LE MALADE OU L’ACCOMPAGNANT DIT"}
};
const NEED_TABLE_HEADER_OVERRIDES = {
  boire_manger:PATIENT_OBSERVATION_HEADER,
  eliminer:PATIENT_OBSERVATION_HEADER,
  mouvoir:PATIENT_OBSERVATION_HEADER,
  dormir:PATIENT_OBSERVATION_HEADER,
  vetir:PATIENT_OBSERVATION_HEADER,
  temperature:PATIENT_OBSERVATION_HEADER,
  hygiene:PATIENT_OBSERVATION_HEADER,
  dangers:PATIENT_OBSERVATION_HEADER,
  communiquer:PATIENT_OBSERVATION_HEADER,
  croyances:PATIENT_OBSERVATION_HEADER,
  occuper:PATIENT_OBSERVATION_HEADER,
  recreer:PATIENT_OBSERVATION_HEADER,
  apprendre:PATIENT_OBSERVATION_HEADER
};


function buildUnmetNeedActions(needLabel) {
  const match = String(needLabel || "").match(/^(\d+)\.\s/);
  if (!match) return "";

  const need = BESOINS[Number(match[1]) - 1];
  if (!need) return "";

  const needId = need[0];

  // Ne conserver que les données saisies par l'étudiant. Les libellés de
  // l'interface (aspect et colonne) ne doivent pas être recopiés dans les
  // actions ou les signes proposés automatiquement.
  return COLS.flatMap(([columnId]) =>
    ASPECTS.map(([aspectId]) =>
      String(data[`${needId}_${aspectId}_${columnId}`] || "").trim()
    )
  ).filter(Boolean).join("\n");
}

function syncUnmetActionsFromNeed(needLabel) {
  const selectedNeed = String(needLabel || "").trim();
  if (!selectedNeed) return;

  for (let i = 0; i < rowCount("nonsat"); i++) {
    if (String(data[`nonsat_${i}_besoin`] || "").trim() !== selectedNeed) {
      continue;
    }

    const actionsKey = `nonsat_${i}_actions`;
    const autoKey = `nonsat_${i}_actions_auto`;

    if (data[autoKey] === "MANUAL") continue;

    const generated = buildUnmetNeedActions(selectedNeed);

    data[actionsKey] = generated;
    data[autoKey] = generated ? "AUTO" : "";
  }
}


/* Pistes d’observation : [biologique, psychologique, sociologique] */
const HINTS = {
  respirer:[
    "Intégrité du système respiratoire et de tous les systèmes qui entrent en jeu dans la respiration.\nFréquence\nAmplitude\nRythme\nBruits respiratoires\nTirages\nRéflexe de toux\nAspect des sécrétions\nColoration des téguments\nAutres",
    "Influence des émotions sur la respiration",
    "Influence du milieu\nInfluence de la culture"
  ],
  boire_manger:[
    "Intégrité des voies digestives\nRation alimentaire\nHoraire des repas en fonction de la faim et de la soif",
    "Influence des émotions sur ce besoin\nValeur accordée à la nourriture",
    "Influence de la culture sur l’alimentation\nHabitudes sociales reliées à ce besoin\nHabitudes reliées aux boissons alcooliques"
  ],
  eliminer:[
    "Intégrité des voies d’élimination\nCaractéristiques des selles, urines, sueurs, salives, etc.\nConsistance\nQuantité\nAspect\nFréquence des défécations, mictions, transpiration, etc.",
    "Influence des émotions sur ce besoin",
    "Influence de la culture et de l’environnement\nApprentissage dans l’utilisation des nouveaux effets (matériel hospitalier)\nMesures d’hygiène"
  ],
  mouvoir:[
    "Intégrité des systèmes ostéo-musculaires\nPosture\nMouvement\nInfluence de la mobilité sur le système cardiovasculaire et respiratoire\nInfluence de l’immobilité\nÉtat des téguments",
    "Influence des émotions sur ce besoin (tremblements, rythmes des mouvements, agitation)",
    "Influence de la culture et de l’environnement"
  ],
  dormir:[
    "Caractéristiques du sommeil selon les besoins du corps\nHeures de sommeil",
    "Influence des émotions sur ce besoin\nAbsorption de médicaments ou recours à des moyens pour faciliter le sommeil",
    "Influence de la culture et de l’environnement\nHabitudes de vie\nHeures du coucher\nRituel au coucher\nFacteurs de perturbation du sommeil"
  ],
  vetir:[
    "Intégrité des membres\nCapacité de choisir ses vêtements",
    "Influence des émotions sur ce besoin\nAttitudes face à l’habillement (pudeur, réserve)",
    "Influence de la culture et de l’environnement\nExigences d’intimité"
  ],
  temperature:[
    "Appréciation de la température\nRégulation de la température en fonction de l’âge et des besoins de l’organisme",
    "Influence des émotions sur la température corporelle",
    "Influence de la culture et de l’environnement\nHabitudes adoptées pour se réchauffer ou se refroidir"
  ],
  hygiene:[
    "Intégrité et état de la peau et des phanères (cheveux, ongles)",
    "Influence des émotions sur ce besoin",
    "Influence de la culture et de l’environnement\nConditions d’hygiène"
  ],
  dangers:[
    "Intégrité des sens\nMesures individuelles pour prévenir les maladies et les accidents",
    "Mesures individuelles pour maintenir la sécurité psychologique et prévenir l’insécurité\nCapacité d’adaptation",
    "Influences socioculturelles"
  ],
  communiquer:[
    "Intégrité des sens\nExpressions verbales et non verbales qui caractérisent l’individu\nStade de croissance et de développement",
    "Influences des émotions sur la façon de communiquer et sur le contenu exprimé\nAcceptation de sa façon de communiquer",
    "Influences de la culture et de l’éducation sur la façon de communiquer"
  ],
  croyances:[
    "Comportements qui permettent la satisfaction du besoin",
    "Influence des émotions\nMoyens utilisés pour exprimer ses croyances religieuses et socioculturelles",
    "Influences de la culture et du milieu sur l’idéologie"
  ],
  occuper:[
    "Intégrité physique et des sens\nStade de croissance et de développement",
    "Influence de l’état psychologique sur la capacité et la façon de se réaliser",
    "Influences de la culture et du milieu sur la réalisation de soi\nAppartenance à des groupes sociaux\nNormes sociales"
  ],
  recreer:[
    "Intégrité du système musculaire\nIntégrité du système nerveux\nÂge et stade de développement",
    "Influence des émotions\nEffets recherchés",
    "Influences de la culture et du milieu sur le choix des loisirs\nLoisirs pratiqués"
  ],
  apprendre:[
    "Intégrité physique\nStyle d’apprentissage\nStade de développement",
    "Influence de l’état psychologique (les émotions) sur le désir d’apprendre",
    "Influences de la culture et du milieu sur l’apprentissage\nMoyens privilégiés pour apprendre"
  ]
};

async function refreshRecords(){
  let records=readRecords();

  if(supabaseConfigured){
    const {data:{user}}=await supabase.auth.getUser();

    if(user){
      let recordsQuery=supabase.from("records").select("*").order("updated_at",{ascending:false});

      recordsQuery=appRole==="supervisor"
        ? recordsQuery.eq("supervisor_id",user.id)
        : recordsQuery.eq("student_id",user.id);

      const {data:remoteRecords,error}=await recordsQuery;

      if(error) throw error;

      records=(remoteRecords||[]).map(remoteRecord=>({
        id:remoteRecord.id,
        title:remoteRecord.title,
        data:remoteRecord.data||{},
        savedAt:remoteRecord.updated_at||remoteRecord.created_at,
        submittedAt:remoteRecord.submitted_at||null,
        status:remoteRecord.status||"draft",
        correction:remoteRecord.correction||"",
        sectionCorrections:remoteRecord.section_corrections||{},
        feedback:remoteRecord.feedback||"",
        note:remoteRecord.note??"",
        reviewedAt:remoteRecord.reviewed_at||null
      }));

      localStorage.setItem(recordsKey(),JSON.stringify(records));
    }
  }

  if(!Array.isArray(records)) throw new Error("La liste des dossiers locaux est illisible.");

  visibleRecords=records.sort((a,b)=>b.savedAt.localeCompare(a.savedAt));

  window.dispatchEvent(new CustomEvent("demarche:records-updated",{detail:{records:visibleRecords}}));
}

function setSupervisorMode(enabled){
  supervisorViewActive=enabled;

  window.dispatchEvent(new CustomEvent("demarche:supervisor-mode",{detail:{enabled}}));

  const button=$("#supervisorMode");
  if(button) button.textContent=enabled?"Retour à mes dossiers":"Espace encadreur";

  const heading=$("#recordsHeading");
  if(heading) heading.textContent=enabled?"Espace encadreur":"Mes travaux";
}

async function updateRecordReview(id,status,feedback=undefined,note=undefined){
  const records=readRecords();
  const record=records.find(item=>item.id===id);

  if(!record) throw new Error("Ce dossier n’existe plus dans le stockage local.");

  record.status=status;

  if(feedback!==undefined) record.feedback=feedback;
  if(note!==undefined) record.note=note;

  const reviewedAt=new Date().toISOString();

  if(status==="submitted") record.submittedAt=reviewedAt;
  if(status!=="submitted") record.reviewedAt=reviewedAt;

  if(supabaseConfigured){
    const updates=status==="submitted"
      ? {status,submitted_at:reviewedAt,updated_at:reviewedAt}
      : {status,feedback:feedback===undefined?record.feedback:feedback,note:note===undefined?record.note||null:note,reviewed_at:record.reviewedAt,updated_at:reviewedAt};

    const {error}=await supabase.from("records").update(updates).eq("id",id);

    if(error) throw error;
  }

  localStorage.setItem(recordsKey(),JSON.stringify(records));

  await refreshRecords();
}

function openSupervisorRecord(id){
  try{
    const record=visibleRecords.find(item=>item.id===id)||readRecords().find(item=>item.id===id);

    if(!record) throw new Error("Ce dossier n’existe plus dans le stockage local.");

    window.dispatchEvent(new CustomEvent("demarche:supervisor-record-selected",{detail:{record}}));

  }catch(error){
    setAppMessage(`Impossible de consulter le dossier : ${error instanceof Error?error.message:"données illisibles"}`);
  }
}

async function saveSupervisorReview({action,id,correction,comment,note,sectionCorrections}){
  try{
    const records=readRecords();
    const record=records.find(item=>item.id===id);

    if(!record) throw new Error("Ce dossier n’existe plus dans le stockage local.");

    const parsedNote=note===""?"":Number(String(note).replace(",","."));

    if(parsedNote!==""&&(!Number.isFinite(parsedNote)||parsedNote<0||parsedNote>20)){
      throw new Error("La note doit être comprise entre 0 et 20.");
    }

    record.correction=String(correction||"").trim();
    record.sectionCorrections=sectionCorrections&&typeof sectionCorrections==="object"&&!Array.isArray(sectionCorrections)?sectionCorrections:{};
    record.feedback=String(comment||"").trim();
    record.note=parsedNote;
    record.status=action==="return"?"revision":record.status||"submitted";
    record.reviewedAt=new Date().toISOString();

    if(supabaseConfigured){
      const {error}=await supabase.from("records").update({
        status:record.status,
        correction:record.correction,
        section_corrections:record.sectionCorrections,
        feedback:record.feedback,
        note:record.note===""?null:record.note,
        reviewed_at:record.reviewedAt,
        updated_at:record.reviewedAt
      }).eq("id",id);

      if(error) throw error;
    }

    localStorage.setItem(recordsKey(),JSON.stringify(records));

    await refreshRecords();

    if(action==="return") exportOneRecord(id,"Travail corrigé téléchargé : transmettez-le à l’étudiant.");

    setAppMessage(action==="return"?"Correction enregistrée et dossier renvoyé à l’étudiant.":"Correction enregistrée dans le dossier.",true);

  }catch(error){
    setAppMessage(`Impossible d’enregistrer la correction : ${readableError(error)}`);
  }
}

window.addEventListener("demarche:review-action",event=>saveSupervisorReview(event.detail));

async function submitRecord(id){
  if(!window.confirm("Avez-vous bien vérifié votre travail ? Cliquez sur OK pour l’envoyer à votre encadreur.")) return;

  try{
    await updateRecordReview(id,"submitted","");
    exportOneRecord(id,"Dossier soumis. Fichier téléchargé : transmettez-le à votre encadreur (WhatsApp, e-mail).");
  }catch(error){
    setAppMessage(`Impossible de soumettre le dossier : ${readableError(error)}`);
  }
}

async function submitCurrentRecord(){
  if(!validateData()) return;

  try{
    await save();
    if(currentRecordId) await submitRecord(currentRecordId);
  }catch(error){
    setAppMessage(`Impossible de soumettre le dossier : ${readableError(error)}`);
  }
}

async function requestRecordFeedback(id){
  const feedback=window.prompt("Indiquez les corrections demandées :","");

  if(feedback===null) return;

  if(!feedback.trim()){
    setAppMessage("Le commentaire ne peut pas être vide.");
    return;
  }

  try{
    const current=readRecords().find(item=>item.id===id);

    await updateRecordReview(id,current?.status||"submitted",feedback.trim());

    setAppMessage("Commentaire enregistré.",true);

  }catch(error){
    setAppMessage(`Impossible d’enregistrer le retour : ${error instanceof Error?error.message:"erreur inconnue"}`);
  }
}

async function returnRecordToStudent(id){
  const feedback=window.prompt("Indiquez les corrections à faire avant de renvoyer le dossier :","");

  if(feedback===null) return;

  if(!feedback.trim()){
    setAppMessage("Le commentaire de correction ne peut pas être vide.");
    return;
  }

  try{
    await updateRecordReview(id,"revision",feedback.trim());
    setAppMessage("Dossier renvoyé à l’étudiant pour correction.",true);

  }catch(error){
    setAppMessage(`Impossible de renvoyer le dossier : ${error instanceof Error?error.message:"erreur inconnue"}`);
  }
}

async function gradeRecord(id){
  const raw=window.prompt("Attribuez une note sur 20 :","");

  if(raw===null) return;

  const note=Number(raw.replace(",","."));

  if(!Number.isFinite(note)||note<0||note>20){
    setAppMessage("La note doit être comprise entre 0 et 20.");
    return;
  }

  try{
    const current=readRecords().find(item=>item.id===id);

    await updateRecordReview(id,current?.status||"submitted",undefined,note);

    setAppMessage("Note enregistrée.",true);

  }catch(error){
    setAppMessage(`Impossible d’enregistrer la note : ${error instanceof Error?error.message:"erreur inconnue"}`);
  }
}

async function validateRecord(id){
  try{
    await updateRecordReview(id,"validated","");
    setAppMessage("Dossier validé.",true);

  }catch(error){
    setAppMessage(`Impossible de valider le dossier : ${error instanceof Error?error.message:"erreur inconnue"}`);
  }
}

function saveDraft(){
  try{
    const hasData=Object.keys(data).length>0;

    if(!hasData&&!currentRecordId){
      localStorage.removeItem(draftKey());
      return;
    }

    localStorage.setItem(draftKey(),JSON.stringify({recordId:currentRecordId,data:{...data}}));

    $("#status").textContent="Brouillon sauvegardé automatiquement dans ce navigateur.";

  }catch(error){
    setAppMessage(`Erreur lors de la sauvegarde locale : ${error instanceof Error?error.message:"espace de stockage indisponible"}`);
  }
}

function loadCurrentDraft(){
  try{
    const draft=readJSON(draftKey(),null);

    if(draft&&draft.data&&typeof draft.data==="object") loadIntoForm(draft.data,draft.recordId||null);
    else loadIntoForm({},null);

    refreshRecords().catch(error=>{
      setAppMessage(`Impossible de charger les dossiers : ${error instanceof Error?error.message:"données illisibles"}`);
    });

  }catch(error){
    setAppMessage(`Impossible de charger les dossiers locaux : ${error instanceof Error?error.message:"données illisibles"}`);
  }
}

function loadIntoForm(values,recordId){
  Object.keys(data).forEach(key=>delete data[key]);

  Object.assign(data,values);
  currentRecordId=recordId;

  document.querySelectorAll(".section-details, .bes").forEach(details=>{ details.open=false; });

  $("#out").classList.add("hidden");

  setAppMessage("");
  setWizardStep(0,{scroll:false});
  update();
}

function startNewRecord(){
  loadIntoForm({},null);

  try{
    localStorage.removeItem(draftKey());
  }catch(error){
    setAppMessage(`Impossible d’effacer le brouillon : ${error instanceof Error?error.message:"stockage indisponible"}`);
  }

  $("#form").scrollIntoView({behavior:"smooth"});
}

function openSavedRecord(id){
  try{
    const record=visibleRecords.find(item=>item.id===id)||readRecords().find(item=>item.id===id);

    if(!record) throw new Error("Ce dossier n’existe plus dans le stockage local.");

    loadIntoForm(record.data,record.id);
    saveDraft();
    setRecordsView(false);

    $("#form").scrollIntoView({behavior:"smooth"});

  }catch(error){
    setAppMessage(`Impossible d’ouvrir le dossier : ${error instanceof Error?error.message:"données illisibles"}`);
  }
}

async function deleteSavedRecord(id){
  if(!window.confirm("Déplacer ce dossier vers la corbeille ?")) return;

  try{
    if(supabaseConfigured){
      const {data:{user}}=await supabase.auth.getUser();

      if(!user) throw new Error("Votre session a expiré. Reconnectez-vous.");

      const ownerColumn=appRole==="supervisor"?"supervisor_id":"student_id";
      const {data:deleted,error}=await supabase.from("records").delete().eq("id",id).eq(ownerColumn,user.id).select("id");

      if(error) throw error;
      if(appRole==="supervisor"&&!deleted?.length) throw new Error("Ce dossier ne vous est pas attribué ou a déjà été supprimé.");
    }

    const records=readRecords();
    const record=records.find(item=>item.id===id);
    if(!record) throw new Error("Ce dossier n’existe plus dans le stockage local.");
    const trash=readJSON(TRASH_KEY,[]).filter(item=>item.id!==id);
    trash.unshift({...record,deletedAt:new Date().toISOString()});

    localStorage.setItem(recordsKey(),JSON.stringify(records.filter(item=>item.id!==id)));
    localStorage.setItem(TRASH_KEY,JSON.stringify(trash));

    if(currentRecordId===id) startNewRecord();

    visibleRecords=records.filter(item=>item.id!==id).sort((a,b)=>(b.savedAt||"").localeCompare(a.savedAt||""));
    window.dispatchEvent(new CustomEvent("demarche:records-updated",{detail:{records:visibleRecords}}));

    window.dispatchEvent(new CustomEvent("demarche:trash-updated",{detail:{trash}}));
    setAppMessage("Dossier déplacé vers la corbeille.",true);

  }catch(error){
    setAppMessage(`Impossible de supprimer le dossier : ${error instanceof Error?error.message:"stockage indisponible"}`);
  }
}

function restoreDeletedRecord(id){
  try{
    const trash=readJSON(TRASH_KEY,[]);
    const record=trash.find(item=>item.id===id);
    if(!record) throw new Error("Ce dossier n’est plus dans la corbeille.");
    const records=readRecords().filter(item=>item.id!==id);
    const {deletedAt,...restored}=record;
    records.unshift(restored);
    localStorage.setItem(RECORDS_KEY,JSON.stringify(records));
    const nextTrash=trash.filter(item=>item.id!==id);
    localStorage.setItem(TRASH_KEY,JSON.stringify(nextTrash));
    visibleRecords=records.sort((a,b)=>(b.savedAt||"").localeCompare(a.savedAt||""));
    window.dispatchEvent(new CustomEvent("demarche:records-updated",{detail:{records:visibleRecords}}));
    window.dispatchEvent(new CustomEvent("demarche:trash-updated",{detail:{trash:nextTrash}}));
    setAppMessage("Dossier restauré dans Mes travaux.",true);
  }catch(error){
    setAppMessage(`Impossible de restaurer le dossier : ${readableError(error,"corbeille indisponible")}`);
  }
}

function permanentlyDeleteRecord(id){
  if(!window.confirm("Supprimer définitivement ce dossier ? Cette action est irréversible.")) return;
  try{
    const trash=readJSON(TRASH_KEY,[]).filter(item=>item.id!==id);
    localStorage.setItem(TRASH_KEY,JSON.stringify(trash));
    window.dispatchEvent(new CustomEvent("demarche:trash-updated",{detail:{trash}}));
    setAppMessage("Dossier supprimé définitivement.",true);
  }catch(error){
    setAppMessage(`Impossible de supprimer le dossier : ${readableError(error,"corbeille indisponible")}`);
  }
}

/* ===== APERÇU ET EXPORT DU RAPPORT ===== */
export function buildReportProps(values){
  const sections=S.map(section=>({
    title:section.t,
    entries:section.f.filter(field=>field.ty!=="guide").map(field=>[
      field.l,
      String(field.ty==="imc"?(values.imc||""):(values[field.id]||""))
    ]).filter(([,value])=>value)
  }));

  const needSections=BESOINS.map(([id,label],index)=>({
    title:`${index+1}. ${label}`,
    headings:[
      NEED_TABLE_HEADER_OVERRIDES[id]?.dimensions||"Aspect",
      ...COLS.map(([columnId,label])=>NEED_TABLE_HEADER_OVERRIDES[id]?.columns?.[columnId]||label)
    ],
    rows:ASPECTS.map(([aspectId,aspectLabel],aspectIndex)=>[
      ASPECT_LABEL_OVERRIDES[id]?.[aspectIndex]||aspectLabel,
      values[`${id}_${aspectId}_obs`]||"",
      values[`${id}_${aspectId}_dos`]||""
    ]).filter(([,observations,dossier])=>observations||dossier)
  }));

  const needCount=Math.min(Math.max(parseInt(values.nonsat_n)||1,1),MAX_ROWS);
  const unmetRows=[];

  for(let i=0;i<needCount;i++){
    const need=values[`nonsat_${i}_besoin`]||"";
    const actions=values[`nonsat_${i}_actions`]||"";

    if(need||actions) unmetRows.push([need,actions]);
  }

  const interventionRows=[];

  for(let i=0;i<needCount;i++){
    const need=values[`nonsat_${i}_besoin`]||"";
    const actions=values[`int_${i}_actions`]||"";
    const difficulties=values[`int_${i}_difficultes`]||"";
    const suppleance=values[`int_${i}_suppleance`]||"";
    const interventions=values[`int_${i}_txt`]||"";
    if(actions||difficulties||suppleance||interventions){
      interventionRows.push([
        [need?`Besoin : ${need}`:"",actions].filter(Boolean).join("\n"),
        difficulties,
        suppleance,
        interventions
      ]);
    }
  }

  const planRows=[];

  const careCount=Math.min(Math.max(parseInt(values.care_n)||1,1),MAX_ROWS);

  for(let i=0;i<careCount;i++){
    const problem=String(values[`care_${i}_besoin`]||"").trim();
    const date=String(values[`care_${i}_date`]||"");
    const objective=String(values[`care_${i}_objectif`]||"").trim();
    const interventionDate=String(values[`care_${i}_intervention_date`]||"");
    const interventionTime=String(values[`care_${i}_intervention_heure`]||"");
    const interventionNature=String(values[`care_${i}_intervention_nature`]||"").trim();
    const evaluationDate=String(values[`care_${i}_evaluation_date`]||"");
    const evaluationTime=String(values[`care_${i}_evaluation_heure`]||"");
    const evaluationResults=String(values[`care_${i}_evaluation_resultats`]||"").trim();

    if([date,problem,objective,interventionDate,interventionTime,interventionNature,evaluationDate,evaluationTime,evaluationResults].some(Boolean)){
      planRows.push([
        date?fdtUs(date):"",
        problem,
        objective,
        [interventionDate?fdt(interventionDate):"",interventionTime].filter(Boolean).join("\n"),
        interventionNature,
        [evaluationDate?fdt(evaluationDate):"",evaluationTime].filter(Boolean).join("\n"),
        evaluationResults
      ]);
    }
  }

  return {
    title:"Démarche de soins — Dossier patient",
    identity:[["Nom de l’étudiant",values.student],["École",values.school]],
    sections,
    needSections,
    unmetRows,
    relationshipRows:reportRows(values,"rel"),
    realDiagnosisRows:reportRows(values,"dreel"),
    riskDiagnosisRows:reportRows(values,"drisk"),
    interventionRows,
    medicalRows:reportMedicalRows(values),
    planRows,
    headings:["Date","Problème de soins infirmiers","Objectifs de soins (actions attendues)","Date et heure","Nature","Date et heure","Résultats"]
  };
}

function showReportPreview(values){
  if(!reportRoot) reportRoot=createRoot($("#printReport"));

  reportRoot.render(createElement(ReportPreview,buildReportProps(values)));

  $("#pdfPreview").classList.remove("hidden");
  $("#pdfPreview").scrollIntoView({behavior:"smooth"});
}

function getReportStudentIdentity() {
  const studentInput = $("#reportStudentName");
  const schoolInput = $("#reportStudentSchool");

  const student = studentInput?.value.trim() || "";
  const school = schoolInput?.value.trim() || "";

  if (!student || !school) {
    setAppMessage(
      "Veuillez renseigner le nom de l'étudiant et celui de l'école ou de l'institut."
    );

    const missingField = !student ? studentInput : schoolInput;
    missingField?.focus();

    return null;
  }

  return { student, school };
}

/* ===== TÉLÉCHARGEMENT DIRECT DU PDF ===== */
async function downloadReportPdf() {
  const identity = getReportStudentIdentity();

  if (!identity) return;

  const element = $("#printReport .report-document");

  if (!element) {
    setAppMessage("Impossible de trouver le rapport à exporter.");
    return;
  }

  const button = $("#downloadReportPdf");
  const previousText = button?.textContent;

  try {
    if (button) {
      button.disabled = true;
      button.textContent = "Génération du PDF...";
    }

    // Chargement de html2pdf.js
    const module = await import("html2pdf.js");
    const html2pdf = module.default || module;

    if (typeof html2pdf !== "function") {
      throw new Error("La bibliothèque html2pdf.js n'a pas été correctement chargée.");
    }

    // Nom du fichier sans caractères spéciaux
    const studentSlug = identity.student
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "etudiant";

    const date = new Date().toISOString().slice(0, 10);

    const options = {
      margin: [10, 8, 10, 8],

      filename: `demarche-de-soins-${studentSlug}-${date}.pdf`,

      image: {
        type: "jpeg",
        quality: 0.98
      },

      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        scrollX: 0,
        scrollY: 0
      },

      jsPDF: {
        unit: "mm",
        format: "a4",
        orientation: "landscape"
      },

      pagebreak: {
        mode: ["css", "legacy"],
        avoid: ["tr", ".report-section h2"]
      }
    };

    // Générer et télécharger directement
    await html2pdf()
      .set(options)
      .from(element)
      .save();

    setAppMessage("Votre rapport PDF a été téléchargé avec succès.", true);

  } catch (error) {
    console.error("Erreur PDF :", error);

    setAppMessage(
      `Échec du téléchargement PDF : ${
        error instanceof Error ? error.message : "Erreur inconnue"
      }`
    );

  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = previousText || "Télécharger en PDF";
    }
  }
}

/* ===== IMPRESSION CLASSIQUE ===== */
function printReport() {
  if (!getReportStudentIdentity()) return;

  const previousTitle = document.title;

  document.title = "Demarche-de-soins";

  window.addEventListener("afterprint", () => {
    document.title = previousTitle;
  }, { once: true });

  window.print();
}

function closeReportPreview(){
  $("#pdfPreview").classList.add("hidden");
  $(".wizard-actions").scrollIntoView({behavior:"smooth"});
}

async function installApp(){
  if(!deferredInstallPrompt) return;

  const prompt=deferredInstallPrompt;
  deferredInstallPrompt=null;

  try{
    await prompt.prompt();

    const choice=await prompt.userChoice;

    $("#installApp").classList.add("hidden");

    $("#status").textContent=choice.outcome==="accepted"
      ?"Installation de l’application acceptée."
      :"Installation de l’application annulée.";

  }catch(error){
    setAppMessage(`Impossible de lancer l’installation : ${error instanceof Error?error.message:"erreur inconnue"}`);
  }
}

function enableOfflineApp(){
  if(import.meta.env.DEV){
    $("#status").textContent="Mode développement : le mode hors ligne est activé dans la version publiée.";
    return;
  }

  if(!window.isSecureContext||!("serviceWorker" in navigator)){
    $("#status").textContent="Pour installer l’application et activer le mode hors ligne, ouvrez-la depuis une adresse HTTPS.";
    return;
  }

  navigator.serviceWorker.register("./sw.js")
    .then(()=>navigator.serviceWorker.ready)
    .then(()=>{
      $("#status").textContent="Application prête à fonctionner hors ligne sur cet appareil.";
    })
    .catch(error=>{
      setAppMessage(`Le mode hors ligne n’a pas pu être activé : ${error instanceof Error?error.message:"erreur inconnue"}`);
    });
}

/* ===== SAUVEGARDE : EXPORT / IMPORT JSON ===== */
function allowedKeys(){
  const keys=new Set();

  S.forEach(s=>s.f.forEach(f=>{
    if(f.ty!=="guide") keys.add(f.id);
  }));

  ["student","school","service","supervisor","reportDate"].forEach(key=>keys.add(key));

  BESOINS.forEach(([id])=>ASPECTS.forEach(a=>COLS.forEach(c=>{
    keys.add(`${id}_${a[0]}_${c[0]}`);
  })));

  return keys;
}

function exportRecords(){
  try{
    const records=readRecords();

    if(!Array.isArray(records)||!records.length){
      setAppMessage("Aucun dossier enregistré à sauvegarder.");
      return;
    }

    const payload={app:"demarche-soins",version:1,exportedAt:new Date().toISOString(),records};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");

    a.href=url;
    a.download=`demarche-soins-sauvegarde-${new Date().toISOString().slice(0,10)}.json`;

    document.body.append(a);
    a.click();
    a.remove();

    setTimeout(()=>URL.revokeObjectURL(url),1000);

    setAppMessage(`${records.length} dossier(s) sauvegardé(s) dans un fichier.`,true);

  }catch(error){
    setAppMessage(`Sauvegarde impossible : ${error instanceof Error?error.message:"erreur inconnue"}`);
  }
}

/* ===== CIRCUIT ENCADREUR ===== */
function downloadRecords(records,baseName){
  const payload={app:"demarche-soins",version:1,exportedAt:new Date().toISOString(),records};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");

  a.href=url;
  a.download=baseName+"-"+new Date().toISOString().slice(0,10)+".json";

  document.body.append(a);
  a.click();
  a.remove();

  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function exportOneRecord(id,message){
  try{
    const record=readRecords().find(item=>item.id===id);

    if(!record) throw new Error("Ce dossier n’existe plus dans le stockage local.");

    const slug=String(record.title||"dossier")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g,"")
      .replace(/[^a-zA-Z0-9]+/g,"-")
      .replace(/^-+|-+$/g,"")
      .toLowerCase()||"dossier";

    downloadRecords([record],"dossier-"+slug);

    setAppMessage(message||(supervisorViewActive
      ?"Fichier téléchargé : renvoyez-le à l’étudiant (WhatsApp, e-mail)."
      :"Fichier téléchargé : transmettez-le à votre encadreur (WhatsApp, e-mail)."),true);

  }catch(error){
    setAppMessage("Export impossible : "+(error instanceof Error?error.message:"erreur inconnue"));
  }
}

function recordSignature(r){
  return JSON.stringify([r.title,r.data,r.savedAt,r.status,r.correction||"",r.sectionCorrections||{},r.feedback||"",r.note===undefined?"":r.note,r.reviewedAt||null]);
}

function mergeRecords(current,incoming){
  const dataSource=incoming.savedAt>current.savedAt?incoming:current;
  const reviewSource=(incoming.reviewedAt||"")>(current.reviewedAt||"")?incoming:current;

  return {
    id:dataSource.id,
    title:dataSource.title,
    data:dataSource.data,
    savedAt:dataSource.savedAt,
    status:reviewSource.status,
    correction:reviewSource.correction,
    sectionCorrections:reviewSource.sectionCorrections||{},
    feedback:reviewSource.feedback,
    note:reviewSource.note,
    reviewedAt:reviewSource.reviewedAt
  };
}

function applyMerge(records,index,incoming){
  const merged=mergeRecords(records[index],incoming);

  if(recordSignature(merged)===recordSignature(records[index])) return false;

  records[index]=merged;
  return true;
}

async function importRecords(file){
  try{
    if(file.size>5*1024*1024) throw new Error("fichier trop volumineux (5 Mo maximum).");

    let payload;

    try{
      payload=JSON.parse(await file.text());
    }catch(e){
      throw new Error("ce fichier n’est pas un JSON valide.");
    }

    if(!payload||payload.app!=="demarche-soins"||!Array.isArray(payload.records)){
      throw new Error("ce fichier n’est pas une sauvegarde de cette application.");
    }

    const current=readJSON(RECORDS_KEY,[]);

    if(!Array.isArray(current)) throw new Error("la liste des dossiers locaux est illisible.");

    let added=0,updated=0,ignored=0;

    payload.records.forEach(raw=>{
      const rec=cleanRecord(raw);

      if(!rec){ ignored++; return; }

      const i=current.findIndex(x=>x.id===rec.id);

      if(i<0){
        current.push(rec);
        added++;
      }else if(applyMerge(current,i,rec)){
        updated++;
      }else{
        ignored++;
      }
    });

    localStorage.setItem(RECORDS_KEY,JSON.stringify(current));

    await refreshRecords();

    setAppMessage(`Restauration terminée : ${added} ajouté(s), ${updated} mis à jour, ${ignored} ignoré(s).`,true);

  }catch(error){
    setAppMessage(`Restauration impossible : ${error instanceof Error?error.message:"erreur inconnue"}`);
  }
}

/* ===== LISTES À LIGNES VARIABLES ===== */
const MAX_ROWS=30;

/* Les champs dynamiques doivent être conservés dans les sauvegardes JSON. */
const DYN_KEY=/^(nonsat|rel|dreel|drisk|obj|int|pm|plan|care|eval)_(n|\d{1,2}_[a-z]+(?:_[a-z]+)*)$/;

function cleanRecord(r){
  if(!r||typeof r!=="object"||typeof r.id!=="string"||!r.id) return null;
  if(typeof r.savedAt!=="string"||isNaN(Date.parse(r.savedAt))) return null;
  if(!r.data||typeof r.data!=="object"||Array.isArray(r.data)) return null;

  const allowed=allowedKeys();
  const values={};

  Object.keys(r.data).forEach(k=>{
    if((allowed.has(k)||DYN_KEY.test(k))&&typeof r.data[k]==="string") values[k]=r.data[k];
  });

  const title=typeof r.title==="string"&&r.title.trim()?r.title.trim().slice(0,200):"Dossier sans nom";
  const status=["draft","submitted","revision","validated"].includes(r.status)?r.status:"draft";
  const note=typeof r.note==="number"&&r.note>=0&&r.note<=20?r.note:"";

  const sectionCorrections=r.sectionCorrections&&typeof r.sectionCorrections==="object"&&!Array.isArray(r.sectionCorrections)
    ? Object.fromEntries(Object.entries(r.sectionCorrections)
        .filter(([,value])=>typeof value==="string")
        .map(([key,value])=>[String(key).slice(0,60),value.slice(0,3000)]))
    : {};

  return {
    id:r.id.slice(0,100),
    title,
    data:values,
    savedAt:r.savedAt,
    status,
    correction:typeof r.correction==="string"?r.correction.slice(0,5000):"",
    sectionCorrections,
    feedback:typeof r.feedback==="string"?r.feedback.slice(0,2000):"",
    note,
    reviewedAt:r.reviewedAt||null
  };
}

/* ===== CONFIGURATION DES GROUPES DYNAMIQUES ===== */
const DYN={
  nonsat:{
    add:"Ajouter un besoin",
    f:[
      ["besoin","Besoin non satisfait","sel"],
      ["actions","Actions montrant la non satisfaction du besoin","area"]
    ]
  },

  rel:{
    add:"Ajouter une analyse clinique",
    f:[
      ["besoin","Besoin non satisfait concerné","sel"],
      ["prob","Problème","text"],
      ["cause","Cause ou facteur lié","text"],
      ["signes","Signes et symptômes","area"]
    ]
  },

  dreel:{
    add:"Ajouter un diagnostic réel",
    f:[
      ["txt","Diagnostic infirmier réel ou actuel","area"]
    ]
  },

  drisk:{
    add:"Ajouter un diagnostic à risque",
    f:[
      ["txt","Diagnostic infirmier à risque ou potentiel","area"]
    ]
  },

  pm:{
    add:"Ajouter un problème médical",
    f:[
      ["pb","Problème médical","text"],
      ["signes","Signes observables cliniques / biologiques","area"],
      ["cause","Cause","area"],
      ["obj","Objectifs des soins prescrits","area"],
      ["inter","Interventions de soins","area"],
      ["voie","Voie d’administration","text"],
      ["effets","Effets attendus : efficacité clinique / biologique","area"],
      ["second","Effets secondaires à dépister","area"]
    ]
  },

  care:{
    add:"Ajouter un plan de soins",
    f:[
      ["date","Date","date"],
      ["besoin","Problème de soins infirmiers","sel"],
      ["objectif","Objectifs de soins (actions attendues)","area"],
      ["intervention_date","Date de l’intervention","date"],
      ["intervention_heure","Heure de l’intervention","time"],
      ["intervention_nature","Nature","area"],
      ["evaluation_date","Date de l’évaluation","date"],
      ["evaluation_heure","Heure de l’évaluation","time"],
      ["evaluation_resultats","Résultats","area"]
    ]
  }
};

function rowCount(g){
  return Math.min(Math.max(parseInt(data[g+"_n"])||1,1),MAX_ROWS);
}

/* ===== SYNCHRONISATION DES BESOINS ET DES ÉVALUATIONS ===== */
function syncRelationSignsFromNeed(index){
  const selectedNeed=String(data[`rel_${index}_besoin`]||"").trim();
  const signsKey=`rel_${index}_signes`;
  const autoKey=`rel_${index}_auto`;
  const currentSigns=String(data[signsKey]||"");
  const autoState=String(data[autoKey]||"");

  if(!selectedNeed){
    if(autoState==="AUTO") data[signsKey]="";
    if(autoState!=="MANUAL") data[autoKey]="";
    return;
  }

  const unmetIndex=Array.from({length:rowCount("nonsat")},(_,i)=>i).find(i=>
    String(data[`nonsat_${i}_besoin`]||"").trim()===selectedNeed
  );

  const suggestedSigns=unmetIndex===undefined
    ? ""
    : String(data[`nonsat_${unmetIndex}_actions`]||"").trim();

  if(autoState==="MANUAL") return;

  if(autoState==="AUTO"||!currentSigns.trim()){
    data[signsKey]=suggestedSigns;
    data[autoKey]=suggestedSigns?"AUTO":"";
  }else{
    data[autoKey]="MANUAL";
  }
}

function filledNeeds(){
  return BESOINS.filter(([id])=>ASPECTS.some(aspect=>COLS.some(column=>
    String(data[`${id}_${aspect[0]}_${column[0]}`]||"").trim()
  )));
}


function syncUnmetNeedActions(index,force=false){
  const needLabel=String(
    data[`nonsat_${index}_besoin`]||""
  ).trim();

  const actionsKey=`nonsat_${index}_actions`;
  const autoKey=`nonsat_${index}_actions_auto`;

  if(!force&&data[autoKey]==="MANUAL") return;

  const actions=buildUnmetNeedActions(needLabel);

  data[actionsKey]=actions;
  data[autoKey]=actions?"AUTO":"";

  // Actualiser les signes des analyses cliniques associées.
  for(let i=0;i<rowCount("rel");i++){
    if(data[`rel_${i}_besoin`]===needLabel){
      syncRelationSignsFromNeed(i);
    }
  }
}


function proposeNeed(id){
  const needIndex=BESOINS.findIndex(([needId])=>needId===id);

  if(needIndex<0) return;

  const label=`${needIndex+1}. ${BESOINS[needIndex][1]}`;
  const n=rowCount("nonsat");

  for(let i=0;i<n;i++){
    if(data[`nonsat_${i}_besoin`]===label) return;
  }

  const emptyIndex=Array.from({length:n},(_,i)=>i).find(i=>
    DYN.nonsat.f.every(([key])=>!String(data[`nonsat_${i}_${key}`]||"").trim())
  );

  const targetIndex=emptyIndex===undefined?n:emptyIndex;

  if(targetIndex>=MAX_ROWS){
    setAppMessage(`Le nombre maximal de besoins (${MAX_ROWS}) est atteint.`);
    return;
  }

  if(targetIndex===n) data.nonsat_n=String(n+1);

  data[`nonsat_${targetIndex}_besoin`]=label;

  update();
  saveDraft();
}

/* ===== GÉNÉRATION D'UN DIAGNOSTIC RÉEL ===== */
function createDiagnosisFromRelation(index){
  const problem=String(data[`rel_${index}_prob`]||"").trim();
  const cause=String(data[`rel_${index}_cause`]||"").trim();
  const signs=String(data[`rel_${index}_signes`]||"").trim();

  if(!problem||!cause||!signs){
    setAppMessage("Complétez le problème, la cause et les signes ou données cliniques avant de préparer le diagnostic.");
    return;
  }

  const diagnosis=`${problem} lié à ${cause}, se manifestant par ${signs}`;
  const n=rowCount("dreel");

  const existingIndex=Array.from({length:n},(_,i)=>i).find(i=>
    !String(data[`dreel_${i}_txt`]||"").trim()
  );

  if(existingIndex===undefined&&n>=MAX_ROWS){
    setAppMessage(`Le nombre maximal de diagnostics (${MAX_ROWS}) est atteint.`);
    return;
  }

  const targetIndex=existingIndex===undefined?n:existingIndex;

  if(targetIndex===n) data.dreel_n=String(n+1);

  data[`dreel_${targetIndex}_txt`]=diagnosis;
  update();
  saveDraft();

  const target=document.getElementById(`f_dreel_${targetIndex}_txt`);

  target?.scrollIntoView({behavior:"smooth",block:"center"});
  target?.focus({preventScroll:true});
}

/* ===== AJOUT ET SUPPRESSION DES LIGNES ===== */
function addRow(g){
  const n=rowCount(g);

  if(n>=MAX_ROWS) return;

  data[g+"_n"]=String(n+1);

  update();
  saveDraft();
}

function delRow(g,idx){
  const n=rowCount(g);
  const i=parseInt(idx);

  if(n<2||isNaN(i)||i<0||i>=n) return;

  // Avant de supprimer un plan, conserver les évaluations déjà réalisées.
  if(g==="care"){
    for(let j=0;j<rowCount("eval");j++){
      const reference=String(data[`eval_${j}_plan`]||"");
      const match=reference.match(/^care_(\d+)$/);

      if(!match) continue;

      const linkedIndex=Number(match[1]);

      if(linkedIndex===i) data[`eval_${j}_plan`]="";
      else if(linkedIndex>i) data[`eval_${j}_plan`]=`care_${linkedIndex-1}`;
    }
  }

  // Réindexer les références des diagnostics dans les plans existants.
  if(g==="dreel"||g==="drisk"){
    for(let j=0;j<rowCount("care");j++){
      const key=`care_${j}_diagnostic`;
      const reference=String(data[key]||"");
      const match=reference.match(/^(dreel|drisk)_(\d+)$/);

      if(!match||match[1]!==g) continue;

      const linkedIndex=Number(match[2]);

      if(linkedIndex===i) data[key]="";
      else if(linkedIndex>i) data[key]=`${g}_${linkedIndex-1}`;
    }
  }

  for(let j=i;j<n-1;j++){
    DYN[g].f.forEach(([k])=>{
      data[`${g}_${j}_${k}`]=data[`${g}_${j+1}_${k}`]||"";
    });
  }

  DYN[g].f.forEach(([k])=>{
    delete data[`${g}_${n-1}_${k}`];
  });

  if(g==="rel"){
    for(let j=i;j<n-1;j++) data[`rel_${j}_auto`]=data[`rel_${j+1}_auto`]||"";
    delete data[`rel_${n-1}_auto`];
  }

  if(g==="nonsat"){
    for(let j=i;j<n-1;j++) data[`obj_${j}_txt`]=data[`obj_${j+1}_txt`]||"";
    delete data[`obj_${n-1}_txt`];

    for(let j=i;j<n-1;j++) data[`int_${j}_txt`]=data[`int_${j+1}_txt`]||"";
    delete data[`int_${n-1}_txt`];

    ["actions","difficultes","suppleance"].forEach(k=>{
      for(let j=i;j<n-1;j++) data[`int_${j}_${k}`]=data[`int_${j+1}_${k}`]||"";
      delete data[`int_${n-1}_${k}`];
    });

    ["date","deleg","edate","eval"].forEach(k=>{
      for(let j=i;j<n-1;j++) data[`plan_${j}_${k}`]=data[`plan_${j+1}_${k}`]||"";
      delete data[`plan_${n-1}_${k}`];
    });
  }

  data[g+"_n"]=String(n-1);

  update();
  saveDraft();
}

function reportRows(values,g){
  const n=Math.min(Math.max(parseInt(values[g+"_n"])||1,1),MAX_ROWS);
  const out=[];

  for(let i=0;i<n;i++){
    DYN[g].f.forEach(([k,l])=>{
      const v=values[`${g}_${i}_${k}`];
      if(v) out.push([n>1?`${i+1}. ${l}`:l,v]);
    });
  }

  return out;
}

/* ===== PROBLÈMES MÉDICAUX ===== */
function reportMedicalRows(values){
  const n=Math.min(Math.max(parseInt(values.pm_n)||1,1),MAX_ROWS);
  const rows=[];

  for(let i=0;i<n;i++){
    const row=DYN.pm.f.map(([k])=>values[`pm_${i}_${k}`]||"");

    if(row.some(Boolean)) rows.push(row);
  }

  return rows;
}

function fdt(v){
  if(!v) return "";

  const [d,t]=v.split("T");

  return d.split("-").reverse().join("/")+(t?" "+t:"");
}

function fdtUs(v){
  if(!v) return "";

  const [date,time]=v.split("T");
  const isoMatch=date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const usMatch=date.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const year=Number(isoMatch?.[1]||usMatch?.[3]);
  const month=Number(isoMatch?.[2]||usMatch?.[1]);
  const day=Number(isoMatch?.[3]||usMatch?.[2]);
  if(!year||year<1000||year>9999||!month||month>12||!day||day>31) return "";

  const parsedDate=new Date(Date.UTC(year,month-1,day));
  if(parsedDate.getUTCFullYear()!==year||parsedDate.getUTCMonth()!==month-1||parsedDate.getUTCDate()!==day) return "";

  const formatted=`${String(month).padStart(2,"0")}/${String(day).padStart(2,"0")}/${year}`;
  return formatted+(time?" "+time:"");
}

/* ===== 4. ÉVÉNEMENTS ===== */
document.addEventListener("toggle",event=>{
  const opened=event.target;

  if(!(opened instanceof HTMLDetailsElement)||!opened.open) return;

  document.querySelectorAll("details[open]").forEach(details=>{
    if(details!==opened) details.open=false;
  });
},true);

function handleRecordActionFromReact(action,id){
  if(!action||!id) return;

  if(action==="open") openSavedRecord(id);
  else if(action==="pdf"){
    try{
      const record=visibleRecords.find(item=>item.id===id)||readRecords().find(item=>item.id===id);

      if(!record) throw new Error("Ce dossier n’existe plus dans le stockage local.");

      showReportPreview(record.data||{});

    }catch(error){
      setAppMessage(`Impossible de lire le dossier : ${readableError(error,"données illisibles")}`);
    }
  }
  else if(action==="supervisor-view") openSupervisorRecord(id);
  else if(action==="submit") submitRecord(id);
  else if(action==="export") exportOneRecord(id);
  else if(action==="delete") deleteSavedRecord(id);
  else if(action==="restore") restoreDeletedRecord(id);
  else if(action==="delete-permanent") permanentlyDeleteRecord(id);
}

window.addEventListener("demarche:record-action",event=>{
  const {action,id}=event.detail||{};
  handleRecordActionFromReact(action,id);
});

window.addEventListener("demarche:dashboard-action",event=>{
  const action=event.detail?.action;

  if(action==="continue"){
    window.dispatchEvent(new CustomEvent("demarche:view",{detail:{view:"app"}}));
    window.scrollTo({top:0,behavior:"auto"});
  }
  else if(action==="new"){
    startNewRecord();
    window.dispatchEvent(new CustomEvent("demarche:view",{detail:{view:"app"}}));
    window.scrollTo({top:0,behavior:"auto"});
  }
  else if(action==="library"){
    window.dispatchEvent(new CustomEvent("demarche:view",{detail:{view:"library"}}));
    window.scrollTo({top:0,behavior:"auto"});
  }
  else if(action==="records"){
    setRecordsView(true);
  }
});

document.addEventListener("click",e=>{
  if(e.target.closest("[data-open-app]")){
    window.dispatchEvent(new CustomEvent("demarche:view",{detail:{view:"dashboard"}}));

    window.scrollTo({top:0,behavior:"auto"});
    return;
  }

  if(e.target.closest("#backHome")){
    closeNavigationMenu();

    window.dispatchEvent(new CustomEvent("demarche:view",{detail:{view:"landing"}}));

    window.scrollTo({top:0,behavior:"auto"});
    return;
  }

  const recordButton=e.target.closest("[data-record-action]");

  if(recordButton){
    if(recordButton.dataset.recordAction==="open") openSavedRecord(recordButton.dataset.recordId);
    else if(recordButton.dataset.recordAction==="pdf"){
      try{
        const record=visibleRecords.find(item=>item.id===recordButton.dataset.recordId)||readRecords().find(item=>item.id===recordButton.dataset.recordId);

        if(record) showReportPreview(record.data);
        else setAppMessage("Ce dossier n’existe plus dans le stockage local.");

      }catch(error){
        setAppMessage(`Impossible de lire le dossier : ${error instanceof Error?error.message:"données illisibles"}`);
      }
    }
    else if(recordButton.dataset.recordAction==="delete") deleteSavedRecord(recordButton.dataset.recordId);
    else if(recordButton.dataset.recordAction==="restore") restoreDeletedRecord(recordButton.dataset.recordId);
    else if(recordButton.dataset.recordAction==="delete-permanent") permanentlyDeleteRecord(recordButton.dataset.recordId);
    else if(recordButton.dataset.recordAction==="submit") submitRecord(recordButton.dataset.recordId);
    else if(recordButton.dataset.recordAction==="export") exportOneRecord(recordButton.dataset.recordId);
    else if(recordButton.dataset.recordAction==="correction") openSupervisorRecord(recordButton.dataset.recordId);
    else if(recordButton.dataset.recordAction==="supervisor-view") openSupervisorRecord(recordButton.dataset.recordId);
    else if(recordButton.dataset.recordAction==="feedback") requestRecordFeedback(recordButton.dataset.recordId);
    else if(recordButton.dataset.recordAction==="return") returnRecordToStudent(recordButton.dataset.recordId);
    else if(recordButton.dataset.recordAction==="note") gradeRecord(recordButton.dataset.recordId);
    else if(recordButton.dataset.recordAction==="validate") validateRecord(recordButton.dataset.recordId);

    return;
  }

  if(e.target.closest("#supervisorMode")){
    const enabled=e.target.closest("#supervisorMode").textContent.includes("Espace");

    setSupervisorMode(enabled);
    return;
  }

  if(e.target.closest("#newRecord")){
    if(Object.keys(data).length&&!window.confirm("Commencer un nouveau dossier ? Le brouillon actuel sera effacé, mais les dossiers déjà enregistrés resteront disponibles.")) return;

    startNewRecord();
    setRecordsView(false);

    $("#form").scrollIntoView({behavior:"smooth"});
    return;
  }

  if(e.target.closest("#backToForm")){ setRecordsView(false); return; }
  if(e.target.closest("#submitFinal")){ submitCurrentRecord(); return; }
  if(e.target.closest("#exportRecords")){ exportRecords(); return; }
  if(e.target.closest("#importRecords")){ $("#importFile").click(); return; }
  if(e.target.closest("#installApp")){ installApp(); return; }

  if(e.target.closest("[data-account-logout]")){
    closeNavigationMenu();
    if(supabaseConfigured) supabase.auth.signOut();
    else window.dispatchEvent(new CustomEvent("demarche:view",{detail:{view:"landing"}}));
    return;
  }

  const suggestedNeed=e.target.closest("[data-suggest-need]");

  if(suggestedNeed){
    proposeNeed(suggestedNeed.dataset.suggestNeed);
    return;
  }

  const diagnosisButton=e.target.closest("[data-diagnosis-from]");

  if(diagnosisButton){
    createDiagnosisFromRelation(diagnosisButton.dataset.diagnosisFrom);
    return;
  }

  if(e.target.closest("#exportPdf")){
    if(validateData()) showReportPreview({...data});
    return;
  }

  if(e.target.closest("#closePreview")){ closeReportPreview(); return; }

  if (e.target.closest("#downloadReportPdf")) {
  downloadReportPdf();
  return;
}

if (
  e.target.closest("#savePreviewPdf") ||
  e.target.closest("#printPreview")
) {
  printReport();
  return;
}
  const menuToggle=e.target.closest("#accountTrigger, #menuToggle");

  if(menuToggle){
    const open=menuToggle.getAttribute("aria-expanded")!=="true";
    const nav=$("#nav");

    if(open){
      if(navigationCloseTimer){
        window.clearTimeout(navigationCloseTimer);
        navigationCloseTimer=null;
      }

      nav.classList.remove("hidden");
      nav.inert=false;
      nav.setAttribute("aria-hidden","false");

      void nav.offsetHeight;

      nav.classList.add("is-open");

    }else{
      closeNavigationMenu();
    }

    menuToggle.setAttribute("aria-expanded",String(open));
    menuToggle.setAttribute("aria-label",open?"Fermer le menu du compte":"Ouvrir le menu du compte");

    return;
  }

  if(e.target.id==="nav"){
    closeNavigationMenu({restoreFocus:true});
    return;
  }

  if(!e.target.closest("#nav")) closeNavigationMenu();

  const t=e.target.closest("button");

  if(!t) return;

  if(t.dataset.view==="app"){
  closeNavigationMenu();
  setSupervisorMode(false);
  setRecordsView(false);
  return;
}


  if(t.dataset.view==="library"||t.dataset.view==="dashboard"||t.dataset.view==="profile"){
    closeNavigationMenu();
    setSupervisorMode(false);
    window.dispatchEvent(new CustomEvent("demarche:view",{detail:{view:t.dataset.view}}));
    window.scrollTo({top:0,behavior:"auto"});
    return;
  }

  if(t.dataset.view==="records"||t.dataset.view==="supervisor"||t.dataset.view==="admin"){
    closeNavigationMenu();

    setSupervisorMode(t.dataset.view==="supervisor" && (appRole==="supervisor" || appRole==="admin"));

    window.dispatchEvent(new CustomEvent("demarche:view",{detail:{view:t.dataset.view==="admin"?"admin":"records"}}));

    if(t.dataset.view!=="admin") setRecordsView(true);

    return;
  }

  if(t.dataset.go!==undefined){
    const section=t.dataset.go==="general"
      ? $(".general-data")
      : t.dataset.go==="needs"
        ? document.querySelector(`fieldset[data-s="${S.length}"]`)
      : /-sec$/.test(t.dataset.go)
        ? document.getElementById(t.dataset.go)
      : +t.dataset.go<S.length
        ? document.querySelector(`.section-details[data-s="${t.dataset.go}"]`)
        : document.querySelector(`fieldset[data-s="${t.dataset.go}"]`);

    const wizardStage=section.closest(".wizard-stage");

    if(wizardStage) setWizardStep(Number(wizardStage.dataset.wizardStep),{scroll:false});

    if(section.matches(".section-details")) section.open=true;

    closeNavigationMenu();

    section.scrollIntoView({behavior:"smooth"});
  }
  else if(t.dataset.add) addRow(t.dataset.add);
  else if(t.dataset.del) delRow(...t.dataset.del.split(":"));
  else if(t.id==="save") save();
});

/* ===== VALIDATION ET ENREGISTREMENT ===== */
function missingFields(){
  const missing=[];

  S.forEach(s=>s.f.forEach(f=>{
    if(f.req&&!data[f.id]) missing.push(f);
  }));

  return missing;
}

function missingMessage(missing){
  return "Champs obligatoires manquants : "+missing.map(f=>f.l).join(", ")+".";
}

function refreshValidation(){
  if($("#msg").dataset.kind!=="validation") return;

  const missing=missingFields();

  if(missing.length) setAppMessage(missingMessage(missing),false,"validation");
  else setAppMessage("");
}

function validateData(){
  const missing=missingFields();

  document.querySelectorAll(".bad").forEach(n=>n.classList.remove("bad"));

  if(missing.length){
    missing.forEach(f=>{
      const el=document.getElementById("f_"+f.id);
      if(el) el.classList.add("bad");
    });

    setAppMessage(missingMessage(missing),false,"validation");

    const firstField=missing[0];
    const section=S.findIndex(section=>section.f.includes(firstField));

    if(section>=0){
      setWizardStep(0,{scroll:false});

      const details=document.querySelector(`.section-details[data-s="${section}"]`);

      details.open=true;
      details.scrollIntoView({behavior:"smooth"});

      document.getElementById("f_"+firstField.id).focus();
    }

    return false;
  }

  setAppMessage("");
  return true;
}

async function save(){
  if(!validateData()) return;

  try{
    const records=readRecords();

    if(!Array.isArray(records)) throw new Error("La liste des dossiers locaux est illisible.");

    const savedAt=new Date().toISOString();
    const title=[data.prenom,data.nom].filter(Boolean).join(" ")||"Dossier sans nom";
    const existingIndex=records.findIndex(record=>record.id===currentRecordId);
    const previous=existingIndex>=0?records[existingIndex]:null;

    const record={
      id:currentRecordId||makeId(),
      title,
      data:{...data},
      savedAt,
      status:previous?.status||"draft",
      correction:previous?.correction||"",
      sectionCorrections:previous?.sectionCorrections||{},
      feedback:previous?.feedback||"",
      note:previous?.note??"",
      reviewedAt:previous?.reviewedAt||null,
      submittedAt:previous?.submittedAt||null
    };

    if(supabaseConfigured){
      const {data:{user}}=await supabase.auth.getUser();

      if(!user) throw new Error("Votre session a expiré. Reconnectez-vous.");

      const {error}=await supabase.from("records").upsert({
        id:record.id,
        student_id:user.id,
        title:record.title,
        data:record.data,
        status:record.status,
        updated_at:savedAt
      });

      if(error) throw error;
    }

    if(existingIndex>=0) records[existingIndex]=record;
    else records.push(record);

    localStorage.setItem(recordsKey(),JSON.stringify(records));

    currentRecordId=record.id;

    localStorage.setItem(draftKey(),JSON.stringify({recordId:currentRecordId,data:{...data}}));

    await refreshRecords();

    setAppMessage("Dossier enregistré dans ce navigateur.",true);

  }catch(error){
    setAppMessage(`Impossible d’enregistrer le dossier : ${readableError(error,"stockage indisponible")}`);
  }
}

document.addEventListener("change",e=>{
  if(e.target.id!=="importFile") return;

  const file=e.target.files&&e.target.files[0];

  if(file) importRecords(file);

  e.target.value="";
});

window.addEventListener("beforeinstallprompt",event=>{
  event.preventDefault();

  deferredInstallPrompt=event;

  $("#installApp").classList.remove("hidden");
});

window.addEventListener("appinstalled",()=>{
  deferredInstallPrompt=null;

  $("#installApp").classList.add("hidden");

  $("#status").textContent="Application installée sur cet appareil.";
});

document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){
    const openNavigation=!$("#nav").classList.contains("hidden");

    if(openNavigation){
      closeNavigationMenu({restoreFocus:true});
    }
  }
});

export function initializeLegacyApp({role="student"}={}){
  appRole=role;

  try{
    migrateAccountLocalData();
  }catch(error){
    setAppMessage(`Les dossiers locaux existants n’ont pas pu être regroupés : ${error instanceof Error?error.message:"stockage indisponible"}`);
  }

  migrateActiveAccountData();
  initializeAppearance();
  loadCurrentDraft();
  build();
  enableOfflineApp();
}
