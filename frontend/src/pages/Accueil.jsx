import { Link } from 'react-router-dom';
import { CalendarPlus, CircleCheck, HardHat, MapPin, Navigation } from 'lucide-react';
import { api, session } from '../api';
import Planning from '../Planning';
import { enCours, joli, joursRestants, periode } from '../dates';
import { Avatar, Chargement, euros, Jauge, Statut, Titre, useAction, useDonnees, Vide } from '../ui';
import { Echeance } from '../Taches';

export default function Accueil() {
  return session.admin ? <AccueilAdmin /> : <MaJournee />;
}

const aujourdhui = () => { const t = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); };
const position = (c) => { try { return JSON.parse(c.localisation); } catch { return null; } };

function Presence({ jours }) {
  const max = Math.max(1, ...jours.map((j) => j.presents + j.absents));
  return (
    <ol className="presence">{jours.map((j) => (
      <li key={j.date} title={`${joli(j.date)} : ${j.presents} présents, ${j.absents} absents`}>
        <span className="colonne"><i className="absents" style={{ height: `${(j.absents / max) * 100}%` }} /><i className="presents" style={{ height: `${(j.presents / max) * 100}%` }} /></span>
        <small>{joli(j.date, { weekday: 'narrow' })}<br />{joli(j.date, { day: 'numeric' })}</small>
      </li>))}
    </ol>
  );
}

function AccueilAdmin() {
  const { donnees: s, recharger } = useDonnees('dashboard', null);
  const { donnees: chantiers, pret } = useDonnees('chantiers');
  const { donnees: affectations } = useDonnees('affectations', { data: [] });
  const { donnees: demandes, recharger: rechargerConges } = useDonnees('demandeconge');
  const [agir, occupe] = useAction();
  const suivis = chantiers.filter((c) => c.statut !== 'termine');
  const attente = demandes.filter((d) => d.statut === 'en_attente');
  const repondre = async (url, id, succes) => { if (await agir(() => api.put(`demandeconge/${url}`, { id_demande: id }), succes)) { rechargerConges(); recharger(); } };
  if (!s) return <Chargement lignes={8} />;
  const c = s.collaborateurs;
  const taux = s.budget.prevu ? Math.round((s.budget.depense / s.budget.prevu) * 100) : 0;
  return (
    <>
      <Titre titre={`Bonjour ${session.utilisateur.prenom}`} texte={aujourdhui()}>
        <Link className="bouton principal" to="/affectations?nouvelle"><CalendarPlus size={18} />Affecter quelqu’un</Link>
      </Titre>

      <div className="chiffres">
        <Link to="/pointage"><span>Sur chantier</span><strong>{c.affectes}<small> sur {c.affectes + c.nonAffectes + c.enConge}</small></strong><em>{c.enConge ? `${c.enConge} en congé` : 'aucun congé'}</em></Link>
        <Link to="/affectations"><span>Sans affectation</span><strong>{c.nonAffectes}</strong><em>{c.nonAffectes ? 'à placer sur un chantier' : 'tout le monde est placé'}</em></Link>
        <a href="#retards"><span>Tâches en retard</span><strong className={s.tachesEnRetard.length ? 'rouge' : ''}>{s.tachesEnRetard.length}</strong><em>sur {s.chantiers.actifs} {s.chantiers.actifs > 1 ? 'chantiers actifs' : 'chantier actif'}</em></a>
        <Link to="/chantiers"><span>Budget engagé</span><strong>{taux}<small> %</small></strong><em>{euros(s.budget.depense)} sur {euros(s.budget.prevu)}</em></Link>
      </div>

      <section className="bloc plein"><header><h2>Planning</h2><Link to="/affectations">Voir les affectations</Link></header>
        {suivis.length ? <Planning chantiers={suivis} affectations={affectations.data} /> : pret && <Vide icone={HardHat}>Aucun chantier en cours. <Link to="/chantiers">Ajoutez le premier</Link>.</Vide>}
      </section>

      <div className="mosaique">
        <section className="bloc large"><header><h2>Avancement</h2><Link to="/chantiers">Tous les chantiers</Link></header>
          <div className="deroule"><table className="avancement"><thead><tr><th>Chantier</th><th>Tâches faites</th><th>Budget engagé</th><th>Fin prévue</th></tr></thead><tbody>
            {suivis.map((x) => <tr key={x.id_Chantier}><td><Link to={`/chantiers/${x.id_Chantier}`}>{x.nom_chantier}</Link></td>
              <td><Jauge valeur={x.taches_faites} total={x.taches_count} nom="Tâches faites" /><small>{x.taches_faites} sur {x.taches_count}</small></td>
              <td>{x.budget ? <><Jauge valeur={x.depense ?? 0} total={x.budget} nom="Budget engagé" alerte /><small>{euros(x.depense)}</small></> : <small>Non défini</small>}</td>
              <td>{joli(x.date_fin) || 'À définir'}</td></tr>)}
          </tbody></table></div>
        </section>
        <section className="bloc"><header><h2>Présence</h2><Link to="/pointage">Pointer</Link></header>
          {s.presence.length ? <><Presence jours={s.presence} /><p className="legende"><span className="presents">Présents</span><span className="absents">Absents</span></p></> : <Vide>Aucun jour pointé.</Vide>}
        </section>
        <section className="bloc" id="retards"><header><h2>Tâches en retard</h2></header>
          {s.tachesEnRetard.length ? <ul className="liste">{s.tachesEnRetard.slice(0, 5).map((t) => <li key={t.id_tache}><Link to={`/chantiers/${t.chantierIdChantier}?onglet=taches`}><strong>{t.titre}</strong><small>{t.chantier}{t.personne && `, ${t.personne}`}</small></Link><Echeance date={t.echeance} /></li>)}</ul> : <Vide icone={CircleCheck}>Aucun retard.</Vide>}
        </section>
        <section className="bloc"><header><h2>Congés à valider</h2><Link to="/conges">Historique</Link></header>
          {attente.length ? <ul className="liste">{attente.slice(0, 4).map((d) => <li key={d.id_demande} className="demande"><Avatar nom={d.nom} /><span><strong>{d.nom}</strong><small>{periode(d.date_debut, d.date_fin)}</small></span>
            <span className="actions"><button disabled={occupe} onClick={() => repondre('refuser', d.id_demande, 'Demande refusée.')}>Refuser</button><button className="principal" disabled={occupe} onClick={() => repondre('validation', d.id_demande, 'Congé validé.')}>Valider</button></span></li>)}</ul> : <Vide icone={CircleCheck}>Toutes les demandes ont une réponse.</Vide>}
        </section>
        <section className="bloc"><header><h2>Habilitations à renouveler</h2><Link to="/habilitations">Toutes</Link></header>
          {s.habilitations.length ? <ul className="liste">{s.habilitations.slice(0, 5).map((h) => { const j = joursRestants(h.expire_le); return <li key={h.id_habilite}><span><strong>{h.nom}</strong><small>{h.user?.prenom} {h.user?.name}</small></span><em className={j < 0 ? 'pastille rouge' : 'pastille ambre'}>{j < 0 ? 'expirée' : `${j} jours`}</em></li>; })}</ul> : <Vide icone={CircleCheck}>Rien n’expire avant 60 jours.</Vide>}
        </section>
      </div>
    </>
  );
}

