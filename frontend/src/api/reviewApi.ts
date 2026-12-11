import { api } from './client';
import type { MyReview, Review, ReviewInput } from '../types';

/** GET /api/movies/:movieId/reviews (public) */
export async function fetchMovieReviews(movieId: string): Promise<Review[]> {
  const { data } = await api.get<{ reviews: Review[] }>(`/movies/${movieId}/reviews`);
  return data.reviews;
}

/** POST /api/movies/:movieId/reviews (logged in) */
export async function createReview(movieId: string, input: ReviewInput): Promise<Review> {
  const { data } = await api.post<{ review: Review }>(`/movies/${movieId}/reviews`, input);
  return data.review;
}

/** PUT /api/reviews/:id (author) */
export async function updateReview(reviewId: string, input: ReviewInput): Promise<Review> {
  const { data } = await api.put<{ review: Review }>(`/reviews/${reviewId}`, input);
  return data.review;
}

/** DELETE /api/reviews/:id (author or admin) */
export async function deleteReview(reviewId: string): Promise<void> {
  await api.delete(`/reviews/${reviewId}`);
}

/** GET /api/reviews/me (logged in) */
export async function fetchMyReviews(): Promise<MyReview[]> {
  const { data } = await api.get<{ reviews: MyReview[] }>('/reviews/me');
  return data.reviews;
}
