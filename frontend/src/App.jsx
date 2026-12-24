import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Bell, CalendarDays, ClipboardCheck, HardHat, LayoutDashboard, LogOut, Moon, Search, ShieldCheck, Sun, TreePalm, Users } from 'lucide-react';
import { api, session } from './api';
import { Avatar, Fenetre, FournisseurConfirmation, FournisseurMessages, useDonnees, Vide } from './ui';
import { joli } from './dates';
import { appliquerTheme, theme } from './theme';
import Recherche from './Recherche';
import Connexion from './pages/Connexion';
import Accueil from './pages/Accueil';
import Chantiers from './pages/Chantiers';
import Chantier from './pages/Chantier';
import Affectations from './pages/Affectations';
import Pointage from './pages/Pointage';
import Conges from './pages/Conges';
import Habilitations from './pages/Habilitations';
import Equipe from './pages/Equipe';
import MotDePasse from './pages/MotDePasse';

const ADMIN = [['/accueil', 'Tableau de bord', LayoutDashboard], ['/chantiers', 'Chantiers', HardHat], ['/affectations', 'Affectations', CalendarDays], ['/pointage', 'Pointage', ClipboardCheck], ['/conges', 'Congés', TreePalm], ['/habilitations', 'Habilitations', ShieldCheck], ['/equipe', 'Équipe', Users]];
const COLLABORATEUR = [['/accueil', 'Ma journée', LayoutDashboard], ['/conges', 'Mes congés', TreePalm], ['/habilitations', 'Mes habilitations', ShieldCheck]];

export const Marque = () => <><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#FFC629" /><path d="M8 24V12l8-5 8 5v12M8 17h16M16 7v17" fill="none" stroke="#17212B" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" /></svg>Gestion de chantier</>;

function Cadre() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [panneau, setPanneau] = useState(null);
  const [mode, setMode] = useState(theme());
  const { donnees: notifications, recharger } = useDonnees('notification');
  const [vue, setVue] = useState(() => Number(localStorage.getItem('derniereNotification')) || 0);
  const menu = session.admin ? ADMIN : COLLABORATEUR;
  const u = session.utilisateur;
  const nom = `${u.prenom} ${u.name}`;
  const nouvelles = notifications.filter((n) => n.id_notification > vue).length;

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    const clavier = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPanneau('recherche'); } };
    window.addEventListener('keydown', clavier);
    return () => window.removeEventListener('keydown', clavier);
  }, []);

  const changerTheme = () => { const suivant = mode === 'sombre' ? 'clair' : 'sombre'; appliquerTheme(suivant); setMode(suivant); };
  const ouvrirMessages = () => {
    recharger();
    setPanneau('messages');
    const derniere = notifications[0]?.id_notification ?? 0;
    localStorage.setItem('derniereNotification', derniere);
    setVue(derniere);
  };
  const quitter = async () => {
    await api.post('user/logout').catch(() => {}); // la session locale est fermée quoi qu'il arrive
    session.fermer();
    navigate('/');
  };

  return (
    <div className="cadre">
      <aside className="lateral">
        <Link to="/accueil" className="marque"><Marque /></Link>
        <nav aria-label="Menu principal">{menu.map(([route, titre, Icone]) => <NavLink key={route} to={route}><Icone size={20} strokeWidth={1.9} /><span>{titre}</span></NavLink>)}</nav>
        <div className="compte">
          <Link to="/mot-de-passe" className="personne"><Avatar nom={nom} /><span><strong>{nom}</strong><small>{u.type_user?.label}</small></span></Link>
          <button className="icone" onClick={quitter} aria-label="Déconnexion" title="Déconnexion"><LogOut size={18} /></button>
        </div>
      </aside>
      <div className="corps">
        <header className="entete">
          <Link to="/accueil" className="marque mobile"><Marque /></Link>
          <button className="chercher" onClick={() => setPanneau('recherche')}><Search size={18} /><span>Rechercher ou aller à</span><kbd>Ctrl K</kbd></button>
          <button className="icone" onClick={changerTheme} aria-label={mode === 'sombre' ? 'Passer en clair' : 'Passer en sombre'}>{mode === 'sombre' ? <Sun size={20} /> : <Moon size={20} />}</button>
          <button className="icone" onClick={ouvrirMessages} aria-label={nouvelles ? `Messages, ${nouvelles} nouveaux` : 'Messages'}><Bell size={20} />{nouvelles > 0 && <b className="point">{nouvelles}</b>}</button>
          <button className="icone mobile" onClick={quitter} aria-label="Quitter"><LogOut size={20} /></button>
        </header>
        <main><Outlet /></main>
      </div>
      {panneau === 'recherche' && <Recherche menu={menu} onFermer={() => setPanneau(null)} onTheme={changerTheme} />}
      {panneau === 'messages' && (
        <Fenetre titre="Messages de chantier" cote onFermer={() => setPanneau(null)}>
          {notifications.length ? (
            <ul className="fil">{notifications.map((n) => <li key={n.id_notification}><strong>{n.chantier}</strong><p>{n.message}</p><small>{joli(n.date)}</small></li>)}</ul>
          ) : <Vide icone={Bell}>Aucun message pour vos chantiers.</Vide>}
        </Fenetre>
      )}
    </div>
  );
}

const Connecte = () => (session.jeton && session.utilisateur ? <Cadre /> : <Navigate to="/" replace />);
const Admin = () => (session.admin ? <Outlet /> : <Navigate to="/accueil" replace />);

export default function App() {
  return (
    <FournisseurMessages><FournisseurConfirmation>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/" element={<Connexion />} />
          <Route element={<Connecte />}>
            <Route path="/accueil" element={<Accueil />} />
            <Route path="/chantiers/:id" element={<Chantier />} />
            <Route path="/conges" element={<Conges />} />
            <Route path="/habilitations" element={<Habilitations />} />
            <Route path="/mot-de-passe" element={<MotDePasse />} />
            <Route element={<Admin />}>
              <Route path="/chantiers" element={<Chantiers />} />
              <Route path="/affectations" element={<Affectations />} />
              <Route path="/pointage" element={<Pointage />} />
              <Route path="/equipe" element={<Equipe />} />
            </Route>
            <Route path="*" element={<Navigate to="/accueil" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </FournisseurConfirmation></FournisseurMessages>
  );
}
