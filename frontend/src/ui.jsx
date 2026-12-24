import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Check, Ellipsis, Info, X } from 'lucide-react';
import { api } from './api';

const Messages = createContext(() => {});
export const useMessage = () => useContext(Messages);

export function FournisseurMessages({ children }) {
  const [message, setMessage] = useState(null);
  const minuterie = useRef();
  const boite = useRef();
  // Couche supérieure du navigateur : le message reste visible au-dessus d'une fenêtre ouverte
  useEffect(() => {
    const b = boite.current;
    if (!message || !b.showPopover) return undefined;
    b.showPopover();
    return () => b.hidePopover();
  }, [message]);
  const dire = useCallback((texte, erreur = false) => {
    clearTimeout(minuterie.current);
    setMessage({ texte, erreur });
    minuterie.current = setTimeout(() => setMessage(null), erreur ? 7000 : 4000);
  }, []);
  return (
    <Messages.Provider value={dire}>
      {children}
      <div className="messages" role="status" popover="manual" ref={boite}>{message && <p className={message.erreur ? 'erreur' : ''}>{message.erreur ? <Info size={18} /> : <Check size={18} />}{message.texte}</p>}</div>
    </Messages.Provider>
  );
}

/** Charge des données et permet de les recharger. */
export function useDonnees(url, depart = []) {
  const dire = useMessage();
  const [donnees, setDonnees] = useState(depart);
  const [pret, setPret] = useState(false);
  const demande = useRef(0);
  const recharger = useCallback(async () => {
    const numero = ++demande.current;
    try {
      const r = await api.get(url);
      if (numero === demande.current) setDonnees(r);
    } catch (e) { if (numero === demande.current) dire(e.message, true); }
    if (numero === demande.current) setPret(true);
  }, [url, dire]);
  useEffect(() => { recharger(); return () => { demande.current++; }; }, [recharger]);
  return { donnees, setDonnees, pret, recharger };
}

/** Exécute une action et affiche son résultat. Renvoie null si elle échoue. */
export function useAction() {
  const dire = useMessage();
  const [enCours, setEnCours] = useState(false);
  const agir = async (action, succes) => {
    setEnCours(true);
    try { const r = await action(); if (succes) dire(succes); return r ?? true; }
    catch (e) { dire(e.message, true); return null; }
    finally { setEnCours(false); }
  };
  return [agir, enCours];
}

/** Fenêtre centrée, ou panneau latéral avec « cote ». */
export function Fenetre({ titre, onFermer, cote, children }) {
  const ref = useRef();
  useEffect(() => { ref.current.showModal?.(); }, []);
  return (
    <dialog ref={ref} className={cote ? 'cote' : ''} onClose={onFermer} aria-label={titre} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <header><h2>{titre}</h2><button type="button" className="icone" onClick={() => ref.current.close()} aria-label="Fermer"><X size={20} /></button></header>
      {children}
    </dialog>
  );
}

export function Champ({ label, aide, large, children }) {
  return <label className={large ? 'champ large' : 'champ'}><span>{label}</span>{children}{aide && <small>{aide}</small>}</label>;
}

export const Vide = ({ icone: Icone, children }) => <div className="vide">{Icone && <Icone size={28} strokeWidth={1.5} />}<p>{children}</p></div>;

export const Titre = ({ titre, texte, children }) => <div className="titre"><div><h1>{titre}</h1>{texte && <p>{texte}</p>}</div>{children && <div className="actions">{children}</div>}</div>;

export const Chargement = ({ lignes = 5 }) => <div className="squelette" role="status" aria-label="Chargement">{Array.from({ length: lignes }, (_, i) => <span key={i} />)}</div>;

/** Pastille aux initiales, de couleur stable pour une même personne. */
export function Avatar({ nom, petit }) {
  const mots = (nom ?? '?').split(' ');
  const teinte = [...(nom ?? '')].reduce((t, c) => (t * 33 + c.charCodeAt(0)) % 9973, 7) % 6;
  return <span className={`avatar t${teinte}${petit ? ' petit' : ''}`} title={nom} aria-hidden="true">{mots[0][0]}{mots.at(-1)[0]}</span>;
}

export const Personne = ({ nom, detail }) => <span className="personne"><Avatar nom={nom} /><span><strong>{nom}</strong>{detail && <small>{detail}</small>}</span></span>;

export function Equipiers({ noms, max = 4 }) {
  if (!noms.length) return <small>Personne aujourd’hui</small>;
  return <span className="equipiers" role="img" aria-label={noms.join(', ')}>{noms.slice(0, max).map((n) => <Avatar key={n} nom={n} petit />)}{noms.length > max && <span className="avatar petit plus">+{noms.length - max}</span>}</span>;
}

export function Jauge({ valeur, total, nom, alerte }) {
  const taux = total ? Math.round((valeur / total) * 100) : 0;
  return <span className={`jauge${alerte && taux > 100 ? ' depassee' : ''}`} role="meter" aria-label={nom} aria-valuenow={taux} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.min(taux, 100)}%` }} /></span>;
}

/** Actions secondaires d'une ligne : [libellé, action, danger]. */
export function Menu({ nom, actions }) {
  const ref = useRef();
  useEffect(() => {
    const fermer = (e) => { if (ref.current?.open && !ref.current.contains(e.target)) ref.current.open = false; };
    document.addEventListener('click', fermer);
    return () => document.removeEventListener('click', fermer);
  }, []);
  return (
    <details className="menu" ref={ref} onKeyDown={(e) => { if (e.key === 'Escape') ref.current.open = false; }}>
      <summary className="icone" aria-label={`Actions : ${nom}`}><Ellipsis size={20} /></summary>
      <div>{actions.filter(Boolean).map(([texte, action, danger]) => <button key={texte} className={danger ? 'danger' : ''} onClick={() => { ref.current.open = false; action(); }}>{texte}</button>)}</div>
    </details>
  );
}

const Confirmation = createContext(async () => true);
/** const confirmer = useConfirmer(); if (await confirmer('Supprimer ?', 'Supprimer')) … */
export const useConfirmer = () => useContext(Confirmation);

export function FournisseurConfirmation({ children }) {
  const [question, setQuestion] = useState(null);
  const confirmer = useCallback((texte, bouton) => new Promise((repondre) => { setQuestion({ texte, bouton, repondre }); }), []);
  const repondre = (reponse) => { question.repondre(reponse); setQuestion(null); };
  return (
    <Confirmation.Provider value={confirmer}>
      {children}
      {question && <Fenetre titre="Confirmer" onFermer={() => repondre(false)}><p className="question">{question.texte}</p><footer><button onClick={() => repondre(false)}>Garder</button><button className="principal rouge" onClick={() => repondre(true)}>{question.bouton}</button></footer></Fenetre>}
    </Confirmation.Provider>
  );
}

export const euros = (n) => (n ?? 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

const LIBELLES = {
  a_venir: 'À venir', en_cours: 'En cours', en_pause: 'En pause', termine: 'Terminé',
  en_attente: 'En attente', valide: 'Validé', refuse: 'Refusé', annule: 'Annulé', actif: 'Actif', desactive: 'Désactivé',
  a_faire: 'À faire', fait: 'Fait', materiaux: 'Matériaux', location: 'Location', sous_traitance: 'Sous-traitance', main_doeuvre: 'Main-d’œuvre', autre: 'Autre',
};
export const libelle = (s) => LIBELLES[s] ?? s;
export const Statut = ({ valeur }) => <span className={`statut ${valeur}`}>{libelle(valeur)}</span>;
