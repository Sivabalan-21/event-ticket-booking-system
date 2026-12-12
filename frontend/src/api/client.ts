import {
  AuthResponse,
  BookingItem,
  EventFormData,
  EventItem,
  EventSearchParams,
  User,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '';

class ApiClient {
  private token: string | null = null;

  setAuthToken(token: string | null): void {
    this.token = token;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
    };

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error ?? `Request failed with status ${response.status}`);
    }

    return data as T;
  }

  async register(name: string, email: string, password: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async getMe(): Promise<User> {
    const res = await this.request<{ user: User }>('/api/auth/me');
    return res.user;
  }

  async getEvents(includePast = false): Promise<EventItem[]> {
    const suffix = includePast ? '?includePast=true' : '';
    const res = await this.request<{ events: EventItem[] }>(`/api/events${suffix}`);
    return res.events;
  }

  async searchEvents(params: EventSearchParams): Promise<EventItem[]> {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        searchParams.set(key, value);
      }
    });
    const query = searchParams.toString();
    const res = await this.request<{ events: EventItem[] }>(
      query ? `/api/events/search?${query}` : '/api/events'
    );
    return res.events;
  }

  async createEvent(data: EventFormData): Promise<EventItem> {
    const res = await this.request<{ event: EventItem }>('/api/events', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.event;
  }

  async updateEvent(id: string, data: Partial<EventFormData>): Promise<EventItem> {
    const res = await this.request<{ event: EventItem }>(`/api/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return res.event;
  }

  async deleteEvent(id: string): Promise<void> {
    await this.request(`/api/events/${id}`, { method: 'DELETE' });
  }

  async addSeats(id: string, seats: number): Promise<EventItem> {
    const res = await this.request<{ event: EventItem }>(`/api/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    });
    return res.event;
  }

  async bookEvent(id: string, tickets: number): Promise<BookingItem> {
    const res = await this.request<{ booking: BookingItem }>(`/api/events/${id}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    });
    return res.booking;
  }

  async getMyBookings(): Promise<BookingItem[]> {
    const res = await this.request<{ bookings: BookingItem[] }>('/api/bookings/me');
    return res.bookings;
  }

  async cancelBooking(id: string): Promise<BookingItem> {
    const res = await this.request<{ booking: BookingItem }>(`/api/bookings/${id}/cancel`, {
      method: 'POST',
    });
    return res.booking;
  }
}

export const apiClient = new ApiClient();
