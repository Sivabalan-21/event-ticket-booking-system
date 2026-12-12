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

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const mockEvents: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CON-101',
    name: 'Neon Synth Concert',
    venue: 'Horizon Arena',
    category: 'concert',
    dateTime: futureDate,
    ticketPrice: 50,
    seatsAvailable: 12,
  },
  {
    id: 'evt-2',
    eventCode: 'SOLDOUT-1',
    name: 'Sold Out Gala',
    venue: 'Grand Hall',
    category: 'theatre',
    dateTime: futureDate,
    ticketPrice: 90,
    seatsAvailable: 0,
  },
  {
    id: 'evt-3',
    eventCode: 'PAST-1',
    name: 'Already Started Show',
    venue: 'Old Stage',
    category: 'sports',
    dateTime: pastDate,
    ticketPrice: 25,
    seatsAvailable: 10,
  },
];

describe('Events Dashboard & Booking Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('auth_token', 'valid-token');
    vi.mocked(apiClient.getMe).mockResolvedValue({
      id: 'u1',
      name: 'Alex',
      email: 'alex@test.com',
      role: 'USER',
    });
    vi.mocked(apiClient.getEvents).mockResolvedValue(mockEvents);
  });

  it('displays events and disables Book button for sold-out or already started events', async () => {
    render(<App />);

    expect(await screen.findByText('Neon Synth Concert')).toBeInTheDocument();
    expect(screen.getByText('Sold Out Gala')).toBeInTheDocument();

    const bookButtons = screen.getAllByRole('button', {
      name: /(book tickets|sold out|event started)/i,
    });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();
  });

  it('opens booking modal, lets user choose ticket count, and submits booking', async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.bookEvent).mockResolvedValueOnce({
      id: 'b-1',
      userId: 'u1',
      eventId: 'evt-1',
      tickets: 3,
      totalPrice: 150,
      bookedAt: new Date().toISOString(),
      status: 'confirmed',
      event: { ...mockEvents[0], seatsAvailable: 9 },
    });
    vi.mocked(apiClient.getEvents).mockResolvedValue([
      { ...mockEvents[0], seatsAvailable: 9 },
      mockEvents[1],
      mockEvents[2],
    ]);

    render(<App />);

    const bookBtn = await screen.findByRole('button', { name: /^book tickets$/i });
    await user.click(bookBtn);

    const qtyInput = await screen.findByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '3');

    expect(screen.getByText('$150.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(apiClient.bookEvent).toHaveBeenCalledWith('evt-1', 3);
    });
    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();
  });

  it('searches and filters events by name, category, and price range', async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.searchEvents).mockResolvedValueOnce([mockEvents[0]]);

    render(<App />);
    await screen.findByText('Neon Synth Concert');

    await user.type(screen.getByLabelText(/search by name/i), 'Neon');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.type(screen.getByLabelText(/max price/i), '60');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await waitFor(() => {
      expect(apiClient.searchEvents).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Neon',
          category: 'concert',
          maxPrice: '60',
        })
      );
    });
  });
});
