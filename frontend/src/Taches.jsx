import { useState } from 'react';
import { Flag, ListChecks, Plus } from 'lucide-react';
import { api, session } from './api';
import { joli, joursRestants } from './dates';
import { Avatar, Champ, Fenetre, libelle, Menu, useAction, useConfirmer, useDonnees, Vide } from './ui';

const COLONNES = ['a_faire', 'en_cours', 'fait'];

export function Echeance({ date }) {
  if (!date) return null;
  const j = joursRestants(date);
  return <em className={`pastille ${j < 0 ? 'rouge' : j <= 3 ? 'ambre' : ''}`}>{j < 0 ? `${-j} j de retard` : j === 0 ? 'aujourd’hui' : joli(date, { day: 'numeric', month: 'short' })}</em>;
}

function Formulaire({ tache: t, idChantier, equipe, onFermer, onEnregistre }) {
  const [v, setV] = useState({ titre: t.titre ?? '', userIdUser: t.userIdUser ?? '', echeance: t.echeance?.slice(0, 10) ?? '', statut: t.statut ?? 'a_faire', prioritaire: t.prioritaire ?? false });
  const [agir, occupe] = useAction();
  const maj = (champ) => (e) => setV({ ...v, [champ]: e.target.value });
  const personnes = [...new Map(equipe.map((a) => [a.id_user, a.nom]))];
  const envoyer = async (e) => {
    e.preventDefault();
    const corps = { ...v, userIdUser: v.userIdUser || null, echeance: v.echeance || null };
    if (await agir(() => (t.id_tache ? api.put(`taches/${t.id_tache}`, corps) : api.post(`chantier/${idChantier}/taches`, corps)), 'Tâche enregistrée.')) onEnregistre();
  };
  return (
    <Fenetre titre={t.id_tache ? 'Modifier la tâche' : 'Nouvelle tâche'} onFermer={onFermer}>
      <form className="champs" onSubmit={envoyer}>
        <Champ label="Tâche" large><input required autoFocus maxLength={200} value={v.titre} onChange={maj('titre')} /></Champ>
        <Champ label="Confiée à"><select value={v.userIdUser} onChange={maj('userIdUser')}><option value="">Personne pour l’instant</option>{personnes.map(([id, nom]) => <option key={id} value={id}>{nom}</option>)}</select></Champ>
        <Champ label="Échéance"><input type="date" value={v.echeance} onChange={maj('echeance')} /></Champ>
        <Champ label="Étape"><select value={v.statut} onChange={maj('statut')}>{COLONNES.map((s) => <option key={s} value={s}>{libelle(s)}</option>)}</select></Champ>
        <label className="case"><input type="checkbox" checked={v.prioritaire} onChange={(e) => setV({ ...v, prioritaire: e.target.checked })} />Prioritaire</label>
        <footer><button type="button" onClick={onFermer}>Annuler</button><button className="principal" disabled={occupe}>Enregistrer</button></footer>
      </form>
    </Fenetre>
  );
}

/** Tableau des tâches d'un chantier. On déplace une carte à la souris, ou avec son menu. */
export default function Taches({ idChantier, equipe, onChange }) {
  const { donnees: taches, setDonnees, pret, recharger } = useDonnees(`chantier/${idChantier}/taches`);
  const [edition, setEdition] = useState(null);
  const [survol, setSurvol] = useState(null);
  const [agir] = useAction();
  const confirmer = useConfirmer();
  const peut = (t) => session.admin || t.userIdUser === session.utilisateur.id_user;

  const deplacer = async (t, statut) => {
    if (!t || t.statut === statut) return;
    setDonnees(taches.map((x) => (x === t ? { ...t, statut } : x))); // la carte bouge tout de suite
    if (await agir(() => api.put(`taches/${t.id_tache}/statut`, { statut }))) onChange(); else recharger();
  };
  const supprimer = async (t) => { if (await confirmer(`Supprimer la tâche « ${t.titre} » ?`, 'Supprimer') && await agir(() => api.supprimer(`taches/${t.id_tache}`), 'Tâche supprimée.')) { recharger(); onChange(); } };

  if (pret && !taches.length && !edition) return <Vide icone={ListChecks}>Aucune tâche sur ce chantier. {session.admin && <button onClick={() => setEdition({})}>Ajouter la première</button>}</Vide>;
  return (
    <>
      <div className="kanban">{COLONNES.map((statut) => {
        const cartes = taches.filter((t) => t.statut === statut);
        return (
          <section key={statut} aria-label={libelle(statut)} className={survol === statut ? 'survol' : ''} onDragOver={(e) => { e.preventDefault(); setSurvol(statut); }} onDragLeave={() => setSurvol(null)}
            onDrop={(e) => { e.preventDefault(); setSurvol(null); deplacer(taches.find((t) => String(t.id_tache) === e.dataTransfer.getData('text/plain')), statut); }}>
            <header><h3>{libelle(statut)}</h3><small>{cartes.length}</small>{session.admin && <button className="icone" aria-label={`Ajouter une tâche : ${libelle(statut)}`} onClick={() => setEdition({ statut })}><Plus size={18} /></button>}</header>
            {cartes.map((t) => (
              <article key={t.id_tache} draggable={peut(t)} onDragStart={(e) => { e.dataTransfer.setData('text/plain', t.id_tache); e.dataTransfer.effectAllowed = 'move'; }}>
                <div><strong>{t.titre}</strong>{peut(t) && <Menu nom={t.titre} actions={[...COLONNES.filter((s) => s !== statut).map((s) => [`Passer en « ${libelle(s)} »`, () => deplacer(t, s)]), session.admin && ['Modifier', () => setEdition(t)], session.admin && ['Supprimer', () => supprimer(t), true]]} />}</div>
                <footer>{t.prioritaire && <Flag size={15} className="prioritaire" aria-label="Prioritaire" />}{statut !== 'fait' && <Echeance date={t.echeance} />}{t.personne ? <Avatar nom={t.personne} petit /> : <small>Non confiée</small>}</footer>
              </article>
            ))}
          </section>
        );
      })}</div>
      {edition && <Formulaire tache={edition} idChantier={idChantier} equipe={equipe} onFermer={() => setEdition(null)} onEnregistre={() => { setEdition(null); recharger(); onChange(); }} />}
    </>
  );
}
