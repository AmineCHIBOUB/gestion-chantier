import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import Login from './pages/login/Login';
import { MemoryRouter } from 'react-router-dom';

jest.mock('axios', () => ({ __esModule: true, default: { post: jest.fn() } }));

test('affiche le message de l\'API quand la connexion est refusée', async () => {
  axios.post.mockRejectedValue({ response: { status: 401, data: { message: 'Identifiants incorrects' } } });
  const { container } = render(<MemoryRouter><Login /></MemoryRouter>);

  const [email, password] = container.querySelectorAll('input');
  userEvent.type(email, 'a@example.com');
  userEvent.type(password, 'faux');
  userEvent.click(container.querySelector('button[type="submit"]'));

  await waitFor(() => expect(screen.getByText('Identifiants incorrects')).toBeInTheDocument());
});
