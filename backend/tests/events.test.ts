import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createAuthenticatedUser, futureIso, pastIso } from './helpers/authTestHelper';

const app = createApp();

describe('Events API', () => {
  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated requests to all event endpoints with 401', async () => {
      expect((await request(app).get('/api/events')).status).toBe(401);
      expect((await request(app).get('/api/events/search?name=rock')).status).toBe(401);
      expect((await request(app).post('/api/events').send({})).status).toBe(401);
      expect((await request(app).put('/api/events/some-id').send({})).status).toBe(401);
      expect((await request(app).delete('/api/events/some-id')).status).toBe(401);
    });

    it('forbids non-admin users from creating, updating, or deleting events (403)', async () => {
      const regularUser = await createAuthenticatedUser(app, { role: 'USER' });

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${regularUser.token}`)
        .send({
          eventCode: 'EVT-100',
          name: 'Unauthorized Event',
          venue: 'Main Hall',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 50,
          seatsAvailable: 100,
        });
      expect(createRes.status).toBe(403);

      const updateRes = await request(app)
        .put('/api/events/some-id')
        .set('Authorization', `Bearer ${regularUser.token}`)
        .send({ name: 'Changed' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(app)
        .delete('/api/events/some-id')
        .set('Authorization', `Bearer ${regularUser.token}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events (Admin only)', () => {
    it('creates a new event with all required fields', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });
      const eventDate = futureIso(10);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'CON-001',
          name: 'Symphony Under Stars',
          venue: 'Open Air Theatre',
          category: 'concert',
          dateTime: eventDate,
          ticketPrice: 75.5,
          seatsAvailable: 150,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        id: expect.any(String),
        eventCode: 'CON-001',
        name: 'Symphony Under Stars',
        venue: 'Open Air Theatre',
        category: 'concert',
        ticketPrice: 75.5,
        seatsAvailable: 150,
      });
    });

    it('rejects duplicate eventCode with 409 Conflict', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });
      const payload = {
        eventCode: 'DUP-001',
        name: 'First Event',
        venue: 'Hall A',
        category: 'conference',
        dateTime: futureIso(12),
        ticketPrice: 120,
        seatsAvailable: 80,
      };

      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send(payload);
      expect(first.status).toBe(201);

      const duplicate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ ...payload, name: 'Different Event Same Code' });
      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error).toMatch(/event code/i);
    });

    it('rejects invalid event payload (negative price, fractional seats, invalid date)', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });

      const negPrice = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'BAD-1',
          name: 'Bad Price',
          venue: 'Hall',
          category: 'sports',
          dateTime: futureIso(3),
          ticketPrice: -10,
          seatsAvailable: 10,
        });
      expect(negPrice.status).toBe(400);

      const badSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'BAD-2',
          name: 'Bad Seats',
          venue: 'Hall',
          category: 'sports',
          dateTime: futureIso(3),
          ticketPrice: 20,
          seatsAvailable: 5.5,
        });
      expect(badSeats.status).toBe(400);

      const badDate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'BAD-3',
          name: 'Bad Date',
          venue: 'Hall',
          category: 'sports',
          dateTime: 'not-a-date',
          ticketPrice: 20,
          seatsAvailable: 10,
        });
      expect(badDate.status).toBe(400);
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    it('lists only upcoming events sorted chronologically and excludes past events', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });
      const user = await createAuthenticatedUser(app, { role: 'USER' });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'PAST-1',
          name: 'Old Event',
          venue: 'Old Hall',
          category: 'theatre',
          dateTime: pastIso(3),
          ticketPrice: 40,
          seatsAvailable: 30,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'FUT-2',
          name: 'Later Event',
          venue: 'Arena B',
          category: 'concert',
          dateTime: futureIso(20),
          ticketPrice: 60,
          seatsAvailable: 50,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'FUT-1',
          name: 'Sooner Event',
          venue: 'Arena A',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 45,
          seatsAvailable: 50,
        });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${user.token}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'FUT-1',
        'FUT-2',
      ]);
    });

    it('searches events by name, venue, category, date range, and price range', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });
      const user = await createAuthenticatedUser(app, { role: 'USER' });

      const events = [
        {
          eventCode: 'SRCH-1',
          name: 'Rock Legends Live',
          venue: 'National Stadium',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 50,
          seatsAvailable: 100,
        },
        {
          eventCode: 'SRCH-2',
          name: 'TypeScript Summit',
          venue: 'Tech Convention Center',
          category: 'conference',
          dateTime: futureIso(15),
          ticketPrice: 150,
          seatsAvailable: 200,
        },
        {
          eventCode: 'SRCH-3',
          name: 'Jazz Evening',
          venue: 'Blue Note Club',
          category: 'concert',
          dateTime: futureIso(30),
          ticketPrice: 80,
          seatsAvailable: 40,
        },
      ];

      for (const evt of events) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${admin.token}`)
          .send(evt);
      }

      const byName = await request(app)
        .get('/api/events/search?name=rock')
        .set('Authorization', `Bearer ${user.token}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SRCH-1']);

      const byVenue = await request(app)
        .get('/api/events/search?venue=convention')
        .set('Authorization', `Bearer ${user.token}`);
      expect(byVenue.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SRCH-2']);

      const byCategoryAndPrice = await request(app)
        .get('/api/events/search?category=concert&minPrice=60&maxPrice=100')
        .set('Authorization', `Bearer ${user.token}`);
      expect(byCategoryAndPrice.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SRCH-3',
      ]);

      const byDateRange = await request(app)
        .get(
          `/api/events/search?startDate=${encodeURIComponent(futureIso(10))}&endDate=${encodeURIComponent(futureIso(20))}`
        )
        .set('Authorization', `Bearer ${user.token}`);
      expect(byDateRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SRCH-2',
      ]);
    });

    it('rejects malformed search query parameters with 400', async () => {
      const user = await createAuthenticatedUser(app, { role: 'USER' });

      const badPrice = await request(app)
        .get('/api/events/search?minPrice=abc')
        .set('Authorization', `Bearer ${user.token}`);
      expect(badPrice.status).toBe(400);

      const badDate = await request(app)
        .get('/api/events/search?startDate=invalid-date')
        .set('Authorization', `Bearer ${user.token}`);
      expect(badDate.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id (Admin only)', () => {
    it('updates an event while preserving or validating unique eventCode', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });

      const evt1 = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'UPD-1',
          name: 'Original Title',
          venue: 'Venue 1',
          category: 'theatre',
          dateTime: futureIso(8),
          ticketPrice: 30,
          seatsAvailable: 60,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'UPD-2',
          name: 'Other Event',
          venue: 'Venue 2',
          category: 'theatre',
          dateTime: futureIso(9),
          ticketPrice: 40,
          seatsAvailable: 60,
        });

      const id1 = evt1.body.event.id;

      // Updating with its own eventCode and new title/price should succeed
      const sameCodeUpdate = await request(app)
        .put(`/api/events/${id1}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'UPD-1',
          name: 'Updated Title',
          ticketPrice: 45,
        });
      expect(sameCodeUpdate.status).toBe(200);
      expect(sameCodeUpdate.body.event.name).toBe('Updated Title');
      expect(sameCodeUpdate.body.event.ticketPrice).toBe(45);

      // Updating to another event's eventCode should return 409 Conflict
      const conflictUpdate = await request(app)
        .put(`/api/events/${id1}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ eventCode: 'UPD-2' });
      expect(conflictUpdate.status).toBe(409);

      // Unknown event ID should return 404
      const missingUpdate = await request(app)
        .put('/api/events/non-existent-id')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ name: 'Missing' });
      expect(missingUpdate.status).toBe(404);
    });

    it('deletes an existing event and returns 404 for unknown event IDs', async () => {
      const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });

      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          eventCode: 'DEL-1',
          name: 'Disposable Event',
          venue: 'Room 101',
          category: 'sports',
          dateTime: futureIso(4),
          ticketPrice: 25,
          seatsAvailable: 20,
        });

      const id = created.body.event.id;

      const delRes = await request(app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${admin.token}`);
      expect(delRes.status).toBe(200);

      const missingDel = await request(app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${admin.token}`);
      expect(missingDel.status).toBe(404);
    });
  });
});
