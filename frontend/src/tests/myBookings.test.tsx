import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { apiClient } from '../api/client';
import { BookingItem } from '../types';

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

const mockBookings: BookingItem[] = [
  {
    id: 'b-confirmed',
    userId: 'u1',
    eventId: 'e1',
    tickets: 2,
    totalPrice: 120,
    bookedAt: new Date().toISOString(),
    status: 'confirmed',
    event: {
      id: 'e1',
      eventCode: 'CON-1',
      name: 'Upcoming Live Show',
      venue: 'City Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 60,
      seatsAvailable: 18,
    },
  },
  {
    id: 'b-cancelled',
    userId: 'u1',
    eventId: 'e2',
    tickets: 1,
    totalPrice: 45,
    bookedAt: new Date().toISOString(),
    status: 'cancelled',
    event: {
      id: 'e2',
      eventCode: 'SPT-2',
      name: 'Cancelled Match Booking',
      venue: 'Stadium',
      category: 'sports',
      dateTime: futureDate,
      ticketPrice: 45,
      seatsAvailable: 50,
    },
  },
];

describe('My Bookings Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('auth_token', 'valid-token');
    vi.mocked(apiClient.getMe).mockResolvedValue({
      id: 'u1',
      name: 'Alex',
      email: 'alex@test.com',
      role: 'USER',
    });
    vi.mocked(apiClient.getEvents).mockResolvedValue([]);
    vi.mocked(apiClient.getMyBookings).mockResolvedValue(mockBookings);
  });

  it('lists bookings and shows Cancel button only for cancellable confirmed bookings', async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.cancelBooking).mockResolvedValueOnce({
      ...mockBookings[0],
      status: 'cancelled',
    });

    render(<App />);
    await user.click(await screen.findByRole('button', { name: /my bookings/i }));

    expect(await screen.findByText('Upcoming Live Show')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Match Booking')).toBeInTheDocument();
    expect(screen.getAllByText('$120.00').length).toBeGreaterThanOrEqual(1);

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);

    await waitFor(() => {
      expect(apiClient.cancelBooking).toHaveBeenCalledWith('b-confirmed');
    });
  });
});
