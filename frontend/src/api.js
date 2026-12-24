const BASE = '/api/';

export const session = {
  get utilisateur() {
    try { return JSON.parse(localStorage.getItem('userData')); } catch { return null; }
  },
  get jeton() { return localStorage.getItem('token'); },
  get admin() { return this.utilisateur?.type_user?.label === 'Administrateur'; },
  ouvrir({ token, user }) {
    localStorage.setItem('token', token);
    localStorage.setItem('userData', JSON.stringify(user));
  },
  fermer() {
    localStorage.removeItem('token');
    localStorage.removeItem('userData');
  },
};

async function appeler(methode, url, corps) {
  const fichier = corps instanceof FormData;
  let reponse;
  try {
    reponse = await fetch(BASE + url, {
      method: methode,
      headers: {
        Accept: 'application/json',
        ...(session.jeton && { Authorization: `Bearer ${session.jeton}` }),
        ...(corps && !fichier && { 'Content-Type': 'application/json' }),
      },
      body: fichier ? corps : corps && JSON.stringify(corps),
    });
  } catch {
    throw new Error('Le serveur ne répond pas. Vérifiez votre connexion.');
  }
  if (reponse.status === 401 && session.jeton) {
    session.fermer();
    window.location.assign('/');
  }
  if (!reponse.ok) {
    const d = await reponse.json().catch(() => ({}));
    if (reponse.status === 429) throw new Error('Trop d’essais. Patientez une minute.');
    if (reponse.status >= 500) throw new Error('Le serveur a rencontré une erreur. Réessayez.');
    throw new Error(Object.values(d.errors ?? {})[0]?.[0] || d.message || 'L’action n’a pas pu être faite.');
  }
  return reponse;
}

const json = async (r) => (r.status === 204 ? null : r.json());

export const api = {
  get: async (url) => json(await appeler('GET', url)),
  post: async (url, corps) => json(await appeler('POST', url, corps)),
  put: async (url, corps) => json(await appeler('PUT', url, corps)),
  supprimer: async (url) => json(await appeler('DELETE', url)),
  async telecharger(url, nom) {
    const lien = document.createElement('a');
    lien.href = URL.createObjectURL(await (await appeler('GET', url)).blob());
    lien.download = nom;
    lien.click();
    setTimeout(() => URL.revokeObjectURL(lien.href), 10000);
  },
};

export const formulaire = (champs) => {
  const f = new FormData();
  Object.entries(champs).forEach(([cle, v]) => v !== '' && v != null && f.append(cle, v));
  return f;
};
