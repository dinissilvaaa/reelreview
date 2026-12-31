import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app';
import { Movie } from '../src/models/Movie';
import { createTestMovie, createUserWithToken, useTestDatabase } from './helpers';

useTestDatabase();

describe('POST /api/movies/:movieId/reviews', () => {
  it('creates a review and updates the movie average (201)', async () => {
    const movie = await createTestMovie();
    const alice = await createUserWithToken();
    const bob = await createUserWithToken();

    const res = await request(app).post(`/api/movies/${movie._id}/reviews`).set('Authorization', alice.authHeader).send({ rating: 5, comment: 'Loved it' });
    await request(app).post(`/api/movies/${movie._id}/reviews`).set('Authorization', bob.authHeader).send({ rating: 4 });

    expect(res.status).toBe(201);
    expect(res.body.review.user.username).toBe(alice.user.username);
    const updated = await Movie.findById(movie._id);
    expect(updated?.averageRating).toBe(4.5);
    expect(updated?.reviewCount).toBe(2);
  });

  it('allows only one review per user per movie (409)', async () => {
    const movie = await createTestMovie();
    const { authHeader } = await createUserWithToken();
    await request(app).post(`/api/movies/${movie._id}/reviews`).set('Authorization', authHeader).send({ rating: 3 });
    const res = await request(app).post(`/api/movies/${movie._id}/reviews`).set('Authorization', authHeader).send({ rating: 4 });
    expect(res.status).toBe(409);
  });

  it('validates the rating (400) and requires login (401)', async () => {
    const movie = await createTestMovie();
    const { authHeader } = await createUserWithToken();
    expect((await request(app).post(`/api/movies/${movie._id}/reviews`).set('Authorization', authHeader).send({ rating: 6 })).status).toBe(400);
    expect((await request(app).post(`/api/movies/${movie._id}/reviews`).send({ rating: 4 })).status).toBe(401);
  });

  it('returns 404 when the movie does not exist', async () => {
    const { authHeader } = await createUserWithToken();
    const res = await request(app).post('/api/movies/64b7f9f9f9f9f9f9f9f9f9f9/reviews').set('Authorization', authHeader).send({ rating: 4 });
    expect(res.status).toBe(404);
  });
});

describe('GET reviews', () => {
  it('lists the reviews of a movie publicly (200)', async () => {
    const movie = await createTestMovie();
    const { authHeader } = await createUserWithToken();
    await request(app).post(`/api/movies/${movie._id}/reviews`).set('Authorization', authHeader).send({ rating: 2 });
    const res = await request(app).get(`/api/movies/${movie._id}/reviews`);
    expect(res.status).toBe(200);
    expect(res.body.reviews).toHaveLength(1);
  });

  it('lists only my own reviews on /api/reviews/me (200)', async () => {
    const movie = await createTestMovie();
    const me = await createUserWithToken();
    const other = await createUserWithToken();
    await request(app).post(`/api/movies/${movie._id}/reviews`).set('Authorization', me.authHeader).send({ rating: 5 });
    await request(app).post(`/api/movies/${movie._id}/reviews`).set('Authorization', other.authHeader).send({ rating: 1 });
    const res = await request(app).get('/api/reviews/me').set('Authorization', me.authHeader);
    expect(res.body.reviews).toHaveLength(1);
    expect(res.body.reviews[0].movie.title).toBe('Test Movie');
  });
});

describe('PUT and DELETE /api/reviews/:id', () => {
  it('lets the author edit and recalculates the average (200)', async () => {
    const movie = await createTestMovie();
    const author = await createUserWithToken();
    const created = await request(app).post(`/api/movies/${movie._id}/reviews`).set('Authorization', author.authHeader).send({ rating: 2 });
    const res = await request(app).put(`/api/reviews/${created.body.review._id}`).set('Authorization', author.authHeader).send({ rating: 5, comment: 'Changed my mind' });
    expect(res.status).toBe(200);
    expect((await Movie.findById(movie._id))?.averageRating).toBe(5);
  });

  it('forbids editing someone else\'s review (403)', async () => {
    const movie = await createTestMovie();
    const author = await createUserWithToken();
    const intruder = await createUserWithToken();
    const created = await request(app).post(`/api/movies/${movie._id}/reviews`).set('Authorization', author.authHeader).send({ rating: 2 });
    const res = await request(app).put(`/api/reviews/${created.body.review._id}`).set('Authorization', intruder.authHeader).send({ rating: 1 });
    expect(res.status).toBe(403);
  });

  it('does not let an admin edit someone else\'s review (403)', async () => {
    const movie = await createTestMovie();
    const author = await createUserWithToken();
    const admin = await createUserWithToken('admin');
    const created = await request(app).post(`/api/movies/${movie._id}/reviews`).set('Authorization', author.authHeader).send({ rating: 2 });
    const res = await request(app).put(`/api/reviews/${created.body.review._id}`).set('Authorization', admin.authHeader).send({ comment: 'Edited by an admin' });
    expect(res.status).toBe(403);
  });

  it('forbids a user from deleting someone else\'s review (403)', async () => {
    const movie = await createTestMovie();
    const author = await createUserWithToken();
    const intruder = await createUserWithToken();
    const created = await request(app).post(`/api/movies/${movie._id}/reviews`).set('Authorization', author.authHeader).send({ rating: 2 });
    const res = await request(app).delete(`/api/reviews/${created.body.review._id}`).set('Authorization', intruder.authHeader);
    expect(res.status).toBe(403);
  });

  it('lets an admin delete any review and resets the rating (200)', async () => {
    const movie = await createTestMovie();
    const author = await createUserWithToken();
    const admin = await createUserWithToken('admin');
    const created = await request(app).post(`/api/movies/${movie._id}/reviews`).set('Authorization', author.authHeader).send({ rating: 1 });
    const res = await request(app).delete(`/api/reviews/${created.body.review._id}`).set('Authorization', admin.authHeader);
    expect(res.status).toBe(200);
    const updated = await Movie.findById(movie._id);
    expect(updated?.reviewCount).toBe(0);
    expect(updated?.averageRating).toBe(0);
  });
});
