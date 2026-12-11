export type UserRole = 'user' | 'admin';

// User returned by /api/auth/* (password is never sent)
export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AdminUser extends User {
  reviewCount: number;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Movie {
  _id: string;
  title: string;
  description: string;
  director: string;
  releaseYear: number;
  durationMinutes?: number | null;
  genres: string[];
  posterUrl: string;
  averageRating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export type SortOption = 'newest' | 'rating' | 'popular' | 'year' | 'title';

export interface MovieQuery {
  search?: string;
  genre?: string;
  sort?: SortOption;
  page?: number;
  limit?: number;
}

export interface MoviePage {
  movies: Movie[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ReviewAuthor {
  _id: string;
  username: string;
}

// A review as returned by GET /api/movies/:id/reviews
export interface Review {
  _id: string;
  movie: string;
  user: ReviewAuthor;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

// A review as returned by GET /api/reviews/me (movie populated instead of user)
export interface MyReview {
  _id: string;
  movie: Pick<Movie, '_id' | 'title' | 'posterUrl' | 'releaseYear' | 'genres'> | null;
  user: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewInput {
  rating: number;
  comment: string;
}

// Values of the admin "movie" form (inputs hold strings, so numbers are strings here)
export interface MovieFormValues {
  title: string;
  description: string;
  director: string;
  releaseYear: string;
  durationMinutes: string;
  genres: string[];
  posterUrl: string;
  posterFile: File | null;
}
