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
      <button type="button" className="account-menu-item" data-view="profile"><Icon name="user" size={18} /><span>Mon profil</span></button>
      <button type="button" className="account-menu-item account-menu-danger" data-account-logout><span>Déconnexion</span></button>
    </div>
  );
}
