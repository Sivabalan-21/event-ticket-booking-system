import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { apiClient } from '../api/client';

vi.mock('../api/client', () => ({
  apiClient: {
    setAuthToken: vi.fn(),
    register: vi.fn(),
    login: vi.fn(),
    getMe: vi.fn(),
    getEvents: vi.fn(),
    searchEvents: vi.fn(),
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
    deleteEvent: vi.fn(),
    addSeats: vi.fn(),
    bookEvent: vi.fn(),
    getMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
  },
}));

describe('Authentication Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('switches between login and register forms and registers a new user', async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.register).mockResolvedValueOnce({
      token: 'jwt-123',
      user: { id: 'u1', name: 'Alice', email: 'alice@test.com', role: 'USER' },
    });
    vi.mocked(apiClient.getEvents).mockResolvedValueOnce([]);

    render(<App />);

    await user.click(screen.getByRole('tab', { name: /create account/i }));
    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.type(screen.getByLabelText(/email address/i), 'alice@test.com');
    await user.type(screen.getByLabelText(/password/i), 'Secret123!');
    await user.click(screen.getByRole('button', { name: /register/i }));

    await waitFor(() => {
      expect(apiClient.register).toHaveBeenCalledWith('Alice', 'alice@test.com', 'Secret123!');
    });

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
  });

  it('displays an error message when login fails', async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.login).mockRejectedValueOnce(new Error('Invalid email or password'));

    render(<App />);

    await user.type(screen.getByLabelText(/email address/i), 'bad@test.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });
});
