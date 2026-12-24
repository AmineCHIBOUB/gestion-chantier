import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, FileText, FolderOpen, HardHat, MapPin, MessageSquare, Navigation, Pencil, Upload, Users } from 'lucide-react';
import { api, formulaire, session } from '../api';
import Budget from '../Budget';
import Carte, { coordonnees } from '../Carte';
import Taches from '../Taches';
import { enCours, joli, joursRestants, periode } from '../dates';
import { Champ, Chargement, euros, Fenetre, Jauge, Menu, Personne, Statut, useAction, useConfirmer, useDonnees, Vide } from '../ui';
import { FormulaireChantier } from './Chantiers';

const DOSSIERS = [['plans', 'Plans'], ['autorisation', 'Autorisations'], ['certification', 'Certifications'], ['compte-rendu', 'Comptes rendus'], ['planning', 'Plannings']];

function Fichiers({ idChantier }) {
  const [dossier, setDossier] = useState('plans');
  const plans = dossier === 'plans';
  const { donnees, pret, recharger } = useDonnees(plans ? `chantier/${idChantier}/plans` : `chantier/${idChantier}/documents/${dossier}`);
  const [agir, occupe] = useAction();
  const confirmer = useConfirmer();
  const base = plans ? 'plans' : 'documents';
  const envoyer = async (label) => {
    if (label && await agir(() => (plans ? api.post('plans', formulaire({ chantierIdChantier: idChantier, label })) : api.post(`chantier/${idChantier}/documents/${dossier}`, formulaire({ label }))), 'Fichier ajouté, l’équipe est prévenue.')) recharger();
  };
  return (
    <section className="bloc fichiers" onDragOver={(e) => session.admin && e.preventDefault()} onDrop={(e) => { if (session.admin) { e.preventDefault(); envoyer(e.dataTransfer.files[0]); } }}>
      <header><div className="segments" role="group" aria-label="Type de fichier">{DOSSIERS.map(([cle, titre]) => <button key={cle} aria-pressed={dossier === cle} onClick={() => setDossier(cle)}>{titre}</button>)}</div>
        {session.admin && <label className="bouton"><Upload size={18} />{occupe ? 'Envoi…' : 'Ajouter un fichier'}<input type="file" className="masque" disabled={occupe} onChange={(e) => { envoyer(e.target.files[0]); e.target.value = ''; }} accept={plans ? '.pdf,.jpg,.jpeg,.png,.dwg,.dxf' : '.pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx'} /></label>}</header>
      <ul className="documents">{donnees.map((f) => {
        const id = f.id_plan ?? f.id_document;
        const nom = f.nom ?? `Plan ${id}`;
        return <li key={`${dossier}-${id}`}><button className="document" onClick={() => agir(() => api.telecharger(`${base}/${id}`, nom))}><FileText size={26} strokeWidth={1.5} /><span><strong>{nom}</strong><small>Télécharger</small></span></button>
          {session.admin && <Menu nom={nom} actions={[['Supprimer', async () => { if (await confirmer(`Supprimer « ${nom} » ?`, 'Supprimer') && await agir(() => api.supprimer(`${base}/${id}`), 'Fichier supprimé.')) recharger(); }, true]]} />}</li>;
      })}</ul>
      {pret && !donnees.length && <Vide icone={FolderOpen}>Ce dossier est vide.{session.admin && ' Déposez un fichier ici pour l’ajouter.'}</Vide>}
    </section>
  );
}

