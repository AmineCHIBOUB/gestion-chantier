/** Date locale AAAA-MM-JJ (toISOString décalerait selon le fuseau). */
export const jour = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const versDate = (texte) => new Date(`${texte.slice(0, 10)}T12:00`);

export const joli = (texte, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  texte ? versDate(texte).toLocaleDateString('fr-FR', options) : '';

export const periode = (debut, fin) => `${joli(debut, { day: 'numeric', month: 'short' })} au ${joli(fin)}`;

export const ajouter = (date, jours) => { const d = new Date(date); d.setDate(d.getDate() + jours); return d; };

export const lundi = (date = new Date()) => { const d = new Date(date); d.setHours(12, 0, 0, 0); return ajouter(d, -((d.getDay() + 6) % 7)); };

/** Une affectation est en cours si aujourd'hui est entre ses deux dates, incluses. */
export const enCours = (a, aujourdhui = jour()) => a.date_debut.slice(0, 10) <= aujourdhui && a.date_fin.slice(0, 10) >= aujourdhui;

export const joursRestants = (texte) => Math.round((versDate(texte) - versDate(jour())) / 864e5);
