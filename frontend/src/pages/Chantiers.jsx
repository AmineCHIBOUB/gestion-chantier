import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HardHat, LayoutGrid, List, Map as IconeCarte, Plus } from 'lucide-react';
import { api } from '../api';
import Carte from '../Carte';
import { joli, joursRestants, periode } from '../dates';
import { Champ, Chargement, Equipiers, euros, Fenetre, Jauge, libelle, Statut, Titre, useAction, useDonnees, Vide } from '../ui';

export const STATUTS = ['a_venir', 'en_cours', 'en_pause', 'termine'];

export function FormulaireChantier({ chantier = {}, onFermer, onEnregistre }) {
  const position = (() => { try { return JSON.parse(chantier.localisation) ?? {}; } catch { return {}; } })();
  const [c, setC] = useState({
    nom_chantier: chantier.nom_chantier ?? '', adresse: chantier.adresse ?? '', date_debut: chantier.date_debut?.slice(0, 10) ?? '', date_fin: chantier.date_fin?.slice(0, 10) ?? '',
    statut: chantier.statut ?? 'a_venir', budget: chantier.budget ?? '', gps: position.latitude != null ? `${position.latitude}, ${position.longitude}` : '',
  });
  const [agir, enCours] = useAction();
  const maj = (champ) => (e) => setC({ ...c, [champ]: e.target.value });
  const enregistrer = async (e) => {
    e.preventDefault();
    const { gps, ...corps } = c;
    // Accepte « 44.84, -0.57 » ou un lien Google Maps copié en entier
    const m = gps.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    corps.localisation = m ? JSON.stringify({ latitude: +m[1], longitude: +m[2] }) : null;
    ['date_debut', 'date_fin', 'adresse', 'budget'].forEach((k) => { corps[k] ||= null; });
    const r = await agir(() => (gps && !m ? Promise.reject(new Error('Coordonnées illisibles. Exemple : 44.84, -0.57')) : chantier.id_Chantier
      ? api.put(`chantier/update/${chantier.id_Chantier}`, corps) : api.post('chantier/create', corps)), 'Chantier enregistré.');
    if (r) onEnregistre();
  };
  return (
    <Fenetre titre={chantier.id_Chantier ? 'Modifier le chantier' : 'Nouveau chantier'} onFermer={onFermer}>
      <form className="champs" onSubmit={enregistrer}>
        <Champ label="Nom" large><input required maxLength={150} value={c.nom_chantier} onChange={maj('nom_chantier')} /></Champ>
        <Champ label="Adresse" large><input maxLength={255} value={c.adresse} onChange={maj('adresse')} /></Champ>
        <Champ label="Début"><input type="date" value={c.date_debut} onChange={maj('date_debut')} /></Champ>
        <Champ label="Fin prévue"><input type="date" min={c.date_debut} value={c.date_fin} onChange={maj('date_fin')} /></Champ>
        <Champ label="Étape"><select value={c.statut} onChange={maj('statut')}>{STATUTS.map((s) => <option key={s} value={s}>{libelle(s)}</option>)}</select></Champ>
        <Champ label="Budget en euros"><input type="number" min="0" step="0.01" value={c.budget} onChange={maj('budget')} /></Champ>
        <Champ label="Position sur la carte" aide="Coordonnées ou lien Google Maps" large><input value={c.gps} onChange={maj('gps')} placeholder="44.84, -0.57" /></Champ>
        <footer><button type="button" onClick={onFermer}>Annuler</button><button className="principal" disabled={enCours}>Enregistrer</button></footer>
      </form>
    </Fenetre>
  );
}

const VUES = [['grille', 'Grille', LayoutGrid], ['liste', 'Liste', List], ['carte', 'Carte', IconeCarte]];

const Fin = ({ chantier: c }) => {
  if (!c.date_fin) return <>Dates à définir</>;
  const j = joursRestants(c.date_fin);
  return <>{c.statut === 'termine' ? `Livré le ${joli(c.date_fin)}` : j < 0 ? <em className="pastille rouge">fin dépassée de {-j} j</em> : `Fin le ${joli(c.date_fin)}`}</>;
};

