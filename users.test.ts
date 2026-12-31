import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app';
import { Movie } from '../src/models/Movie';
import { Review } from '../src/models/Review';
import { User } from '../src/models/User';
import { createTestMovie, createUserWithToken, useTestDatabase } from './helpers';

useTestDatabase();

describe('GET /api/users', () => {
  it('is forbidden for normal users (403)', async () => {
    const { authHeader } = await createUserWithToken('user');
    expect((await request(app).get('/api/users').set('Authorization', authHeader)).status).toBe(403);
  });

  it('lists users with their review counts for admins (200)', async () => {
    const admin = await createUserWithToken('admin');
    const res = await request(app).get('/api/users').set('Authorization', admin.authHeader);
    expect(res.status).toBe(200);
    expect(res.body.users[0]).toMatchObject({ role: 'admin', reviewCount: 0 });
    expect(res.body.users[0].password).toBeUndefined();
  });
});

describe('PATCH /api/users/:id/role', () => {
  it('promotes a user to admin (200)', async () => {
    const admin = await createUserWithToken('admin');
    const target = await createUserWithToken('user');
    const res = await request(app).patch(`/api/users/${target.user._id}/role`).set('Authorization', admin.authHeader).send({ role: 'admin' });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('admin');
  });

  it('rejects invalid roles and changing your own role (400)', async () => {
    const admin = await createUserWithToken('admin');
    const target = await createUserWithToken('user');
    expect((await request(app).patch(`/api/users/${target.user._id}/role`).set('Authorization', admin.authHeader).send({ role: 'king' })).status).toBe(400);
    expect((await request(app).patch(`/api/users/${admin.user._id}/role`).set('Authorization', admin.authHeader).send({ role: 'user' })).status).toBe(400);
  });
});

describe('self-protection of administrators', () => {
  it('cannot be bypassed by writing the id in upper case (400)', async () => {
    const admin = await createUserWithToken('admin');
    const id = admin.user._id.toString().toUpperCase();
    expect(id).not.toBe(admin.user._id.toString());

    const role = await request(app).patch(`/api/users/${id}/role`).set('Authorization', admin.authHeader).send({ role: 'user' });
    const remove = await request(app).delete(`/api/users/${id}`).set('Authorization', admin.authHeader);
    expect([role.status, remove.status]).toEqual([400, 400]);
    expect((await User.findById(admin.user._id))?.role).toBe('admin');
  });

  it('still lets an admin manage another admin, whatever the case of the id (200)', async () => {
    const admin = await createUserWithToken('admin');
    const other = await createUserWithToken('admin');
    const id = other.user._id.toString().toUpperCase();
    expect((await request(app).patch(`/api/users/${id}/role`).set('Authorization', admin.authHeader).send({ role: 'user' })).status).toBe(200);
    expect((await request(app).delete(`/api/users/${id}`).set('Authorization', admin.authHeader)).status).toBe(200);
  });
});

describe('DELETE /api/users/:id', () => {
  it('deletes the user, their reviews and fixes the ratings (200)', async () => {
    const admin = await createUserWithToken('admin');
    const target = await createUserWithToken('user');
    const movie = await createTestMovie();
    await request(app).post(`/api/movies/${movie._id}/reviews`).set('Authorization', target.authHeader).send({ rating: 5 });

    const res = await request(app).delete(`/api/users/${target.user._id}`).set('Authorization', admin.authHeader);
    expect(res.status).toBe(200);
    expect(await Review.countDocuments({ user: target.user._id })).toBe(0);
    expect((await Movie.findById(movie._id))?.reviewCount).toBe(0);
  });

  it('does not let an admin delete their own account (400)', async () => {
    const admin = await createUserWithToken('admin');
    expect((await request(app).delete(`/api/users/${admin.user._id}`).set('Authorization', admin.authHeader)).status).toBe(400);
  });
});
