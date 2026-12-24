import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { enCours, joursRestants, jour, periode } from '../dates';
import { CalendarDays, CalendarPlus } from 'lucide-react';
import { Champ, Chargement, Fenetre, Menu, Personne, Titre, useAction, useConfirmer, useDonnees, Vide } from '../ui';

function Formulaire({ affectation, onFermer, onEnregistre }) {
  const { donnees: chantiers } = useDonnees('chantiers');
  const { donnees: { users } } = useDonnees('user', { users: [] });
  const [a, setA] = useState({ user: affectation.userIdUser ?? '', chantier: affectation.chantierIdChantier ?? '', date_debut: affectation.date_debut?.slice(0, 10) ?? jour(), date_fin: affectation.date_fin?.slice(0, 10) ?? '' });
  const [agir, occupe] = useAction();
  const maj = (champ) => (e) => setA({ ...a, [champ]: e.target.value });
  const id = affectation.id_affectation;
  return (
    <Fenetre titre={id ? 'Modifier l’affectation' : 'Affecter quelqu’un'} onFermer={onFermer}>
      <form className="champs" onSubmit={async (e) => { e.preventDefault(); if (await agir(() => (id ? api.put(`affectations/${id}`, a) : api.post('affectations', a)), 'Affectation enregistrée.')) onEnregistre(); }}>
        <Champ label="Personne"><select required value={a.user} onChange={maj('user')}><option value="">Choisir</option>{users.filter((u) => !u.restraction && u.type_user?.label !== 'Administrateur').map((u) => <option key={u.id_user} value={u.id_user}>{u.prenom} {u.name}</option>)}</select></Champ>
        <Champ label="Chantier"><select required value={a.chantier} onChange={maj('chantier')}><option value="">Choisir</option>{chantiers.filter((c) => c.statut !== 'termine' || c.id_Chantier === a.chantier).map((c) => <option key={c.id_Chantier} value={c.id_Chantier}>{c.nom_chantier}</option>)}</select></Champ>
        <Champ label="Du"><input type="date" required value={a.date_debut} onChange={maj('date_debut')} /></Champ>
        <Champ label="Au"><input type="date" required min={a.date_debut} value={a.date_fin} onChange={maj('date_fin')} /></Champ>
        <footer><button type="button" onClick={onFermer}>Annuler</button><button className="principal" disabled={occupe}>Enregistrer</button></footer>
      </form>
    </Fenetre>
  );
}

export default function Affectations() {
  const [params] = useSearchParams();
  const { donnees: { data }, pret, recharger } = useDonnees('affectations', { data: [] });
  const [edition, setEdition] = useState(params.has('nouvelle') ? {} : null);
  const [filtre, setFiltre] = useState('actuelles');
  const [agir] = useAction();
  const confirmer = useConfirmer();
  const passee = (a) => joursRestants(a.date_fin) < 0;
  const lignes = data.filter((a) => (filtre === 'passees') === passee(a));
  const retirer = async (a) => { if (await confirmer(`Retirer ${a.user?.prenom} de « ${a.chantier?.nom_chantier} » ?`, 'Retirer') && await agir(() => api.supprimer(`affectations/${a.id_affectation}`), 'Affectation supprimée.')) recharger(); };
  return (
    <>
      <Titre titre="Affectations" texte="Qui travaille où, et jusqu’à quand."><button className="principal" onClick={() => setEdition({})}><CalendarPlus size={18} />Affecter quelqu’un</button></Titre>
      <div className="outils"><div className="segments" role="group" aria-label="Période">{[['actuelles', 'En cours et à venir'], ['passees', 'Terminées']].map(([v, t]) => <button key={v} aria-pressed={filtre === v} onClick={() => setFiltre(v)}>{t}</button>)}</div></div>
      {!pret ? <Chargement /> : <section className="bloc plein">{lignes.length ? <div className="deroule"><table><thead><tr><th>Personne</th><th>Chantier</th><th>Période</th><th>État</th><th /></tr></thead><tbody>
        {lignes.map((a) => <tr key={a.id_affectation}><td><Personne nom={`${a.user?.prenom} ${a.user?.name}`} /></td><td><Link to={`/chantiers/${a.chantierIdChantier}`}>{a.chantier?.nom_chantier}</Link></td><td>{periode(a.date_debut, a.date_fin)}</td>
          <td>{enCours(a) ? <em className="pastille verte">sur place</em> : passee(a) ? <em className="pastille">terminée</em> : <em className="pastille bleue">dans {joursRestants(a.date_debut)} j</em>}</td>
          <td className="actions"><button onClick={() => setEdition(a)}>Modifier</button><Menu nom={`affectation de ${a.user?.prenom}`} actions={[['Retirer du chantier', () => retirer(a), true]]} /></td></tr>)}
      </tbody></table></div> : <Vide icone={CalendarDays}>Aucune affectation ici.</Vide>}</section>}
      {edition && <Formulaire affectation={edition} onFermer={() => setEdition(null)} onEnregistre={() => { setEdition(null); recharger(); }} />}
    </>
  );
}
