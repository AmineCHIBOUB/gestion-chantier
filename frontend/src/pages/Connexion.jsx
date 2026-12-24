import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, session } from '../api';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { Champ } from '../ui';
import Planning from '../Planning';
import { ajouter, jour, lundi } from '../dates';
import { Marque } from '../App';

// Aperçu de l'application, avec des chantiers inventés
const dans = (semaines) => jour(ajouter(lundi(), semaines * 7));
const EXEMPLE = [['Résidence des Quais', -3, 9, [['Léa Fontaine', -3, 5], ['Malik Amrani', -1, 8]]], ['Passerelle du Parc', -2, 6, [['Jules Bertin', -2, 6]]], ['Halle des sports', 4, 13, [['Karl Weber', 4, 12]]]]
  .map(([nom_chantier, debut, fin, equipe], id) => ({ chantier: { id_Chantier: id, nom_chantier, date_debut: dans(debut), date_fin: dans(fin), statut: debut > 0 ? 'a_venir' : 'en_cours' },
    equipe: equipe.map(([nom, d, f], n) => ({ id_affectation: `${id}-${n}`, chantierIdChantier: id, date_debut: dans(d), date_fin: dans(f), user: { prenom: nom.split(' ')[0], name: nom.split(' ')[1] } })) }));

export default function Connexion() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [comptes, setComptes] = useState([]);
  const [visible, setVisible] = useState(false);
  // Vide hors démonstration publique
  useEffect(() => { api.get('demo').then((d) => setComptes(d.comptes)).catch(() => {}); }, []);
  if (session.jeton && session.utilisateur) return <Navigate to="/accueil" replace />;

  const connecter = async (identifiants) => {
    setEnCours(true);
    setErreur('');
    try { session.ouvrir(await api.post('user/login', identifiants)); navigate('/accueil'); }
    catch (e) { setErreur(e.message); setEnCours(false); }
  };

  return (
    <main className="connexion">
      <section className="formulaire">
        <p className="marque"><Marque /></p>
        <form onSubmit={(e) => { e.preventDefault(); connecter({ email, password }); }}>
          <h1>Connexion</h1>
          {comptes.length > 0 && (
            <div className="demo"><p>Version de démonstration, avec une entreprise fictive. N’entrez aucune vraie donnée.</p>
              {comptes.map((c, i) => <button type="button" key={c.email} className={i ? '' : 'principal'} disabled={enCours} onClick={() => connecter({ email: c.email, password: c.mot_de_passe })}>Essayer comme {c.role.toLowerCase()}<ArrowRight size={18} /></button>)}</div>
          )}
          <Champ label="Adresse e-mail"><input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></Champ>
          <div className="secret"><Champ label="Mot de passe"><input type={visible ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Champ>
            <button type="button" className="icone" aria-label={visible ? 'Masquer les caractères' : 'Afficher les caractères'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>
          {erreur && <p className="alerte" role="alert">{erreur}</p>}
          <button className={comptes.length ? '' : 'principal'} disabled={enCours}>{enCours ? 'Connexion…' : 'Se connecter'}</button>
        </form>
      </section>
      <section className="vitrine" aria-hidden="true" inert="">
        <h2>Chaque chantier, chaque équipe, chaque euro au même endroit.</h2>
        <div className="apercu"><Planning chantiers={EXEMPLE.map((e) => e.chantier)} affectations={EXEMPLE.flatMap((e) => e.equipe)} /></div>
      </section>
    </main>
  );
}
