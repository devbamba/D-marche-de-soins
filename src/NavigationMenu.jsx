import { Icon } from "./Icon.jsx";

const roleLabels = {
  student: "Étudiant",
  supervisor: "Encadreur",
  admin: "Administrateur"
};

export function NavigationMenu({ role = "student" }) {
  return (
    <div className="account-menu-panel">
      <div className="account-menu-heading">
        <span>Mon espace</span>
        <small>{roleLabels[role] || roleLabels.student}</small>
      </div>
      <button type="button" className="account-menu-item" data-view="dashboard"><Icon name="dashboard" size={18} /><span>Tableau de bord</span></button>
      <button type="button" className="account-menu-item" data-view="profile"><Icon name="user" size={18} /><span>Mon profil</span></button>
      <div className="account-settings">
        <button type="button" className="account-menu-item account-settings-toggle" data-appearance-toggle aria-expanded="false" aria-controls="accountAppearanceMenu">
          <Icon name="dashboard" size={18} /><span>Paramètres</span><span className="account-item-chevron" aria-hidden="true" />
        </button>
        <div className="appearance-menu account-appearance-menu hidden" id="accountAppearanceMenu">
          <div className="appearance-title">Apparence</div>
          <button type="button" className="appearance-option" data-appearance="system">Système</button>
          <button type="button" className="appearance-option" data-appearance="light">Mode clair</button>
          <button type="button" className="appearance-option" data-appearance="dark">Mode sombre</button>
        </div>
      </div>
      <button type="button" className="account-menu-item" data-view="library"><Icon name="library" size={18} /><span>Ressources pédagogiques</span></button>
      <button type="button" className="account-menu-item account-menu-danger" data-account-logout><span>Déconnexion</span></button>
    </div>
  );
}
