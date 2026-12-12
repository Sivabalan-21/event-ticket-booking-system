import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createAuthenticatedUser, futureIso, pastIso } from './helpers/authTestHelper';

const app = createApp();

describe('API Edge Cases & Error Handling', () => {
  it('responds with 200 ok on /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('rejects malformed JSON request bodies with 400 Bad Request', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "bad-json"');

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid json/i);
  });

  it('allows admin to list past events via includePast=true while ignoring it for non-admins', async () => {
    const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });
    const user = await createAuthenticatedUser(app, { role: 'USER' });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'EDGE-PAST',
        name: 'Past Event',
        venue: 'Old Hall',
        category: 'theatre',
        dateTime: pastIso(5),
        ticketPrice: 30,
        seatsAvailable: 10,
      });

    const adminRes = await request(app)
      .get('/api/events?includePast=true')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.events).toHaveLength(1);

    const userRes = await request(app)
      .get('/api/events?includePast=true')
      .set('Authorization', `Bearer ${user.token}`);
    expect(userRes.status).toBe(200);
    expect(userRes.body.events).toHaveLength(0);
  });

  it('supports updating venue, category, dateTime, and seatsAvailable and rejects invalid updates', async () => {
    const admin = await createAuthenticatedUser(app, { role: 'ADMIN' });
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'EDGE-UPD',
        name: 'Initial Show',
        venue: 'Old Venue',
        category: 'concert',
        dateTime: futureIso(10),
        ticketPrice: 50,
        seatsAvailable: 100,
      });

    const id = created.body.event.id;
    const newDate = futureIso(25);
    const updated = await request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        venue: 'Grand Arena',
        category: 'sports',
        dateTime: newDate,
        seatsAvailable: 250,
      });

    expect(updated.status).toBe(200);
    expect(updated.body.event).toMatchObject({
      venue: 'Grand Arena',
      category: 'sports',
      seatsAvailable: 250,
    });

    const invalidUpdate = await request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ ticketPrice: -5 });
    expect(invalidUpdate.status).toBe(400);
  });

  it('rejects unauthenticated booking requests and returns empty array for user with no bookings', async () => {
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
    expect((await request(app).post('/api/events/id/book').send({ tickets: 1 })).status).toBe(401);
    expect((await request(app).post('/api/bookings/id/cancel')).status).toBe(401);

    const user = await createAuthenticatedUser(app, { role: 'USER' });
    const emptyRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${user.token}`);
    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body.bookings).toEqual([]);
  });
});
