import { describe, expect, it, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Login from '../Login';
import { renderWithRouter } from '../../test/test-utils';

const mockLogin = vi.fn();
const mockRegister = vi.fn();
const mockAuthLogin = vi.fn();
const mockNavigate = vi.fn();

vi.mock('../../services/api', () => ({
  loginUser: (...args) => mockLogin(...args),
  registerUser: (...args) => mockRegister(...args),
}));

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    login: mockAuthLogin,
    isAuthenticated: false,
  }),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    Navigate: ({ to }) => <div data-testid="navigate">{to}</div>,
  };
});

describe('Login page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows forgot password only in login mode', async () => {
    const user = userEvent.setup();
    renderWithRouter(<Login />);

    expect(screen.getByRole('button', { name: /forgot password/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /create a new account/i }));
    expect(screen.queryByRole('button', { name: /forgot password/i })).not.toBeInTheDocument();
  });

  it('switches between login and register mode from secondary action button', async () => {
    const user = userEvent.setup();
    renderWithRouter(<Login />);

    await user.click(screen.getByRole('button', { name: /create a new account/i }));
    expect(screen.getByLabelText(/re-enter password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /back to login/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /back to login/i }));
    expect(screen.queryByLabelText(/re-enter password/i)).not.toBeInTheDocument();
  });

  it('shows required-fields validation on empty submit', async () => {
    const user = userEvent.setup();
    renderWithRouter(<Login />);

    await user.click(screen.getByRole('button', { name: /^login$/i }));
    expect(await screen.findByText(/please fill in all fields/i)).toBeInTheDocument();
  });

  it('validates register password length and mismatch', async () => {
    const user = userEvent.setup();
    renderWithRouter(<Login />);

    await user.click(screen.getByRole('button', { name: /create a new account/i }));

    await user.type(screen.getByLabelText(/email address/i), 'new@site.com');
    await user.type(screen.getByLabelText(/^password$/i), '123');
    await user.type(screen.getByLabelText(/re-enter password/i), '123');
    await user.click(screen.getByRole('button', { name: /create designer account/i }));

    expect(await screen.findByText(/at least 6 characters/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/^password$/i));
    await user.type(screen.getByLabelText(/^password$/i), '123456');
    await user.clear(screen.getByLabelText(/re-enter password/i));
    await user.type(screen.getByLabelText(/re-enter password/i), '123457');
    await user.click(screen.getByRole('button', { name: /create designer account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
  });

  it('calls login API path and redirects on success', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValue({
      data: {
        success: true,
        token: 'token-1',
        user: { id: 'u1', email: 'a@b.com' },
      },
    });
    renderWithRouter(<Login />);

    await user.type(screen.getByLabelText(/email address/i), 'a@b.com');
    await user.type(screen.getByLabelText(/^password$/i), '123456');
    await user.click(screen.getByRole('button', { name: /^login$/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('a@b.com', '123456');
      expect(mockAuthLogin).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard', { replace: true });
    });
  });

  it('calls register API path and redirects on success', async () => {
    const user = userEvent.setup();
    mockRegister.mockResolvedValue({
      data: {
        success: true,
        token: 'token-2',
        user: { id: 'u2', email: 'new@b.com' },
      },
    });
    renderWithRouter(<Login />);

    await user.click(screen.getByRole('button', { name: /create a new account/i }));
    await user.type(screen.getByLabelText(/email address/i), 'new@b.com');
    await user.type(screen.getByLabelText(/^password$/i), '123456');
    await user.type(screen.getByLabelText(/re-enter password/i), '123456');
    await user.click(screen.getByRole('button', { name: /create designer account/i }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith('new@b.com', '123456');
      expect(mockAuthLogin).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard', { replace: true });
    });
  });
});
