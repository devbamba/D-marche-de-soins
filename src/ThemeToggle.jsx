import { useEffect, useState } from "react";

const APPEARANCE_KEY = "demarcheSoins.appearance.v1";
const APPEARANCE_EVENT = "demarche:appearance-change";

function readAppearance() {
  try {
    const saved = localStorage.getItem(APPEARANCE_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

export function ThemeToggle({ className = "" }) {
  const [appearance, setAppearance] = useState(readAppearance);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  const darkMode = appearance === "dark" || (appearance === "system" && systemDark);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-color-scheme: dark)");
    const handlePreferenceChange = event => setSystemDark(event.matches);
    const handleAppearanceChange = event => setAppearance(event.detail.appearance);

    preference.addEventListener("change", handlePreferenceChange);
    window.addEventListener(APPEARANCE_EVENT, handleAppearanceChange);
    return () => {
      preference.removeEventListener("change", handlePreferenceChange);
      window.removeEventListener(APPEARANCE_EVENT, handleAppearanceChange);
    };
  }, []);

  useEffect(() => {
    if (appearance === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = appearance;

    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = darkMode ? "#10348f" : "#123caa";
  }, [appearance, darkMode]);

  function toggleAppearance() {
    const nextAppearance = darkMode ? "light" : "dark";
    setAppearance(nextAppearance);

    try {
      localStorage.setItem(APPEARANCE_KEY, nextAppearance);
    } catch (error) {
      const status = document.querySelector("#status");
      if (status) {
        status.textContent = `Le mode a changé, mais la préférence n’a pas pu être enregistrée : ${error instanceof Error ? error.message : "stockage indisponible"}`;
      }
    }

    window.dispatchEvent(new CustomEvent(APPEARANCE_EVENT, {
      detail: { appearance: nextAppearance }
    }));
  }

  return (
    <button
      type="button"
      className={`landing-theme-toggle${className ? ` ${className}` : ""}`}
      aria-label={darkMode ? "Activer le mode clair" : "Activer le mode sombre"}
      aria-pressed={darkMode}
      title={darkMode ? "Activer le mode clair" : "Activer le mode sombre"}
      onClick={toggleAppearance}
    >
      <svg className="theme-icon theme-icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.6 8.6 0 1 0 20.2 15.4Z"/>
      </svg>
      <svg className="theme-icon theme-icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4"/>
        <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>
      </svg>
    </button>
  );
}
