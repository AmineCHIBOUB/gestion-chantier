const CLE = 'theme';
const systeme = () => (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'sombre' : 'clair');

export const theme = () => localStorage.getItem(CLE) ?? systeme();

export function appliquerTheme(valeur) {
  if (valeur) localStorage.setItem(CLE, valeur);
  document.documentElement.dataset.theme = theme();
}
