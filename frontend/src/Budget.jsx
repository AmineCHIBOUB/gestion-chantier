import { useState } from 'react';
import { Plus, ReceiptEuro } from 'lucide-react';
import { api } from './api';
import { joli, jour } from './dates';
import { Champ, euros, Fenetre, Jauge, libelle, Menu, useAction, useConfirmer, useDonnees, Vide } from './ui';

const CATEGORIES = ['materiaux', 'main_doeuvre', 'sous_traitance', 'location', 'autre'];

function Formulaire({ idChantier, onFermer, onEnregistre }) {
  const [v, setV] = useState({ libelle: '', categorie: 'materiaux', montant: '', date: jour() });
  const [agir, occupe] = useAction();
  const maj = (champ) => (e) => setV({ ...v, [champ]: e.target.value });
  return (
    <Fenetre titre="Nouvelle dépense" onFermer={onFermer}>
      <form className="champs" onSubmit={async (e) => { e.preventDefault(); if (await agir(() => api.post(`chantier/${idChantier}/depenses`, v), 'Dépense enregistrée.')) onEnregistre(); }}>
        <Champ label="Libellé" large><input required autoFocus maxLength={200} value={v.libelle} onChange={maj('libelle')} /></Champ>
        <Champ label="Montant en euros"><input type="number" required min="0.01" step="0.01" value={v.montant} onChange={maj('montant')} /></Champ>
        <Champ label="Date"><input type="date" required max={jour()} value={v.date} onChange={maj('date')} /></Champ>
        <Champ label="Catégorie" large><select value={v.categorie} onChange={maj('categorie')}>{CATEGORIES.map((c) => <option key={c} value={c}>{libelle(c)}</option>)}</select></Champ>
        <footer><button type="button" onClick={onFermer}>Annuler</button><button className="principal" disabled={occupe}>Enregistrer</button></footer>
      </form>
    </Fenetre>
  );
}

export default function Budget({ chantier: c, onChange }) {
  const { donnees, pret, recharger } = useDonnees(`chantier/${c.id_Chantier}/depenses`);
  const [nouvelle, setNouvelle] = useState(false);
  const [agir] = useAction();
  const confirmer = useConfirmer();
  const total = donnees.reduce((t, d) => t + d.montant, 0);
  const reste = (c.budget ?? 0) - total;
  const parts = CATEGORIES.map((k) => [k, donnees.filter((d) => d.categorie === k).reduce((t, d) => t + d.montant, 0)]).filter(([, m]) => m > 0).sort((a, b) => b[1] - a[1]);
  const changer = () => { recharger(); onChange(); };
  return (
    <div className="budget">
      <section className="bloc">
        <header><h2>Budget</h2></header>
        <p className="montant">{euros(total)}<small>{c.budget ? ` engagés sur ${euros(c.budget)}` : ' engagés, budget non défini'}</small></p>
        {c.budget > 0 && <><Jauge valeur={total} total={c.budget} nom="Budget engagé" alerte /><p className={reste < 0 ? 'rouge' : ''}>{reste < 0 ? `Dépassement de ${euros(-reste)}` : `Il reste ${euros(reste)}`}</p></>}
        <ul className="parts">{parts.map(([k, m]) => <li key={k}><span>{libelle(k)}</span><b>{euros(m)}</b><Jauge valeur={m} total={parts[0][1]} nom={libelle(k)} /></li>)}</ul>
      </section>
      <section className="bloc plein"><header><h2>Dépenses</h2><button onClick={() => setNouvelle(true)}><Plus size={18} />Ajouter une dépense</button></header>
        {donnees.length ? <div className="deroule"><table><thead><tr><th>Libellé</th><th>Catégorie</th><th>Date</th><th className="nombre">Montant</th><th /></tr></thead><tbody>
          {donnees.map((d) => <tr key={d.id_depense}><td><strong>{d.libelle}</strong></td><td>{libelle(d.categorie)}</td><td>{joli(d.date)}</td><td className="nombre">{euros(d.montant)}</td><td className="actions"><Menu nom={d.libelle} actions={[['Supprimer', async () => { if (await confirmer(`Supprimer la dépense « ${d.libelle} » ?`, 'Supprimer') && await agir(() => api.supprimer(`depenses/${d.id_depense}`), 'Dépense supprimée.')) changer(); }, true]]} /></td></tr>)}
        </tbody></table></div> : pret && <Vide icone={ReceiptEuro}>Aucune dépense enregistrée.</Vide>}
      </section>
      {nouvelle && <Formulaire idChantier={c.id_Chantier} onFermer={() => setNouvelle(false)} onEnregistre={() => { setNouvelle(false); changer(); }} />}
    </div>
  );
}