function MaJournee() {
  const { donnees, pret } = useDonnees(`affectations/user/${session.utilisateur.id_user}`, { data: [] });
  const { donnees: taches, setDonnees: setTaches } = useDonnees('mes-taches');
  const [agir, occupe] = useAction();
  const lignes = donnees.data.filter((a) => a.chantier);
  const chantiers = [...new Map(lignes.map((a) => [a.chantierIdChantier, a.chantier])).values()];
  const actuelle = lignes.find((a) => enCours(a));
  const suivante = lignes.find((a) => !enCours(a) && joursRestants(a.date_debut) > 0);
  const p = actuelle && position(actuelle.chantier);
  const moi = { prenom: session.utilisateur.prenom, name: session.utilisateur.name };
  const terminer = async (t) => { if (await agir(() => api.put(`taches/${t.id_tache}/statut`, { statut: 'fait' }), 'Tâche terminée.')) setTaches(taches.filter((x) => x !== t)); };
  if (!pret) return <Chargement />;
  return (
    <>
      <Titre titre={`Bonjour ${session.utilisateur.prenom}`} texte={aujourdhui()} />
      <section className="poste">
        {actuelle ? <><div><p>Vous êtes sur</p><h2><Link to={`/chantiers/${actuelle.chantierIdChantier}`}>{actuelle.chantier.nom_chantier}</Link></h2><p><MapPin size={17} />{actuelle.chantier.adresse}</p><p>Jusqu’au {joli(actuelle.date_fin)}{suivante && <>, puis <b>{suivante.chantier.nom_chantier}</b> à partir du {joli(suivante.date_debut)}</>}</p></div>
          {p?.latitude != null && <a className="bouton" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/directions?to=${p.latitude}%2C${p.longitude}`}><Navigation size={18} />Itinéraire</a>}</>
          : <div><h2>Vous n’avez pas de chantier aujourd’hui.</h2>{suivante && <p>Prochain : <b>{suivante.chantier.nom_chantier}</b>, à partir du {joli(suivante.date_debut)}.</p>}</div>}
      </section>
      <div className="mosaique deux">
        <section className="bloc"><header><h2>Mes tâches</h2></header>
          {taches.length ? <ul className="liste">{taches.map((t) => <li key={t.id_tache}><span><strong>{t.titre}</strong><small>{t.chantier}</small></span><Echeance date={t.echeance} /><button disabled={occupe} onClick={() => terminer(t)}>Terminer</button></li>)}</ul> : <Vide icone={CircleCheck}>Aucune tâche en attente.</Vide>}
        </section>
        <section className="bloc"><header><h2>Mes chantiers</h2></header>
          <ul className="liste">{lignes.map((a) => <li key={a.id_affectation}><Link to={`/chantiers/${a.chantierIdChantier}`}><strong>{a.chantier.nom_chantier}</strong><small>{periode(a.date_debut, a.date_fin)}</small></Link><Statut valeur={a.chantier.statut} /></li>)}</ul>
          {!lignes.length && <Vide icone={HardHat}>Aucune affectation.</Vide>}
        </section>
      </div>
      {chantiers.length > 0 && <section className="bloc plein"><header><h2>Mon planning</h2></header><Planning chantiers={chantiers} affectations={lignes.map((a) => ({ ...a, user: moi }))} /></section>}
    </>
  );
}
