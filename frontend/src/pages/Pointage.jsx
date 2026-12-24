import { useState } from 'react';
import { CheckCheck, ChevronLeft, ChevronRight, ClipboardCheck } from 'lucide-react';
import { api } from '../api';
import { ajouter, joli, jour, versDate } from '../dates';
import { Chargement, Personne, Titre, useAction, useDonnees, Vide } from '../ui';

export default function Pointage() {
  const [date, setDate] = useState(jour());
  const { donnees: lignes, setDonnees, pret } = useDonnees(`pointage/jour/${date}`);
  const { donnees: mois, recharger } = useDonnees(`pointage/mois?mois=${date.slice(0, 7)}`);
  const [agir, occupe] = useAction();
  const [modifie, setModifie] = useState(false);
  const changer = (nouvelles) => { setDonnees(nouvelles); setModifie(true); };
  const pointer = (id, present) => changer(lignes.map((l) => (l.id_user === id ? { ...l, present } : l)));
  const aller = (d) => { setDate(d); setModifie(false); };
  const pointes = lignes.filter((l) => l.present !== null);
  const enregistrer = async () => {
    const r = await agir(() => api.put(`pointage/jour/${date}`, { lignes: pointes.map(({ id_user, present }) => ({ id_user, present })) }), 'Pointage enregistré.');
    if (r) { setDonnees(r); setModifie(false); recharger(); }
  };
  return (
    <>
      <Titre titre="Pointage" texte={joli(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}>
        <span className="jour"><button className="icone" aria-label="Jour précédent" onClick={() => aller(jour(ajouter(versDate(date), -1)))}><ChevronLeft size={20} /></button>
          <input type="date" aria-label="Jour à pointer" value={date} max={jour()} onChange={(e) => e.target.value && aller(e.target.value)} />
          <button className="icone" aria-label="Jour suivant" disabled={date >= jour()} onClick={() => aller(jour(ajouter(versDate(date), 1)))}><ChevronRight size={20} /></button></span>
      </Titre>
      <div className="chiffres trois compteurs"><div><span>Présents</span><strong>{pointes.filter((l) => l.present).length}</strong></div><div><span>Absents</span><strong>{pointes.filter((l) => !l.present).length}</strong></div><div><span>À pointer</span><strong>{lignes.length - pointes.length}</strong></div></div>
      {!pret ? <Chargement lignes={8} /> : <section className="bloc plein"><header><h2>Feuille du jour</h2><button onClick={() => changer(lignes.map((l) => (l.present === null && !l.en_conge && l.chantier ? { ...l, present: true } : l)))}><CheckCheck size={18} />Tous présents</button></header>
        {lignes.length ? <div className="deroule"><table className="feuille-jour"><thead><tr><th>Personne</th><th>Chantier prévu</th><th>Présence</th></tr></thead><tbody>
          {lignes.map((l) => <tr key={l.id_user}><td><Personne nom={l.nom} /></td><td>{l.en_conge ? <em className="pastille bleue">en congé</em> : l.chantier ?? <small>Aucun</small>}</td>
            <td><span className="choix" role="group" aria-label={`Présence de ${l.nom}`}><button className="oui" aria-pressed={l.present === true} onClick={() => pointer(l.id_user, true)}>Présent</button><button className="non" aria-pressed={l.present === false} onClick={() => pointer(l.id_user, false)}>Absent</button></span></td></tr>)}
        </tbody></table></div> : <Vide icone={ClipboardCheck}>Aucun collaborateur à pointer.</Vide>}</section>}
      <div className={`fin${modifie ? ' collee' : ''}`}>{modifie && <span>Modifications non enregistrées</span>}<button className="principal" disabled={occupe || !pointes.length} onClick={enregistrer}>Enregistrer le pointage</button></div>
      <section className="bloc plein"><header><h2>Total de {joli(date, { month: 'long', year: 'numeric' })}</h2></header>
        {mois.length ? <div className="deroule"><table><thead><tr><th>Personne</th><th className="nombre">Jours présents</th><th className="nombre">Jours absents</th></tr></thead><tbody>{mois.map((m) => <tr key={m.nom}><td>{m.nom}</td><td className="nombre">{m.presents}</td><td className="nombre">{m.absents}</td></tr>)}</tbody></table></div> : <Vide>Aucun pointage ce mois-ci.</Vide>}</section>
    </>
  );
}
