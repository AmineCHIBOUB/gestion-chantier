import { useState } from 'react';
import { api, session } from '../api';
import { Champ, Titre, useAction } from '../ui';

export default function MotDePasse() {
  const vide = { actuel: '', nouveau: '', nouveau_confirmation: '' };
  const [v, setV] = useState(vide);
  const [agir, occupe] = useAction();
  const maj = (champ) => (e) => setV({ ...v, [champ]: e.target.value });
  return (
    <>
      <Titre titre="Mon compte" texte={`${session.utilisateur.prenom} ${session.utilisateur.name}, ${session.utilisateur.email}`} />
      <form className="bloc champs etroit" onSubmit={async (e) => { e.preventDefault(); if (await agir(() => api.put('user/mot-de-passe', v), 'Mot de passe changé.')) setV(vide); }}>
        <Champ label="Mot de passe actuel" large><input type="password" required autoComplete="current-password" value={v.actuel} onChange={maj('actuel')} /></Champ>
        <Champ label="Nouveau mot de passe" aide="8 caractères minimum" large><input type="password" required minLength={8} autoComplete="new-password" value={v.nouveau} onChange={maj('nouveau')} /></Champ>
        <Champ label="Le même, une seconde fois" large><input type="password" required autoComplete="new-password" value={v.nouveau_confirmation} onChange={maj('nouveau_confirmation')} /></Champ>
        <footer><button className="principal" disabled={occupe}>Changer le mot de passe</button></footer>
      </form>
    </>
  );
}
