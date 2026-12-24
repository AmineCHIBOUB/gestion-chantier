import { useState } from 'react';
import { api, session } from '../api';
import { jour, joursRestants, periode } from '../dates';
import { TreePalm } from 'lucide-react';
import { Champ, Chargement, Personne, Statut, Titre, useAction, useConfirmer, useDonnees, Vide } from '../ui';

export default function Conges() {
  const admin = session.admin;
  const { donnees, pret, recharger } = useDonnees(admin ? 'demandeconge' : `demandeconge/${session.utilisateur.id_user}`);
  const [d, setD] = useState({ date_debut: '', date_fin: '', motif: '' });
  const [agir, occupe] = useAction();
  const confirmer = useConfirmer();
  const attente = donnees.filter((c) => c.statut === 'en_attente').length;
  const lignes = [...donnees].sort((a, b) => (b.statut === 'en_attente') - (a.statut === 'en_attente'));
  const repondre = async (url, id, succes) => await agir(() => api.put(`demandeconge/${url}`, { id_demande: id, annulation: true }), succes) && recharger();
  return (
    <>
      <Titre titre={admin ? 'Congés' : 'Mes congés'} texte={pret && (attente ? `${attente} ${attente > 1 ? 'demandes attendent' : 'demande attend'} une réponse` : 'Toutes les demandes ont une réponse')} />
      {!admin && <form className="bloc champs trois" onSubmit={async (e) => { e.preventDefault(); if (await agir(() => api.post('demandeconge/create', { ...d, motif: d.motif || null }), 'Demande envoyée.')) { setD({ date_debut: '', date_fin: '', motif: '' }); recharger(); } }}>
        <Champ label="Premier jour"><input type="date" required min={jour()} value={d.date_debut} onChange={(e) => setD({ ...d, date_debut: e.target.value, date_fin: d.date_fin < e.target.value ? e.target.value : d.date_fin })} /></Champ>
        <Champ label="Dernier jour"><input type="date" required min={d.date_debut || jour()} value={d.date_fin} onChange={(e) => setD({ ...d, date_fin: e.target.value })} /></Champ>
        <Champ label="Motif (facultatif)"><input maxLength={500} value={d.motif} onChange={(e) => setD({ ...d, motif: e.target.value })} /></Champ>
        <footer><button className="principal" disabled={occupe}>Demander ce congé</button></footer>
      </form>}
      {!pret && <Chargement />}{lignes.length > 0 && <section className="bloc plein"><div className="deroule"><table><thead><tr>{admin && <th>Personne</th>}<th>Dates</th><th>Motif</th><th>Réponse</th><th></th></tr></thead><tbody>
        {lignes.map((c) => <tr key={c.id_demande}>{admin && <td><Personne nom={c.nom} /></td>}<td>{periode(c.date_debut, c.date_fin)}</td><td>{c.motif}</td><td><Statut valeur={c.statut} /></td>
          <td className="actions">{admin && c.statut === 'en_attente' && <><button disabled={occupe} onClick={() => repondre('refuser', c.id_demande, 'Demande refusée.')}>Refuser</button><button className="principal" disabled={occupe} onClick={() => repondre('validation', c.id_demande, 'Congé validé.')}>Valider</button></>}
            {!admin && (c.statut === 'en_attente' || (c.statut === 'valide' && joursRestants(c.date_debut) > 0)) && <button disabled={occupe} onClick={async () => await confirmer('Annuler cette demande de congé ?', 'Annuler la demande') && repondre('annulation', c.id_demande, 'Demande annulée.')}>Annuler</button>}</td></tr>)}
      </tbody></table></div></section>}{pret && !lignes.length && <Vide icone={TreePalm}>Aucune demande de congé.</Vide>}
    </>
  );
}
