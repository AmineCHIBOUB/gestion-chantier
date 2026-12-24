import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import Connexion from './pages/Connexion';
import { enCours, lundi, jour, periode } from './dates';

const reponse = (status, corps) => ({ ok: status < 400, status, json: async () => corps });
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });

test('affiche le message de l’API quand la connexion est refusée', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url) => (url.endsWith('demo') ? reponse(200, { comptes: [] }) : reponse(401, { message: 'Identifiants incorrects' }))));
  render(<MemoryRouter><Connexion /></MemoryRouter>);
  await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'a@example.com');
  await userEvent.type(screen.getByLabelText('Mot de passe'), 'faux');
  await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
  expect((await screen.findByRole('alert')).textContent).toBe('Identifiants incorrects');
  expect(screen.queryByText(/démonstration/)).toBeNull();
});

test('les dates restent locales et les bornes sont incluses', () => {
  expect(jour(new Date(2027, 0, 1, 0, 30))).toBe('2027-01-01');
  expect(jour(lundi(new Date(2027, 0, 3)))).toBe('2026-12-28'); // un dimanche
  const a = { date_debut: '2027-03-01', date_fin: '2027-03-05' };
  expect([enCours(a, '2027-02-28'), enCours(a, '2027-03-01'), enCours(a, '2027-03-05'), enCours(a, '2027-03-06')]).toEqual([false, true, true, false]);
  expect(periode(a.date_debut, a.date_fin)).toBe('1 mars au 5 mars 2027');
});
