import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabaseClient.js";

export function AdminPanel() {
  const [profiles, setProfiles] = useState([]);
  const [records, setRecords] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedSupervisor, setSelectedSupervisor] = useState("");
  const [encadreurEmail, setEncadreurEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const students = useMemo(() => profiles.filter(profile => profile.role === "student"), [profiles]);
  const supervisors = useMemo(() => profiles.filter(profile => profile.role === "supervisor"), [profiles]);
  const studentRecords = records.filter(record => record.student_id === selectedStudent);

  async function loadData() {
    setLoading(true);
    setMessage("");
    const [{data: profileData, error: profileError}, {data: recordData, error: recordError}] = await Promise.all([
      supabase.from("profiles").select("id,email,full_name,role").order("created_at", {ascending: false}),
      supabase.from("records").select("id,title,student_id,supervisor_id,status,updated_at").order("updated_at", {ascending: false})
    ]);
    if (profileError || recordError) setMessage(profileError?.message || recordError?.message || "Impossible de charger les données.");
    setProfiles(profileData || []);
    setRecords(recordData || []);
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);

  async function promoteSupervisor(event) {
    event.preventDefault();
    setMessage("");
    const email = encadreurEmail.trim().toLowerCase();
    const profile = profiles.find(item => item.email?.toLowerCase() === email);
    if (!profile) {
      setMessage("Ce compte n’existe pas encore. Demandez d’abord à l’encadreur de créer son compte.");
      return;
    }
    const {error} = await supabase.from("profiles").update({role: "supervisor"}).eq("id", profile.id);
    if (error) setMessage(error.message);
    else {
      setEncadreurEmail("");
      setMessage("Le compte est maintenant encadreur.");
      await loadData();
    }
  }

  async function assignStudent(event) {
    event.preventDefault();
    if (!selectedStudent || !selectedSupervisor) return;
    const {error: profileError} = await supabase.from("profiles").update({supervisor_id: selectedSupervisor}).eq("id", selectedStudent);
    const {error} = profileError ? {error: profileError} : await supabase.from("records").update({supervisor_id: selectedSupervisor}).eq("student_id", selectedStudent);
    if (error) setMessage(error.message);
    else {
      setMessage("Les dossiers de l’étudiant ont été attribués à l’encadreur.");
      await loadData();
    }
  }

  return <section className="admin-panel" aria-labelledby="adminTitle">
    <div className="admin-heading">
      <div><p className="workflow-kicker">Gestion de la plateforme</p><h2 id="adminTitle">Administration</h2></div>
      <span className="admin-count">{students.length} étudiant(s) · {supervisors.length} encadreur(s)</span>
    </div>
    {message && <p className="admin-message" role="status">{message}</p>}
    {loading ? <p className="empty-records">Chargement…</p> : <>
      <section className="admin-card" aria-labelledby="promoteTitle">
        <h3 id="promoteTitle">Ajouter un encadreur</h3>
        <p>Le compte doit d’abord avoir été créé depuis la page de connexion.</p>
        <form className="admin-inline-form" onSubmit={promoteSupervisor}>
          <input type="email" value={encadreurEmail} onChange={event => setEncadreurEmail(event.target.value)} placeholder="Email de l’encadreur" required />
          <button type="submit" className="btn">Promouvoir encadreur</button>
        </form>
      </section>
      <section className="admin-card" aria-labelledby="assignTitle">
        <h3 id="assignTitle">Attribuer un étudiant</h3>
        <p>Tous les dossiers actuels de l’étudiant seront associés à l’encadreur choisi.</p>
        <form className="admin-assignment-form" onSubmit={assignStudent}>
          <label htmlFor="adminStudent">Étudiant</label>
          <select id="adminStudent" value={selectedStudent} onChange={event => setSelectedStudent(event.target.value)} required>
            <option value="">Choisir un étudiant</option>
            {students.map(student => <option value={student.id} key={student.id}>{student.full_name || student.email}</option>)}
          </select>
          <label htmlFor="adminSupervisor">Encadreur</label>
          <select id="adminSupervisor" value={selectedSupervisor} onChange={event => setSelectedSupervisor(event.target.value)} required>
            <option value="">Choisir un encadreur</option>
            {supervisors.map(supervisor => <option value={supervisor.id} key={supervisor.id}>{supervisor.full_name || supervisor.email}</option>)}
          </select>
          <button type="submit" className="btn">Attribuer les dossiers</button>
        </form>
        {selectedStudent && <div className="admin-record-list"><strong>Dossiers de l’étudiant</strong>{studentRecords.length ? studentRecords.map(record => <span key={record.id}>{record.title} · {record.status}</span>) : <span>Aucun dossier enregistré.</span>}</div>}
      </section>
    </>}
  </section>;
}
