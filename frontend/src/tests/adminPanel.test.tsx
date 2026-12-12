import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { apiClient } from '../api/client';
import { EventItem } from '../types';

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

const futureDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

const adminEvent: EventItem = {
  id: 'evt-admin-1',
  eventCode: 'ADM-01',
  name: 'Tech Conference 2027',
  venue: 'Expo Center',
  category: 'conference',
  dateTime: futureDate,
  ticketPrice: 120,
  seatsAvailable: 40,
};

describe('Admin Management Console', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('auth_token', 'admin-token');
    vi.mocked(apiClient.getEvents).mockResolvedValue([adminEvent]);
  });

  it('hides Admin Console navigation from standard USER accounts', async () => {
    vi.mocked(apiClient.getMe).mockResolvedValue({
      id: 'u1',
      name: 'Standard User',
      email: 'user@test.com',
      role: 'USER',
    });

    render(<App />);
    await screen.findByText('Tech Conference 2027');

    expect(screen.queryByRole('button', { name: /admin console/i })).not.toBeInTheDocument();
  });

  it('allows ADMIN users to create an event and add seats', async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.getMe).mockResolvedValue({
      id: 'a1',
      name: 'Admin User',
      email: 'admin@test.com',
      role: 'ADMIN',
    });
    vi.mocked(apiClient.createEvent).mockResolvedValueOnce({
      ...adminEvent,
      id: 'evt-new',
      eventCode: 'NEW-99',
      name: 'AI Expo',
    });
    vi.mocked(apiClient.addSeats).mockResolvedValueOnce({
      ...adminEvent,
      seatsAvailable: 90,
    });

    render(<App />);
    await user.click(await screen.findByRole('button', { name: /admin console/i }));

    await user.click(screen.getByRole('button', { name: /\+ add event/i }));
    await user.type(screen.getByLabelText(/event code/i), 'NEW-99');
    await user.type(screen.getByLabelText(/event name/i), 'AI Expo');
    await user.type(screen.getByLabelText(/venue/i), 'Tech Hub');
    await user.selectOptions(screen.getByLabelText(/event category/i), 'conference');
    await user.type(screen.getByLabelText(/date & time/i), '2027-06-15T18:00');
    await user.type(screen.getByLabelText(/ticket price/i), '99');
    await user.type(screen.getByLabelText(/available seats/i), '100');
    await user.click(screen.getByRole('button', { name: /save event/i }));

    await waitFor(() => {
      expect(apiClient.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: 'NEW-99',
          name: 'AI Expo',
          venue: 'Tech Hub',
        })
      );
    });

    await user.click(screen.getAllByRole('button', { name: /add seats/i })[0]);
    const seatsInput = await screen.findByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '50');
    await user.click(screen.getByRole('button', { name: /confirm seats/i }));

    await waitFor(() => {
      expect(apiClient.addSeats).toHaveBeenCalledWith('evt-admin-1', 50);
    });
  });

  it('allows ADMIN users to edit and delete an event', async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.getMe).mockResolvedValue({
      id: 'a1',
      name: 'Admin User',
      email: 'admin@test.com',
      role: 'ADMIN',
    });
    vi.mocked(apiClient.updateEvent).mockResolvedValueOnce({
      ...adminEvent,
      name: 'Updated Tech Conference',
    });
    vi.mocked(apiClient.deleteEvent).mockResolvedValueOnce(undefined);

    render(<App />);
    await user.click(await screen.findByRole('button', { name: /admin console/i }));

    await user.click(await screen.findByRole('button', { name: /^edit$/i }));
    const nameInput = screen.getByLabelText(/event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Tech Conference');
    await user.click(screen.getByRole('button', { name: /save event/i }));

    await waitFor(() => {
      expect(apiClient.updateEvent).toHaveBeenCalledWith(
        'evt-admin-1',
        expect.objectContaining({ name: 'Updated Tech Conference' })
      );
    });

    await user.click(screen.getByRole('button', { name: /^delete$/i }));
    await user.click(screen.getByRole('button', { name: /confirm delete/i }));

    await waitFor(() => {
      expect(apiClient.deleteEvent).toHaveBeenCalledWith('evt-admin-1');
    });
  });
});