export default function Chantiers() {
  const navigate = useNavigate();
  const { donnees, pret, recharger } = useDonnees('chantiers');
  const [statut, setStatut] = useState('');
  const [vue, setVue] = useState(() => localStorage.getItem('vueChantiers') ?? 'grille');
  const [nouveau, setNouveau] = useState(false);
  const visibles = donnees.filter((c) => !statut || c.statut === statut);
  const changerVue = (v) => { localStorage.setItem('vueChantiers', v); setVue(v); };
  return (
    <>
      <Titre titre="Chantiers" texte={pret && `${donnees.filter((c) => c.statut === 'en_cours').length} en cours sur ${donnees.length}`}><button className="principal" onClick={() => setNouveau(true)}><Plus size={18} />Nouveau chantier</button></Titre>
      <div className="outils">
        <div className="segments" role="group" aria-label="Filtrer par étape">{['', ...STATUTS].map((s) => <button key={s} aria-pressed={statut === s} onClick={() => setStatut(s)}>{s ? libelle(s) : 'Tous'}</button>)}</div>
        <div className="segments" role="group" aria-label="Affichage">{VUES.map(([v, nom, Icone]) => <button key={v} aria-pressed={vue === v} aria-label={nom} title={nom} onClick={() => changerVue(v)}><Icone size={18} /></button>)}</div>
      </div>
      {!pret && <Chargement />}
      {pret && !visibles.length && <Vide icone={HardHat}>{statut ? 'Aucun chantier à cette étape.' : 'Aucun chantier. Ajoutez le premier.'}</Vide>}
      {vue === 'grille' && <div className="cartes">{visibles.map((c) => (
        <Link className="carte" key={c.id_Chantier} to={`/chantiers/${c.id_Chantier}`}>
          <header><Statut valeur={c.statut} /><Equipiers noms={c.presents} /></header>
          <h2>{c.nom_chantier}</h2><p>{c.adresse}</p>
          <dl><div><dt>Tâches</dt><dd>{c.taches_faites} sur {c.taches_count}</dd><Jauge valeur={c.taches_faites} total={c.taches_count} nom="Tâches faites" /></div>
            <div><dt>Budget</dt><dd>{c.budget ? `${Math.round(((c.depense ?? 0) / c.budget) * 100)} %` : 'Non défini'}</dd><Jauge valeur={c.depense ?? 0} total={c.budget} nom="Budget engagé" alerte /></div></dl>
          <footer><Fin chantier={c} /></footer>
        </Link>))}</div>}
      {vue === 'liste' && visibles.length > 0 && <div className="bloc plein"><div className="deroule"><table><thead><tr><th>Chantier</th><th>Étape</th><th>Période</th><th>Tâches</th><th className="nombre">Dépensé</th><th className="nombre">Budget</th><th>Aujourd’hui</th></tr></thead><tbody>
        {visibles.map((c) => <tr key={c.id_Chantier}><td><Link to={`/chantiers/${c.id_Chantier}`}><strong>{c.nom_chantier}</strong></Link><small>{c.adresse}</small></td><td><Statut valeur={c.statut} /></td><td>{c.date_debut && c.date_fin ? periode(c.date_debut, c.date_fin) : 'À définir'}</td><td>{c.taches_faites} sur {c.taches_count}</td><td className="nombre">{euros(c.depense)}</td><td className="nombre">{c.budget ? euros(c.budget) : 'Non défini'}</td><td><Equipiers noms={c.presents} /></td></tr>)}
      </tbody></table></div></div>}
      {vue === 'carte' && visibles.length > 0 && <Carte chantiers={visibles} onChoisir={(c) => navigate(`/chantiers/${c.id_Chantier}`)} />}
      {nouveau && <FormulaireChantier onFermer={() => setNouveau(false)} onEnregistre={() => { setNouveau(false); recharger(); }} />}
    </>
  );
}
