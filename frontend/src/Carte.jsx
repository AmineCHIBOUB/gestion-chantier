import { useEffect, useRef } from 'react';
import L from 'leaflet';

export const coordonnees = (chantier) => {
  try { const p = JSON.parse(chantier.localisation); return p?.latitude == null ? null : [Number(p.latitude), Number(p.longitude)]; } catch { return null; }
};

/** Carte OpenStreetMap avec un repère par chantier. */
export default function Carte({ chantiers, onChoisir, nom = 'Carte des chantiers' }) {
  const boite = useRef();
  const choisir = useRef(onChoisir);
  choisir.current = onChoisir;
  const cle = JSON.stringify(chantiers.map((c) => [c.id_Chantier, c.localisation, c.statut, c.nom_chantier]));
  useEffect(() => {
    const places = chantiers.map((c) => [c, coordonnees(c)]).filter(([, p]) => p);
    const carte = L.map(boite.current, { scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© contributeurs <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(carte);
    places.forEach(([c, p]) => {
      const etiquette = document.createElement('span');
      etiquette.textContent = c.nom_chantier;
      L.marker(p, { title: c.nom_chantier, alt: c.nom_chantier, icon: L.divIcon({ className: `repere ${c.statut}`, html: etiquette, iconSize: null }) }).addTo(carte).on('click', () => choisir.current?.(c));
    });
    if (places.length > 1) carte.fitBounds(places.map(([, p]) => p), { padding: [60, 60] }); else carte.setView(places[0]?.[1] ?? [46.6, 2.4], places.length ? 15 : 5);
    return () => carte.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);
  return <div className="carte-monde" ref={boite} role="region" aria-label={nom} />;
}
