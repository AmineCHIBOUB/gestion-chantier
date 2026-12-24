import axios from 'axios';

// Télécharge un fichier protégé : le jeton est ajouté par l'intercepteur axios,
// ce qu'un simple lien ne permet pas.
export default async function ouvrirFichier(url, nom = 'document') {
  const res = await axios.get(url, { responseType: 'blob' });
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(res.data);
  lien.download = nom;
  lien.click();
  URL.revokeObjectURL(lien.href);
}
