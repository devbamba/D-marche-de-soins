import { createRoot } from "react-dom/client";
import { AppShell } from "./AppShell.jsx";
import "../style.css";

/* Le moteur historique et le formulaire ne sont chargés qu'après l'initialisation de l'espace. */
const initializeLegacyApp = options => import("../app.js").then(module => module.initializeLegacyApp(options));

createRoot(document.getElementById("root")).render(
  <AppShell onReady={initializeLegacyApp}/>
);
