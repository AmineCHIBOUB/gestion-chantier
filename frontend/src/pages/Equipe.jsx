import { useEffect, useState } from 'react';
import { api, session } from '../api';
import { Search, UserPlus, Users } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Champ, Chargement, Fenetre, Menu, Personne, Statut, Titre, useAction, useConfirmer, useDonnees, Vide } from '../ui';

function Formulaire({ personne: p, onFermer, onEnregistre }) {
  const { donnees: types } = useDonnees('type-user');
  const [v, setV] = useState({ prenom: p.prenom ?? '', name: p.name ?? '', cin: p.cin ?? '', email: p.email ?? '', typeUser: p.typeUserIdType ?? '', password: '' });
  const [agir, occupe] = useAction();
  const maj = (champ) => (e) => setV({ ...v, [champ]: e.target.value });
  const enregistrer = async (e) => {
    e.preventDefault();
    const { password, ...corps } = v;
    if (password) corps.password = password;
    if (await agir(() => (p.id_user ? api.put(`user/${p.id_user}`, corps) : api.post('user/create', corps)), 'Fiche enregistrée.')) onEnregistre();
  };
  return (
    <Fenetre titre={p.id_user ? `Modifier ${p.prenom} ${p.name}` : 'Nouvelle personne'} onFermer={onFermer}>
      <form className="champs" onSubmit={enregistrer}>
        <Champ label="Prénom"><input required value={v.prenom} onChange={maj('prenom')} /></Champ>
        <Champ label="Nom"><input required value={v.name} onChange={maj('name')} /></Champ>
        <Champ label="E-mail"><input type="email" required value={v.email} onChange={maj('email')} /></Champ>
        <Champ label="Numéro d’identité ou matricule"><input required value={v.cin} onChange={maj('cin')} /></Champ>
        <Champ label="Rôle"><select required value={v.typeUser} onChange={maj('typeUser')}><option value="">Choisir</option>{types.map((t) => <option key={t.id_type} value={t.id_type}>{t.label}</option>)}</select></Champ>
        <Champ label={p.id_user ? 'Nouveau mot de passe (facultatif)' : 'Mot de passe'} aide="8 caractères minimum"><input type="password" autoComplete="new-password" minLength={8} required={!p.id_user} value={v.password} onChange={maj('password')} /></Champ>
        <footer><button type="button" onClick={onFermer}>Annuler</button><button className="principal" disabled={occupe}>Enregistrer</button></footer>
      </form>
    </Fenetre>
  );
}

export default function Equipe() {
  const [params] = useSearchParams();
  const { donnees: { users }, pret, recharger } = useDonnees('user', { users: [] });
  const [edition, setEdition] = useState(null);
  const recherche = params.get('q') ?? '';
  const [texte, setTexte] = useState(recherche);
  const [agir] = useAction();
  const confirmer = useConfirmer();
  useEffect(() => setTexte(recherche), [recherche]);
  const visibles = users.filter((u) => `${u.prenom} ${u.name} ${u.email}`.toLowerCase().includes(texte.trim().toLowerCase()));
  const basculer = async (u) => { if (await agir(() => api.put(`user/${u.id_user}`, { restraction: !u.restraction }), u.restraction ? 'Accès rétabli.' : 'Accès retiré.')) recharger(); };
  const supprimer = async (u) => { if (await confirmer(`Supprimer ${u.prenom} ${u.name}, ses affectations, ses congés et ses habilitations ?`, 'Supprimer') && await agir(() => api.supprimer(`user/${u.id_user}`), 'Personne supprimée.')) recharger(); };
  return (
    <>
      <Titre titre="Équipe" texte={pret && `${users.length} comptes, dont ${users.filter((u) => u.restraction).length} désactivé(s)`}><button className="principal" onClick={() => setEdition({})}><UserPlus size={18} />Nouvelle personne</button></Titre>
      <div className="outils"><label className="filtre"><Search size={18} /><input type="search" aria-label="Rechercher une personne" placeholder="Nom ou e-mail" value={texte} onChange={(e) => setTexte(e.target.value)} /></label></div>
      {!pret ? <Chargement lignes={8} /> : <section className="bloc plein">{visibles.length ? <div className="deroule"><table><thead><tr><th>Personne</th><th>Rôle</th><th>Accès</th><th /></tr></thead><tbody>
        {visibles.map((u) => <tr key={u.id_user}><td><Personne nom={`${u.prenom} ${u.name}`} detail={u.email} /></td><td>{u.type_user?.label ?? 'Aucun'}</td><td><Statut valeur={u.restraction ? 'desactive' : 'actif'} /></td>
          <td className="actions"><button onClick={() => setEdition(u)}>Modifier</button>{u.id_user !== session.utilisateur.id_user && <Menu nom={`${u.prenom} ${u.name}`} actions={[[u.restraction ? 'Réactiver l’accès' : 'Désactiver l’accès', () => basculer(u)], ['Supprimer', () => supprimer(u), true]]} />}</td></tr>)}
      </tbody></table></div> : <Vide icone={Users}>Personne ne correspond à « {texte} ».</Vide>}</section>}
      {edition && <Formulaire personne={edition} onFermer={() => setEdition(null)} onEnregistre={() => { setEdition(null); recharger(); }} />}
    </>
  );
}
