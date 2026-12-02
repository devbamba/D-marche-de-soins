export const pedagogicalLibrary = [
  {
    id: "diag-douleur-aigue",
    category: "Diagnostic infirmier",
    title: "Douleur aiguë",
    tags: ["douleur", "diagnostic réel", "confort"],
    context: "Exemple fictif : une personne signale une douleur récente après une intervention.",
    content: "Douleur aiguë liée à un facteur physique, se manifestant par une plainte douloureuse et une attitude antalgique.",
    objective: "Dans les prochaines heures, la personne verbalise une diminution de sa douleur et adopte une position plus confortable.",
    interventions: [
      "Évaluer la douleur avec une échelle adaptée et réévaluer après chaque intervention.",
      "Installer la personne confortablement et favoriser les mesures non médicamenteuses adaptées.",
      "Transmettre l’évolution de la douleur et appliquer la prescription selon le cadre de soins."
    ]
  },
  {
    id: "diag-respiration",
    category: "Diagnostic infirmier",
    title: "Altération des échanges gazeux",
    tags: ["respiration", "dyspnée", "diagnostic réel"],
    context: "Exemple fictif : dyspnée et toux observées chez une personne hospitalisée.",
    content: "Altération des échanges gazeux liée à une atteinte respiratoire, se manifestant par une dyspnée et une toux.",
    objective: "La personne maintient une respiration plus confortable et signale rapidement toute aggravation de la gêne respiratoire.",
    interventions: [
      "Observer la fréquence, le rythme, l’amplitude respiratoire et les signes de détresse.",
      "Installer en position facilitant la respiration et limiter les efforts inutiles.",
      "Surveiller les paramètres prescrits et alerter selon les protocoles du service."
    ]
  },
  {
    id: "diag-chute",
    category: "Diagnostic infirmier",
    title: "Risque de chute",
    tags: ["sécurité", "prévention", "diagnostic à risque"],
    context: "Exemple fictif : faiblesse musculaire et environnement nouveau chez une personne hospitalisée.",
    content: "Risque de chute lié à une faiblesse musculaire et à un environnement de soins nouveau.",
    objective: "Pendant le séjour, la personne sollicite de l’aide avant tout déplacement à risque et aucune chute ne survient.",
    interventions: [
      "Repérer les facteurs de risque et réévaluer la situation lors de tout changement d’état.",
      "Garder l’environnement dégagé et les objets utiles accessibles.",
      "Expliquer à la personne et à l’entourage quand et comment demander de l’aide."
    ]
  },
  {
    id: "objectif-hydratation",
    category: "Objectif de soins",
    title: "Hydratation adaptée",
    tags: ["hydratation", "surveillance", "objectif"],
    context: "Exemple fictif à adapter aux prescriptions, aux habitudes et à l’état clinique de la personne.",
    content: "La personne participe à une hydratation adaptée à ses besoins et aux consignes de l’équipe.",
    objective: "Sur la journée, les apports hydriques sont tracés et la personne identifie les signes devant être signalés.",
    interventions: [
      "Recueillir les habitudes, les apports et les éventuelles difficultés à boire.",
      "Proposer les boissons autorisées à intervalles réguliers et tracer les apports selon l’organisation du service.",
      "Surveiller les signes cliniques pertinents et transmettre toute évolution inhabituelle."
    ]
  },
  {
    id: "intervention-mobilisation",
    category: "Intervention infirmière",
    title: "Mobilisation progressive",
    tags: ["mobilité", "autonomie", "intervention"],
    context: "Exemple fictif : reprise progressive des déplacements après une période d’alitement.",
    content: "Accompagner une mobilisation progressive en tenant compte de la tolérance de la personne et des consignes de l’équipe.",
    objective: "La personne réalise les déplacements prévus avec le niveau d’aide adapté et sans signe d’intolérance.",
    interventions: [
      "Évaluer la capacité, la douleur et la fatigue avant la mobilisation.",
      "Sécuriser le déplacement et encourager la participation de la personne.",
      "Observer la tolérance pendant et après l’activité, puis transmettre les résultats."
    ]
  },
  {
    id: "cas-respiratoire",
    category: "Cas clinique fictif",
    title: "Dyspnée et toux à l’admission",
    tags: ["cas clinique", "respiration", "analyse"],
    context: "Mme A., 58 ans, est accueillie pour une gêne respiratoire apparue depuis deux jours. Elle signale une toux et une fatigue inhabituelle. Les données doivent être complétées par l’étudiant à partir d’une situation pédagogique encadrée.",
    content: "Pistes de travail : recueillir les signes respiratoires, rechercher les facteurs associés, identifier les besoins perturbés et distinguer les données observées des déclarations de la personne.",
    objective: "Formuler un objectif mesurable, daté et adapté aux données réellement recueillies.",
    interventions: [
      "Organiser le recueil des données respiratoires et des facteurs de confort.",
      "Hiérarchiser les signes nécessitant une surveillance et une transmission.",
      "Justifier chaque intervention par une donnée recueillie ou une consigne de soins."
    ]
  },
  {
    id: "methode-recueil-donnees",
    category: "Méthodologie",
    title: "Organiser le recueil de données",
    tags: ["recueil", "données", "observation", "entretien", "méthode"],
    needs: ["Tous les besoins fondamentaux"],
    level: "Débutant",
    context: "Fiche de méthode pour préparer un recueil structuré et éviter les informations non vérifiées.",
    content: "Distinguer les données subjectives rapportées par la personne, les données objectives observées ou mesurées, les antécédents, les habitudes de vie et les informations du dossier.",
    objective: "À la fin du recueil, les informations utiles sont classées, datées et reliées aux besoins fondamentaux concernés.",
    interventions: [
      "Commencer par l’identité, le motif de prise en charge et le contexte d’admission.",
      "Utiliser des questions ouvertes puis préciser avec des questions ciblées.",
      "Vérifier la cohérence des informations et distinguer un fait d’une interprétation."
    ]
  },
  {
    id: "methode-besoins",
    category: "Méthodologie",
    title: "Relier les données aux besoins fondamentaux",
    tags: ["besoins", "analyse", "données cliniques", "raisonnement"],
    needs: ["Tous les besoins fondamentaux"],
    level: "Débutant",
    context: "Fiche de méthode pour passer d’une donnée recueillie à une analyse prudente du besoin concerné.",
    content: "Une donnée renseignée n’est pas automatiquement un besoin non satisfait : il faut préciser ce qui est observé, ce qui est ressenti, ce qui est attendu et ce qui nécessite une aide.",
    objective: "Pour chaque besoin retenu, l’étudiant justifie la sélection par au moins une donnée recueillie et vérifiable.",
    interventions: [
      "Regrouper les données qui concernent le même besoin.",
      "Repérer les ressources, les difficultés et le niveau d’autonomie de la personne.",
      "Demander une précision lorsque la donnée est trop générale ou ambiguë."
    ]
  },
  {
    id: "methode-diagnostic",
    category: "Méthodologie",
    title: "Construire un diagnostic infirmier",
    tags: ["diagnostic", "problème", "cause", "signes", "formulation"],
    needs: ["Tous les besoins fondamentaux"],
    level: "Intermédiaire",
    context: "Guide de formulation à utiliser après l’analyse des données et l’identification d’un besoin non satisfait.",
    content: "Problème infirmier lié à une cause ou un facteur associé, se manifestant par des signes et des données cliniques lorsqu’il s’agit d’un diagnostic réel.",
    objective: "La formulation distingue clairement le problème, la cause et les signes qui la justifient.",
    interventions: [
      "S’appuyer sur les données présentes dans le dossier et non sur une supposition.",
      "Ne pas confondre un diagnostic infirmier avec un diagnostic médical.",
      "Pour un risque, identifier les facteurs de risque sans inventer de signes actuels."
    ]
  },
  {
    id: "methode-smart",
    category: "Méthodologie",
    title: "Formuler un objectif mesurable",
    tags: ["objectif", "SMART", "résultat", "indicateur", "évaluation"],
    needs: ["Tous les besoins fondamentaux"],
    level: "Intermédiaire",
    context: "Fiche de méthode pour transformer une intention générale en résultat observable.",
    content: "Un objectif utile précise la personne concernée, le résultat attendu, le délai et, lorsque c’est possible, un indicateur observable ou mesurable.",
    objective: "L’étudiant formule un objectif daté, observable et cohérent avec le problème prioritaire identifié.",
    interventions: [
      "Remplacer les verbes vagues comme ‘aller mieux’ par un résultat observable.",
      "Choisir un délai réaliste et un indicateur compréhensible par l’équipe.",
      "Prévoir comment le résultat sera vérifié lors de la réévaluation."
    ]
  },
  {
    id: "methode-evaluation",
    category: "Méthodologie",
    title: "Évaluer et réajuster un plan de soins",
    tags: ["évaluation", "réévaluation", "résultat", "réajustement", "suivi"],
    needs: ["Tous les besoins fondamentaux"],
    level: "Intermédiaire",
    context: "Fiche de méthode pour comparer le résultat observé avec l’objectif prévu.",
    content: "L’évaluation compare les données observées au résultat attendu, explique l’écart éventuel et conduit à maintenir, modifier ou compléter le plan.",
    objective: "À la date prévue, l’équipe dispose d’une conclusion argumentée sur l’atteinte ou non de l’objectif.",
    interventions: [
      "Reprendre l’indicateur défini dans l’objectif.",
      "Décrire les résultats observés sans se limiter à ‘mieux’ ou ‘pas mieux’.",
      "Documenter la décision et les actions à poursuivre ou à réajuster."
    ]
  },
  {
    id: "cas-chute",
    category: "Cas clinique fictif",
    title: "Prévention d’une chute",
    tags: ["cas clinique", "chute", "sécurité", "autonomie"],
    needs: ["Éviter les dangers", "Se mouvoir et maintenir une bonne posture"],
    level: "Débutant",
    context: "M. B., 76 ans, arrive dans un environnement inconnu. Il se lève seul la nuit et signale une faiblesse lorsqu’il marche.",
    content: "Pistes de travail : recueillir les antécédents de chute, observer la marche, repérer l’environnement à risque et rechercher les aides disponibles.",
    objective: "Pendant la période observée, M. B. demande de l’aide avant un déplacement nocturne et l’environnement reste sécurisé.",
    interventions: [
      "Évaluer la mobilité et les facteurs de risque avec la personne.",
      "Rendre accessibles la sonnette, les lunettes et les aides techniques prescrites.",
      "Réévaluer l’adhésion aux consignes et transmettre toute difficulté."
    ]
  },
  {
    id: "diag-anxiete",
    category: "Diagnostic infirmier",
    title: "Anxiété face à l’hospitalisation",
    tags: ["anxiété", "communication", "diagnostic réel"],
    needs: ["Communiquer avec ses semblables", "Se réaliser"],
    level: "Débutant",
    context: "Exemple fictif : une personne exprime une inquiétude importante avant un examen et pose les mêmes questions à plusieurs reprises.",
    content: "Anxiété liée à une situation de santé inconnue, se manifestant par des inquiétudes répétées et une difficulté à se concentrer.",
    objective: "Dans la journée, la personne verbalise ses inquiétudes et identifie au moins une ressource pouvant la rassurer.",
    interventions: [
      "Accueillir les questions dans un environnement calme et reformuler les informations importantes.",
      "Repérer les signes d’anxiété et respecter le rythme de compréhension de la personne.",
      "Transmettre les inquiétudes persistantes à l’équipe et proposer les ressources disponibles."
    ]
  },
  {
    id: "objectif-douleur",
    category: "Objectif de soins",
    title: "Objectif SMART pour une douleur",
    tags: ["douleur", "SMART", "indicateur", "évaluation"],
    needs: ["Dormir et se reposer"],
    level: "Intermédiaire",
    context: "Exemple fictif à adapter après l’évaluation initiale et selon les prescriptions.",
    content: "Dans les deux heures, la personne évalue sa douleur à 3/10 ou moins au repos et indique la mesure de confort qui lui est la plus utile.",
    objective: "L’objectif précise un délai, une valeur observable et la participation de la personne.",
    interventions: [
      "Mesurer la douleur avec la même échelle avant et après l’intervention.",
      "Associer les mesures de confort autorisées au traitement prescrit.",
      "Documenter le résultat obtenu et réajuster la surveillance si l’objectif n’est pas atteint."
    ]
  },
  {
    id: "cas-deshydratation",
    category: "Cas clinique fictif",
    title: "Apports hydriques insuffisants",
    tags: ["hydratation", "surveillance", "cas clinique"],
    needs: ["Boire et manger"],
    level: "Intermédiaire",
    context: "Mme C., 72 ans, boit peu depuis son admission et signale des nausées intermittentes. Les données doivent être complétées par l’étudiant.",
    content: "Pistes de travail : rechercher les habitudes, les quantités réellement consommées, les facteurs qui limitent les apports et les signes à surveiller.",
    objective: "Sur la journée, les apports sont tracés et la personne identifie avec l’équipe les boissons tolérées.",
    interventions: [
      "Observer et tracer les apports selon l’organisation du service.",
      "Rechercher les préférences et les causes de la diminution des apports.",
      "Alerter l’équipe face à tout signe clinique inhabituel ou aggravation."
    ]
  }
];
