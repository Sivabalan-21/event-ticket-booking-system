import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database';
import { createAuthenticatedUser, futureIso, pastIso } from './helpers/authTestHelper';

const app = createApp();

describe('Bookings & Seat Management API', () => {
  async function seedEvent(
    adminToken: string,
    overrides: Partial<{
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
    }> = {}
  ) {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: overrides.eventCode ?? `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        name: overrides.name ?? 'Sample Concert',
        venue: overrides.venue ?? 'City Hall',
        category: overrides.category ?? 'concert',
        dateTime: overrides.dateTime ?? futureIso(7),
        ticketPrice: overrides.ticketPrice ?? 49.99,
        seatsAvailable: overrides.seatsAvailable ?? 20,
      });

    return res.body.event;
  }

  describe('POST /api/events/:id/book', () => {
    it('books tickets, stores totalPrice at booking time, and decrements seatsAvailable', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });
      const user = await createAuthenticatedUser(app, { role: 'USER' });
      const event = await seedEvent(admin.token, { ticketPrice: 79.99, seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        id: expect.any(String),
        userId: user.userId,
        eventId: event.id,
        tickets: 3,
        totalPrice: 239.97,
        status: 'confirmed',
      });
      expect(res.body.booking.bookedAt).toBeDefined();

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);

      // Updating event ticketPrice later must NOT alter already booked totalPrice
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ ticketPrice: 120 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user.token}`);
      expect(myBookings.status).toBe(200);
      expect(myBookings.body.bookings[0].totalPrice).toBe(239.97);
    });

    it('rejects invalid ticket counts (0, negative, fractional, non-numeric, or exceeding seats) without changing seats', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });
      const user = await createAuthenticatedUser(app, { role: 'USER' });
      const event = await seedEvent(admin.token, { seatsAvailable: 5 });

      const invalidPayloads = [
        { tickets: 0 },
        { tickets: -2 },
        { tickets: 1.5 },
        { tickets: '2' },
        {},
        { tickets: 6 },
      ];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${user.token}`)
          .send(payload);
        expect(res.status).toBe(400);
      }

      const persisted = await prisma.event.findUnique({ where: { id: event.id } });
      expect(persisted?.seatsAvailable).toBe(5);
    });

    it('rejects booking a past event and returns 404 for unknown event IDs', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });
      const user = await createAuthenticatedUser(app, { role: 'USER' });
      const pastEvent = await seedEvent(admin.token, { dateTime: pastIso(2), seatsAvailable: 10 });

      const pastRes = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 2 });
      expect(pastRes.status).toBe(400);
      expect(pastRes.body.error).toMatch(/past|started/i);

      const persisted = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(persisted?.seatsAvailable).toBe(10);

      const missingRes = await request(app)
        .post('/api/events/non-existent-id/book')
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 1 });
      expect(missingRes.status).toBe(404);
    });

    it('prevents overselling seats when concurrent booking requests race for limited seats', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });
      const userA = await createAuthenticatedUser(app, { role: 'USER' });
      const userB = await createAuthenticatedUser(app, { role: 'USER' });
      const event = await seedEvent(admin.token, { seatsAvailable: 3 });

      const [resA, resB] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userA.token}`)
          .send({ tickets: 2 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userB.token}`)
          .send({ tickets: 2 }),
      ]);

      const statuses = [resA.status, resB.status].sort();
      expect(statuses).toEqual([201, 400]);

      const persisted = await prisma.event.findUnique({ where: { id: event.id } });
      expect(persisted?.seatsAvailable).toBe(1);
    });
  });

  describe('POST /api/events/:id/add-seats (Admin only)', () => {
    it('allows admin to add seats and forbids non-admin users', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });
      const user = await createAuthenticatedUser(app, { role: 'USER' });
      const event = await seedEvent(admin.token, { seatsAvailable: 10 });

      const forbidden = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ seats: 50 });
      expect(forbidden.status).toBe(403);

      const badSeats = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ seats: 0 });
      expect(badSeats.status).toBe(400);

      const okRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ seats: 50 });
      expect(okRes.status).toBe(200);
      expect(okRes.body.event.seatsAvailable).toBe(60);

      const missingRes = await request(app)
        .post('/api/events/non-existent/add-seats')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ seats: 10 });
      expect(missingRes.status).toBe(404);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the logged-in user bookings', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });
      const userA = await createAuthenticatedUser(app, { role: 'USER' });
      const userB = await createAuthenticatedUser(app, { role: 'USER' });
      const event = await seedEvent(admin.token, { seatsAvailable: 20 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userB.token}`)
        .send({ tickets: 4 });

      const resA = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(resA.status).toBe(200);
      expect(resA.body.bookings).toHaveLength(1);
      expect(resA.body.bookings[0].tickets).toBe(2);
      expect(resA.body.bookings[0].event.id).toBe(event.id);
    });

    it('allows the booking owner to cancel before event starts, restores seats, and rejects double cancellation', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });
      const user = await createAuthenticatedUser(app, { role: 'USER' });
      const event = await seedEvent(admin.token, { seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user.token}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      const afterCancel = await prisma.event.findUnique({ where: { id: event.id } });
      expect(afterCancel?.seatsAvailable).toBe(10);

      // Second cancellation attempt must fail and keep seats at 10
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user.token}`);
      expect(secondCancel.status).toBe(400);

      const afterSecond = await prisma.event.findUnique({ where: { id: event.id } });
      expect(afterSecond?.seatsAvailable).toBe(10);
    });

    it('forbids another user (even admin) from cancelling someone else booking and rejects cancelling past events', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });
      const owner = await createAuthenticatedUser(app, { role: 'USER' });
      const otherUser = await createAuthenticatedUser(app, { role: 'USER' });
      const event = await seedEvent(admin.token, { seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      const otherCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUser.token}`);
      expect(otherCancel.status).toBe(403);

      const adminCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${admin.token}`);
      expect(adminCancel.status).toBe(403);

      // Move event into the past to verify past-event cancellation is rejected
      await prisma.event.update({
        where: { id: event.id },
        data: { dateTime: new Date(pastIso(1)) },
      });

      const pastCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`);
      expect(pastCancel.status).toBe(400);

      const missingCancel = await request(app)
        .post('/api/bookings/missing-booking-id/cancel')
        .set('Authorization', `Bearer ${owner.token}`);
      expect(missingCancel.status).toBe(404);
    });
  });
});
