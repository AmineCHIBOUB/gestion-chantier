import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HardHat, KeyRound, Search, SunMoon, UserPlus, UserRound } from 'lucide-react';
import { session } from './api';
import { useDonnees } from './ui';

const simple = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Palette de commandes : pages, chantiers, personnes et actions au clavier. */
export default function Recherche({ menu, onFermer, onTheme }) {
  const navigate = useNavigate();
  const boite = useRef();
  const [texte, setTexte] = useState('');
  const [choix, setChoix] = useState(0);
  const { donnees: chantiers } = useDonnees(session.admin ? 'chantiers' : `users/${session.utilisateur.id_user}/chantiers`);
  const { donnees: { users } } = useDonnees(session.admin ? 'user' : 'notification', { users: [] });
  useEffect(() => { boite.current.showModal?.(); }, []);

  const entrees = [
    ...menu.map(([route, titre, icone]) => ({ titre, type: 'Page', icone, action: () => navigate(route) })),
    ...(chantiers.chantiers ?? chantiers).map((c) => ({ titre: c.nom_chantier, detail: c.adresse, type: 'Chantier', icone: HardHat, action: () => navigate(`/chantiers/${c.id_Chantier}`) })),
    ...(users ?? []).map((u) => ({ titre: `${u.prenom} ${u.name}`, detail: u.email, type: 'Personne', icone: UserRound, action: () => navigate(`/equipe?q=${encodeURIComponent(u.name)}`) })),
    ...(session.admin ? [{ titre: 'Affecter quelqu’un', type: 'Action', icone: UserPlus, action: () => navigate('/affectations?nouvelle') }] : []),
    { titre: 'Changer le thème', type: 'Action', icone: SunMoon, action: onTheme },
    { titre: 'Mon compte', type: 'Page', icone: KeyRound, action: () => navigate('/mot-de-passe') },
  ].filter((e) => simple(`${e.titre} ${e.detail ?? ''}`).includes(simple(texte.trim()))).slice(0, 9);

  const lancer = (e) => { boite.current.close(); e?.action(); };
  const clavier = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); if (entrees[choix]) lancer(entrees[choix]); }
    const pas = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (pas && entrees.length) { e.preventDefault(); setChoix((choix + pas + entrees.length) % entrees.length); }
  };
  return (
    <dialog ref={boite} className="palette" aria-label="Rechercher" onClose={onFermer} onClick={(e) => e.target === boite.current && boite.current.close()}>
      <label><Search size={20} /><input autoFocus role="combobox" aria-expanded="true" aria-controls="resultats" aria-activedescendant={`r${choix}`} aria-label="Rechercher" placeholder="Un chantier, une personne, une page" value={texte} onChange={(e) => { setTexte(e.target.value); setChoix(0); }} onKeyDown={clavier} /><kbd>Échap</kbd></label>
      <ul id="resultats" role="listbox">{entrees.map((e, i) => <li key={`${e.type}${e.titre}`} id={`r${i}`} role="option" aria-selected={i === choix} onMouseMove={() => setChoix(i)} onClick={() => lancer(e)}><e.icone size={18} /><span>{e.titre}{e.detail && <small>{e.detail}</small>}</span><em>{e.type}</em></li>)}</ul>
      {!entrees.length && <p className="vide">Rien ne correspond à « {texte} ».</p>}
    </dialog>
  );
}
