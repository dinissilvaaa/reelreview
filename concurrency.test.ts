import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../src/app';
import { Movie } from '../src/models/Movie';
import { Review } from '../src/models/Review';
import { createTestMovie, createUserWithToken, useTestDatabase } from './helpers';

useTestDatabase();
afterEach(() => vi.restoreAllMocks());

type TestUser = Awaited<ReturnType<typeof createUserWithToken>>;

function postReview(movieId: unknown, user: TestUser, rating: number) {
  return request(app).post(`/api/movies/${movieId}/reviews`).set('Authorization', user.authHeader).send({ rating });
}

/** The saved average and count must match the reviews that are really in the database. */
async function expectConsistentRating(movieId: unknown): Promise<void> {
  const ratings = (await Review.find({ movie: String(movieId) })).map((review) => review.rating);
  const sum = ratings.reduce((total, rating) => total + rating, 0);
  const movie = await Movie.findById(movieId);
  expect(movie?.reviewCount).toBe(ratings.length);
  expect(movie?.averageRating).toBe(ratings.length ? Math.round((sum / ratings.length) * 10) / 10 : 0);
}

describe('average rating with concurrent reviews', () => {
  it('does not save an outdated result when another review arrives during the calculation', async () => {
    const movie = await createTestMovie();
    const slow = await createUserWithToken();
    const fast = await createUserWithToken();

    // The first calculation reads the reviews and then waits until the second review is completely finished
    const realAggregate = Review.aggregate.bind(Review);
    let secondReviewDone: Promise<unknown> | undefined;
    vi.spyOn(Review, 'aggregate').mockImplementationOnce((async (pipeline: never) => {
      const outdated = await realAggregate(pipeline);
      secondReviewDone = postReview(movie._id, fast, 1).then((res) => expect(res.status).toBe(201));
      await secondReviewDone;
      return outdated;
    }) as never);

    expect((await postReview(movie._id, slow, 5)).status).toBe(201);
    expect(secondReviewDone).toBeDefined();
    const updated = await Movie.findById(movie._id);
    expect(updated?.reviewCount).toBe(2);
    expect(updated?.averageRating).toBe(3);
  });

  it('stays correct when many reviews are added, edited and deleted at the same time', async () => {
    const movie = await createTestMovie();
    const users = await Promise.all(Array.from({ length: 20 }, () => createUserWithToken()));

    const created = await Promise.all(users.map((user, index) => postReview(movie._id, user, (index % 5) + 1)));
    expect(created.every((res) => res.status === 201)).toBe(true);
    await expectConsistentRating(movie._id);

    const late = await Promise.all(Array.from({ length: 5 }, () => createUserWithToken()));
    const responses = await Promise.all([
      ...late.map((user) => postReview(movie._id, user, 5)),
      ...users.slice(0, 10).map((user, index) =>
        request(app).put(`/api/reviews/${created[index]?.body.review._id}`).set('Authorization', user.authHeader).send({ rating: 1 }),
      ),
      ...users.slice(10).map((user, index) =>
        request(app).delete(`/api/reviews/${created[index + 10]?.body.review._id}`).set('Authorization', user.authHeader),
      ),
    ]);
    expect(responses.every((res) => res.status < 300)).toBe(true);
    expect(await Review.countDocuments({ movie: movie._id })).toBe(15);
    await expectConsistentRating(movie._id);
  });

  it('deletes a review only once when two requests arrive together (200 and 404)', async () => {
    const movie = await createTestMovie();
    const author = await createUserWithToken();
    const { body } = await postReview(movie._id, author, 4);
    const remove = () => request(app).delete(`/api/reviews/${body.review._id}`).set('Authorization', author.authHeader);
    const statuses = (await Promise.all([remove(), remove()])).map((res) => res.status).sort();
    expect(statuses).toEqual([200, 404]);
    await expectConsistentRating(movie._id);
  });

  it('does not leave a review behind when the movie is deleted at the same time (404)', async () => {
    const movie = await createTestMovie();
    const author = await createUserWithToken();
    const realCreate = Review.create.bind(Review) as (doc: unknown) => Promise<unknown>;
    vi.spyOn(Review, 'create').mockImplementationOnce((async (doc: unknown) => {
      const review = await realCreate(doc);
      await Movie.deleteOne({ _id: movie._id });
      return review;
    }) as never);
    expect((await postReview(movie._id, author, 4)).status).toBe(404);
    expect(await Review.countDocuments()).toBe(0);
  });

  it('does not send the internal version number to the client', async () => {
    const movie = await createTestMovie();
    await postReview(movie._id, await createUserWithToken(), 4);
    const res = await request(app).get(`/api/movies/${movie._id}`);
    expect(res.body.movie.averageRating).toBe(4);
    expect(res.body.movie.ratingVersion).toBeUndefined();
  });
});
