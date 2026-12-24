import { useState } from 'react';
import { api, formulaire, session } from '../api';
import { joli, joursRestants } from '../dates';
import { Plus, ShieldCheck } from 'lucide-react';
import { Champ, Chargement, Fenetre, Menu, Personne, Titre, useAction, useConfirmer, useDonnees, Vide } from '../ui';

function Validite({ date }) {
  if (!date) return <small>Sans date de fin</small>;
  const j = joursRestants(date);
  return <>{joli(date)} <em className={`pastille ${j < 0 ? 'rouge' : j <= 60 ? 'ambre' : 'verte'}`}>{j < 0 ? 'expirée' : j <= 60 ? `dans ${j} j` : 'valide'}</em></>;
}

function Formulaire({ habilitation: h, users, onFermer, onEnregistre }) {
  const [v, setV] = useState({ userIdUser: h.userIdUser ?? '', nom: h.nom ?? '', expire_le: h.expire_le?.slice(0, 10) ?? '' });
  const [fichier, setFichier] = useState(null);
  const [agir, occupe] = useAction();
  const id = h.id_habilite;
  const enregistrer = async (e) => {
    e.preventDefault();
    // PHP ne lit pas les fichiers d'un vrai PUT : Laravel accepte un POST avec _method
    const action = !id ? () => api.post('habilite', formulaire({ ...v, label: fichier }))
      : fichier ? () => api.post(`habilite/${id}`, formulaire({ _method: 'PUT', nom: v.nom, expire_le: v.expire_le, label: fichier }))
        : () => api.put(`habilite/${id}`, { nom: v.nom, expire_le: v.expire_le || null });
    if (await agir(action, 'Habilitation enregistrée.')) onEnregistre();
  };
  return (
    <Fenetre titre={id ? 'Renouveler ou corriger' : 'Ajouter une habilitation'} onFermer={onFermer}>
      <form className="champs" onSubmit={enregistrer}>
        {!id && users && <Champ label="Personne" large><select required value={v.userIdUser} onChange={(e) => setV({ ...v, userIdUser: e.target.value })}><option value="">Choisir</option>{users.map((u) => <option key={u.id_user} value={u.id_user}>{u.prenom} {u.name}</option>)}</select></Champ>}
        <Champ label="Nom"><input required maxLength={150} value={v.nom} placeholder="CACES R482" onChange={(e) => setV({ ...v, nom: e.target.value })} /></Champ>
        <Champ label="Valable jusqu’au"><input type="date" value={v.expire_le} onChange={(e) => setV({ ...v, expire_le: e.target.value })} /></Champ>
        <Champ label={id ? 'Nouveau document (facultatif)' : 'Document'} aide="PDF ou photo, 10 Mo maximum" large><input type="file" required={!id} accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFichier(e.target.files[0])} /></Champ>
        <footer><button type="button" onClick={onFermer}>Annuler</button><button className="principal" disabled={occupe}>Enregistrer</button></footer>
      </form>
    </Fenetre>
  );
}

function Tableau({ donnees, pret, recharger, users }) {
  const [edition, setEdition] = useState(null);
  const [agir] = useAction();
  const confirmer = useConfirmer();
  const supprimer = async (h) => { if (await confirmer(`Supprimer « ${h.nom} » ?`, 'Supprimer') && await agir(() => api.supprimer(`habilite/${h.id_habilite}`), 'Habilitation supprimée.')) recharger(); };
  const proches = donnees.filter((h) => h.expire_le && joursRestants(h.expire_le) <= 60).length;
  return (
    <>
      <Titre titre={users ? 'Habilitations' : 'Mes habilitations'} texte={pret && (proches ? `${proches} à renouveler` : 'Tout est à jour')}><button className="principal" onClick={() => setEdition({})}><Plus size={18} />Ajouter une habilitation</button></Titre>
      {!pret && <Chargement />}{donnees.length > 0 && <section className="bloc plein"><div className="deroule"><table><thead><tr>{users && <th>Personne</th>}<th>Habilitation</th><th>Validité</th><th></th></tr></thead><tbody>
        {donnees.map((h) => <tr key={h.id_habilite}>{users && <td><Personne nom={`${h.user?.prenom} ${h.user?.name}`} /></td>}<td>{h.nom ?? 'Document'}</td><td><Validite date={h.expire_le} /></td>
          <td className="actions"><button onClick={() => agir(() => api.telecharger(`habilite/HabiliteUploads/${h.id_habilite}`, h.nom ?? 'habilitation'))}>Télécharger</button><button onClick={() => setEdition(h)}>Renouveler</button>
            <Menu nom={h.nom ?? 'document'} actions={[['Supprimer', () => supprimer(h), true]]} /></td></tr>)}
      </tbody></table></div></section>}{pret && !donnees.length && <Vide icone={ShieldCheck}>Aucune habilitation enregistrée.</Vide>}
      {edition && <Formulaire habilitation={edition} users={users} onFermer={() => setEdition(null)} onEnregistre={() => { setEdition(null); recharger(); }} />}
    </>
  );
}

function Toutes() {
  const liste = useDonnees('habilitations');
  const { donnees: { users } } = useDonnees('user', { users: [] });
  return <Tableau {...liste} users={users} />;
}

const Miennes = () => <Tableau {...useDonnees(`habilite/${session.utilisateur.id_user}`)} />;

export default function Habilitations() { return session.admin ? <Toutes /> : <Miennes />; }
