import { Link } from 'react-router-dom';
import { Avatar } from './ui';
import { ajouter, enCours, jour, lundi, periode, versDate } from './dates';

const SEMAINES = 16;

/** Diagramme de Gantt : les chantiers, et l'équipe affectée à chacun. */
export default function Planning({ chantiers, affectations = [], depart = ajouter(lundi(), -21) }) {
  const fin = ajouter(depart, SEMAINES * 7);
  const position = (date) => Math.min(100, Math.max(0, ((date - depart) / (fin - depart)) * 100));
  const barre = (debut, dernier) => {
    const g = position(versDate(debut));
    return { left: `${g}%`, width: `${position(ajouter(versDate(dernier), 1)) - g}%` };
  };
  const visible = (o) => o.date_debut && o.date_fin && versDate(o.date_fin) >= depart && versDate(o.date_debut) < fin;
  const semaines = Array.from({ length: SEMAINES }, (_, i) => ajouter(depart, i * 7));

  return (
    <div className="planning" tabIndex={0} role="region" aria-label="Planning des chantiers">
      <div className="grille">
        <div className="ligne tete"><div className="nom">Chantier</div><div className="piste">
          {semaines.map((s, i) => <span key={i} style={{ left: `${(i / SEMAINES) * 100}%` }}>{s.toLocaleDateString('fr-FR', i === 0 || s.getDate() <= 7 ? { day: 'numeric', month: 'short' } : { day: 'numeric' })}</span>)}
        </div></div>
        {chantiers.map((c) => {
          const equipe = affectations.filter((a) => a.chantierIdChantier === c.id_Chantier && visible(a));
          return (
            <div className="groupe" key={c.id_Chantier}>
              <div className="ligne"><div className="nom"><Link to={`/chantiers/${c.id_Chantier}`}>{c.nom_chantier}</Link></div><div className="piste">
                {visible(c) && <div className={`barre-gantt ${c.statut}`} style={barre(c.date_debut, c.date_fin)} title={periode(c.date_debut, c.date_fin)}><span className="masque">Chantier du {periode(c.date_debut, c.date_fin)}</span></div>}
              </div></div>
              {equipe.map((a) => (
                <div className="ligne personne" key={a.id_affectation}><div className="nom"><Avatar nom={`${a.user?.prenom} ${a.user?.name}`} petit />{a.user?.prenom} {a.user?.name}</div><div className="piste">
                  <div className={`barre-gantt equipe ${enCours(a) ? 'present' : ''}`} style={barre(a.date_debut, a.date_fin)} title={periode(a.date_debut, a.date_fin)}><span className="masque">Affectation du {periode(a.date_debut, a.date_fin)}</span></div>
                </div></div>
              ))}
            </div>
          );
        })}
        <div className="aujourdhui" style={{ '--x': position(versDate(jour())) / 100 }}><span>Aujourd’hui</span></div>
      </div>
    </div>
  );
}
