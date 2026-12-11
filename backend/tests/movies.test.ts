import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app';
import { Review } from '../src/models/Review';
import { createTestMovie, createUserWithToken, useTestDatabase } from './helpers';

useTestDatabase();

const newMovie = {
  title: 'Arrival',
  description: 'A linguist works with the military to communicate with alien visitors.',
  director: 'Denis Villeneuve',
  releaseYear: 2016,
  durationMinutes: 116,
  genres: ['Sci-Fi', 'Drama'],
};

describe('GET /api/movies (browse, search, filter)', () => {
  it('returns a paginated list (200)', async () => {
    await Promise.all([createTestMovie({ title: 'A' }), createTestMovie({ title: 'B' }), createTestMovie({ title: 'C' })]);
    const res = await request(app).get('/api/movies?limit=2&page=1&sort=title');
    expect(res.status).toBe(200);
    expect(res.body.movies.map((movie: { title: string }) => movie.title)).toEqual(['A', 'B']);
    expect(res.body).toMatchObject({ page: 1, limit: 2, total: 3, totalPages: 2 });
  });

  it('filters by genre', async () => {
    await createTestMovie({ title: 'Funny', genres: ['Comedy'] });
    await createTestMovie({ title: 'Scary', genres: ['Horror'] });
    const res = await request(app).get('/api/movies?genre=Horror');
    expect(res.body.movies).toHaveLength(1);
    expect(res.body.movies[0].title).toBe('Scary');
  });

  it('searches title and director case-insensitively', async () => {
    await createTestMovie({ title: 'Inception', director: 'Christopher Nolan' });
    await createTestMovie({ title: 'Up', director: 'Pete Docter' });
    const byTitle = await request(app).get('/api/movies?search=incep');
    const byDirector = await request(app).get('/api/movies?search=NOLAN');
    expect(byTitle.body.total).toBe(1);
    expect(byDirector.body.total).toBe(1);
  });

  it('treats special characters in the search as plain text', async () => {
    await createTestMovie({ title: 'Normal' });
    const res = await request(app).get('/api/movies?search=.*');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
  });

  it('rejects an unknown genre or sort (400)', async () => {
    expect((await request(app).get('/api/movies?genre=Cooking')).status).toBe(400);
    expect((await request(app).get('/api/movies?sort=random')).status).toBe(400);
  });

  it('lists the available genres (200)', async () => {
    const res = await request(app).get('/api/movies/genres');
    expect(res.status).toBe(200);
    expect(res.body.genres).toContain('Sci-Fi');
  });
});

describe('GET /api/movies/:id', () => {
  it('returns one movie (200)', async () => {
    const movie = await createTestMovie();
    const res = await request(app).get(`/api/movies/${movie._id}`);
    expect(res.status).toBe(200);
    expect(res.body.movie.title).toBe('Test Movie');
  });

  it('returns 400 for a malformed id and 404 for a missing movie', async () => {
    expect((await request(app).get('/api/movies/abc')).status).toBe(400);
    expect((await request(app).get('/api/movies/64b7f9f9f9f9f9f9f9f9f9f9')).status).toBe(404);
  });
});

describe('POST /api/movies (admin only)', () => {
  it('lets an admin create a movie (201)', async () => {
    const { authHeader } = await createUserWithToken('admin');
    const res = await request(app).post('/api/movies').set('Authorization', authHeader).send(newMovie);
    expect(res.status).toBe(201);
    expect(res.body.movie).toMatchObject({ title: 'Arrival', averageRating: 0, reviewCount: 0 });
  });

  it('accepts multipart/form-data like the admin panel sends', async () => {
    const { authHeader } = await createUserWithToken('admin');
    const res = await request(app)
      .post('/api/movies')
      .set('Authorization', authHeader)
      .field('title', 'Arrival')
      .field('description', newMovie.description)
      .field('director', newMovie.director)
      .field('releaseYear', '2016')
      .field('genres', 'Sci-Fi,Drama');
    expect(res.status).toBe(201);
    expect(res.body.movie.genres).toEqual(['Sci-Fi', 'Drama']);
  });

  it('rejects normal users (403) and anonymous users (401)', async () => {
    const { authHeader } = await createUserWithToken('user');
    expect((await request(app).post('/api/movies').set('Authorization', authHeader).send(newMovie)).status).toBe(403);
    expect((await request(app).post('/api/movies').send(newMovie)).status).toBe(401);
  });

  it('rejects invalid data (400)', async () => {
    const { authHeader } = await createUserWithToken('admin');
    const res = await request(app).post('/api/movies').set('Authorization', authHeader).send({ title: '' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toContain('Title is required');
  });
});

describe('PUT /api/movies/:id and DELETE /api/movies/:id (admin only)', () => {
  it('updates only the fields that are sent (200)', async () => {
    const { authHeader } = await createUserWithToken('admin');
    const movie = await createTestMovie();
    const res = await request(app).put(`/api/movies/${movie._id}`).set('Authorization', authHeader).send({ title: 'Renamed' });
    expect(res.status).toBe(200);
    expect(res.body.movie).toMatchObject({ title: 'Renamed', director: 'Test Director' });
  });

  it('deletes a movie together with its reviews (200)', async () => {
    const { authHeader } = await createUserWithToken('admin');
    const { user } = await createUserWithToken('user');
    const movie = await createTestMovie();
    await Review.create({ movie: movie._id, user: user._id, rating: 5 });

    const res = await request(app).delete(`/api/movies/${movie._id}`).set('Authorization', authHeader);
    expect(res.status).toBe(200);
    expect((await request(app).get(`/api/movies/${movie._id}`)).status).toBe(404);
    expect(await Review.countDocuments({ movie: movie._id })).toBe(0);
  });
});

describe('Unknown routes', () => {
  it('returns 404 JSON for an unknown endpoint', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.message).toContain('Route not found');
  });
});