function Resume({ chantier: c }) {
  const p = coordonnees(c);
  return (
    <div className="mosaique deux">
      <section className="bloc"><header><h2>Équipe</h2></header>
        {c.equipe.length ? <ul className="liste">{c.equipe.map((a) => <li key={a.id_affectation}><Personne nom={a.nom} detail={periode(a.date_debut, a.date_fin)} />{enCours(a) ? <em className="pastille verte">sur place</em> : joursRestants(a.date_debut) > 0 ? <em className="pastille">à venir</em> : <em className="pastille">terminé</em>}</li>)}</ul> : <Vide icone={Users}>Personne n’est affecté à ce chantier.</Vide>}
      </section>
      <section className="bloc plein"><header><h2>Accès</h2>{p && <a target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/directions?to=${p[0]}%2C${p[1]}`}><Navigation size={16} />Itinéraire</a>}</header>
        {p ? <Carte chantiers={[c]} nom={`Carte : ${c.nom_chantier}`} /> : <Vide icone={MapPin}>Aucune position enregistrée.</Vide>}
      </section>
    </div>
  );
}

export default function Chantier() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { donnees: c, pret, recharger } = useDonnees(`chantier/${id}`, null);
  const [fenetre, setFenetre] = useState(null);
  const [message, setMessage] = useState('');
  const [agir, occupe] = useAction();
  const confirmer = useConfirmer();
  if (!c) return pret ? <Vide icone={HardHat}>Ce chantier n’existe pas, ou vous n’y êtes pas affecté.</Vide> : <Chargement />;
  const onglets = [['resume', 'Résumé'], ['taches', 'Tâches'], ...(session.admin ? [['budget', 'Budget']] : []), ['fichiers', 'Fichiers']];
  const onglet = onglets.some(([o]) => o === params.get('onglet')) ? params.get('onglet') : 'resume';
  const supprimer = async () => { if (await confirmer(`Supprimer « ${c.nom_chantier} », ses affectations, ses tâches, ses dépenses et tous ses fichiers ?`, 'Supprimer le chantier') && await agir(() => api.supprimer(`chantier/${id}`), 'Chantier supprimé.')) navigate('/chantiers'); };
  const duree = c.date_debut && c.date_fin ? joursRestants(c.date_fin) - joursRestants(c.date_debut) + 1 : 0;
  const ecoule = duree ? Math.min(duree, Math.max(0, 1 - joursRestants(c.date_debut))) : 0;
  return (
    <>
      <Link className="retour" to={session.admin ? '/chantiers' : '/accueil'}><ChevronLeft size={18} />{session.admin ? 'Chantiers' : 'Ma journée'}</Link>
      <div className="titre"><div><h1>{c.nom_chantier}</h1><p className="infos"><Statut valeur={c.statut} />{c.adresse && <span><MapPin size={16} />{c.adresse}</span>}</p></div>
        {session.admin && <div className="actions"><button onClick={() => setFenetre('message')}><MessageSquare size={18} />Écrire à l’équipe</button><button className="principal" onClick={() => setFenetre('modifier')}><Pencil size={17} />Modifier</button><Menu nom={c.nom_chantier} actions={[['Supprimer le chantier', supprimer, true]]} /></div>}</div>
      <div className="chiffres trois">
        <div><span>Tâches faites</span><strong>{c.taches_faites}<small> sur {c.taches_count}</small></strong><Jauge valeur={c.taches_faites} total={c.taches_count} nom="Tâches faites" /></div>
        <div><span>Temps écoulé</span><strong>{duree ? Math.round((ecoule / duree) * 100) : 0}<small> %</small></strong><Jauge valeur={ecoule} total={duree} nom="Temps écoulé" /><em>{duree ? `jusqu’au ${joli(c.date_fin)}` : 'dates à définir'}</em></div>
        {session.admin && <div><span>Budget engagé</span><strong>{euros(c.depense)}</strong><Jauge valeur={c.depense ?? 0} total={c.budget} nom="Budget engagé" alerte /><em>{c.budget ? `sur ${euros(c.budget)}` : 'budget non défini'}</em></div>}
      </div>
      <div className="onglets" role="tablist">{onglets.map(([cle, titre]) => <button key={cle} role="tab" aria-selected={onglet === cle} onClick={() => setParams({ onglet: cle }, { replace: true })}>{titre}</button>)}</div>
      {onglet === 'resume' && <Resume chantier={c} />}
      {onglet === 'taches' && <Taches idChantier={id} equipe={c.equipe} onChange={recharger} />}
      {onglet === 'budget' && <Budget chantier={c} onChange={recharger} />}
      {onglet === 'fichiers' && <Fichiers idChantier={id} />}
      {fenetre === 'modifier' && <FormulaireChantier chantier={c} onFermer={() => setFenetre(null)} onEnregistre={() => { setFenetre(null); recharger(); }} />}
      {fenetre === 'message' && <Fenetre titre="Écrire à l’équipe" onFermer={() => setFenetre(null)}><form className="champs" onSubmit={async (e) => { e.preventDefault(); if (await agir(() => api.post('notification', { chantier: c.id_Chantier, message }), 'Message envoyé.')) { setMessage(''); setFenetre(null); } }}>
        <Champ label="Message" large><textarea required autoFocus maxLength={500} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} /></Champ><footer><button className="principal" disabled={occupe}>Envoyer</button></footer></form></Fenetre>}
    </>
  );
}
