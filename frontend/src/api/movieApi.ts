import { api } from './client';
import type { Movie, MovieFormValues, MoviePage, MovieQuery } from '../types';

/** GET /api/movies?search=&genre=&sort=&page=&limit= */
export async function fetchMovies(query: MovieQuery): Promise<MoviePage> {
  const { data } = await api.get<MoviePage>('/movies', { params: query });
  return data;
}

/** GET /api/movies/:id */
export async function fetchMovie(id: string): Promise<Movie> {
  const { data } = await api.get<{ movie: Movie }>(`/movies/${id}`);
  return data.movie;
}

/** GET /api/movies/genres */
export async function fetchGenres(): Promise<string[]> {
  const { data } = await api.get<{ genres: string[] }>('/movies/genres');
  return data.genres;
}

/**
 * Converts the admin form values into multipart/form-data so a poster
 * image file can be uploaded together with the text fields.
 */
function toFormData(values: MovieFormValues): FormData {
  const form = new FormData();
  form.append('title', values.title.trim());
  form.append('description', values.description.trim());
  form.append('director', values.director.trim());
  form.append('releaseYear', values.releaseYear.trim());
  form.append('durationMinutes', values.durationMinutes.trim());
  form.append('genres', values.genres.join(','));
  if (values.posterFile) form.append('poster', values.posterFile);
  else form.append('posterUrl', values.posterUrl.trim());
  return form;
}

/** POST /api/movies (admin) */
export async function createMovie(values: MovieFormValues): Promise<Movie> {
  const { data } = await api.post<{ movie: Movie }>('/movies', toFormData(values));
  return data.movie;
}

/** PUT /api/movies/:id (admin) */
export async function updateMovie(id: string, values: MovieFormValues): Promise<Movie> {
  const { data } = await api.put<{ movie: Movie }>(`/movies/${id}`, toFormData(values));
  return data.movie;
}

/** DELETE /api/movies/:id (admin) */
export async function deleteMovie(id: string): Promise<void> {
  await api.delete(`/movies/${id}`);
}
