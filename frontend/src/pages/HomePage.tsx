import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchGenres, fetchMovies } from '../api/movieApi';
import { getErrorMessage } from '../api/client';
import { MovieCard } from '../components/MovieCard';
import { MovieFilters } from '../components/MovieFilters';
import { Pagination } from '../components/Pagination';
import { Spinner } from '../components/Spinner';
import { Alert } from '../components/Alert';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { pluralize } from '../utils/format';
import type { MoviePage, SortOption } from '../types';

const PAGE_SIZE = 12;
const VALID_SORTS: SortOption[] = ['newest', 'rating', 'popular', 'year', 'title'];

// Result of the last request, tagged with the request it belongs to
interface MoviesState {
  key: string;
  data: MoviePage | null;
  error: string;
}

export function HomePage() {
  useDocumentTitle('Browse movies');

  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') ?? '';
  const genre = searchParams.get('genre') ?? '';
  const sortParam = searchParams.get('sort') as SortOption | null;
  const sort: SortOption = sortParam && VALID_SORTS.includes(sortParam) ? sortParam : 'newest';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [genres, setGenres] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<MoviesState>({ key: '', data: null, error: '' });

  const requestKey = `${search}|${genre}|${sort}|${page}|${attempt}`;
  const loading = state.key !== requestKey;

  useEffect(() => {
    let ignore = false;
    fetchGenres()
      .then((list) => {
        if (!ignore) setGenres(list);
      })
      .catch(() => undefined); // Not critical: the page still works without chips
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false; // Prevents an old, slow response from overwriting a newer one
    fetchMovies({ search: search || undefined, genre: genre || undefined, sort, page, limit: PAGE_SIZE })
      .then((data) => {
        if (!ignore) setState({ key: requestKey, data, error: '' });
      })
      .catch((error: unknown) => {
        if (!ignore) setState({ key: requestKey, data: null, error: getErrorMessage(error) });
      });
    return () => {
      ignore = true;
    };
  }, [requestKey, search, genre, sort, page]);

  const updateParams = (changes: Record<string, string>, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    if (resetPage) next.delete('page');
    setSearchParams(next);
  };

  const goToPage = (newPage: number) => {
    updateParams({ page: newPage > 1 ? String(newPage) : '' }, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasFilters = search !== '' || genre !== '';

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-amber-400/15 via-slate-900 to-slate-950 px-6 py-10 sm:px-10 sm:py-14">
        <p className="text-sm font-semibold tracking-widest text-amber-300 uppercase">Your movie diary</p>
        <h1 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
          Discover, rate &amp; review the movies you love.
        </h1>
        <p className="mt-4 max-w-xl text-slate-300">
          Browse the catalogue, filter by genre, read what other fans think and share your own opinion with a 1-5 star rating.
        </p>
      </section>

      {/* key resets the search box when the URL search changes */}
      <MovieFilters
        key={search}
        search={search}
        genre={genre}
        sort={sort}
        genres={genres}
        onSearch={(text) => updateParams({ search: text })}
        onGenreChange={(value) => updateParams({ genre: value })}
        onSortChange={(value) => updateParams({ sort: value === 'newest' ? '' : value })}
      />

      {!loading && state.error && (
        <Alert type="error">
          {state.error}{' '}
          <button type="button" className="font-semibold underline" onClick={() => setAttempt((count) => count + 1)}>
            Try again
          </button>
        </Alert>
      )}

      {loading && !state.data && <Spinner label="Loading movies..." />}

      {state.data && (
        <section aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
          <div className="mb-4 flex items-center justify-between text-sm text-slate-400">
            <p>{pluralize(state.data.total, 'movie')} found</p>
            {hasFilters && (
              <button type="button" className="text-amber-300 hover:underline" onClick={() => setSearchParams({})}>
                Clear filters
              </button>
            )}
          </div>

          {state.data.movies.length === 0 ? (
            <div className="card py-16 text-center">
              <p className="text-4xl" aria-hidden="true">🍿</p>
              <p className="mt-3 text-slate-300">No movies match your search.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {state.data.movies.map((movie) => (
                <MovieCard key={movie._id} movie={movie} />
              ))}
            </div>
          )}

          <Pagination page={state.data.page} totalPages={state.data.totalPages} onPageChange={goToPage} />
        </section>
      )}
    </div>
  );
}
