import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { createMovie, deleteMovie, fetchGenres, fetchMovies, updateMovie } from '../../api/movieApi';
import { getErrorMessage } from '../../api/client';
import { MovieForm } from './MovieForm';
import { Poster } from '../Poster';
import { Pagination } from '../Pagination';
import { Spinner } from '../Spinner';
import { Alert } from '../Alert';
import { formatRating } from '../../utils/format';
import type { Movie, MovieFormValues, MoviePage } from '../../types';

const PAGE_SIZE = 10;

// Which form is open: none, "create" or "edit <movie>"
type EditorState = null | { mode: 'create' } | { mode: 'edit'; movie: Movie };

export function AdminMoviesTab() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [reloadCount, setReloadCount] = useState(0);
  const [genres, setGenres] = useState<string[]>([]);
  const [editor, setEditor] = useState<EditorState>(null);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [state, setState] = useState<{ key: string; data: MoviePage | null; error: string }>({ key: '', data: null, error: '' });

  const requestKey = `${page}|${search}|${reloadCount}`;
  const loading = state.key !== requestKey;

  useEffect(() => {
    let ignore = false;
    fetchGenres()
      .then((list) => {
        if (!ignore) setGenres(list);
      })
      .catch(() => undefined);
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    fetchMovies({ page, search: search || undefined, sort: 'title', limit: PAGE_SIZE })
      .then((data) => {
        if (!ignore) setState({ key: requestKey, data, error: '' });
      })
      .catch((error: unknown) => {
        if (!ignore) setState({ key: requestKey, data: null, error: getErrorMessage(error) });
      });
    return () => {
      ignore = true;
    };
  }, [requestKey, page, search]);

  const reload = () => setReloadCount((count) => count + 1);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  // Save from the form (create or update). Errors are displayed by MovieForm.
  const handleSave = async (values: MovieFormValues) => {
    if (editor?.mode === 'edit') {
      const saved = await updateMovie(editor.movie._id, values);
      setNotice(`"${saved.title}" was updated.`);
    } else {
      const saved = await createMovie(values);
      setNotice(`"${saved.title}" was added to the catalogue.`);
    }
    setEditor(null);
    reload();
  };

  const handleDelete = async (movie: Movie) => {
    if (!window.confirm(`Delete "${movie.title}" and all of its reviews? This cannot be undone.`)) return;
    setActionError('');
    try {
      await deleteMovie(movie._id);
      setNotice(`"${movie.title}" was deleted.`);
      if (state.data?.movies.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearch} className="flex gap-2" role="search">
          <label htmlFor="admin-search" className="sr-only">
            Search movies
          </label>
          <input id="admin-search" type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search movies..." className="input" />
          <button type="submit" className="btn btn-secondary">
            Search
          </button>
        </form>
        <button type="button" className="btn btn-primary" onClick={() => setEditor({ mode: 'create' })} disabled={editor !== null}>
          + Add movie
        </button>
      </div>

      {notice && (
        <Alert type="success" onClose={() => setNotice('')}>
          {notice}
        </Alert>
      )}
      {actionError && (
        <Alert type="error" onClose={() => setActionError('')}>
          {actionError}
        </Alert>
      )}

      {editor && (
        <MovieForm
          key={editor.mode === 'edit' ? editor.movie._id : 'new'}
          genres={genres}
          movie={editor.mode === 'edit' ? editor.movie : undefined}
          onSubmit={handleSave}
          onCancel={() => setEditor(null)}
        />
      )}

      {!loading && state.error && <Alert type="error">{state.error}</Alert>}
      {loading && !state.data && <Spinner label="Loading movies..." />}
      {state.data && (
        <div className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-900 text-xs text-slate-400 uppercase">
                <tr>
                  <th className="px-4 py-3">Movie</th>
                  <th className="px-4 py-3">Genres</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {state.data.movies.map((movie) => (
                  <tr key={movie._id} className="hover:bg-slate-900/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 shrink-0 overflow-hidden rounded">
                          <Poster title={movie.title} posterUrl={movie.posterUrl} compact />
                        </div>
                        <div>
                          <Link to={`/movies/${movie._id}`} className="font-semibold text-white hover:text-amber-300">
                            {movie.title}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {movie.releaseYear} · {movie.director}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-400">{movie.genres.join(', ')}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-300">
                      {movie.reviewCount > 0 ? `★ ${formatRating(movie.averageRating)} (${movie.reviewCount})` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button type="button" className="btn btn-secondary px-3 py-1" onClick={() => setEditor({ mode: 'edit', movie })}>
                          Edit
                        </button>
                        <button type="button" className="btn btn-danger px-3 py-1" onClick={() => void handleDelete(movie)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {state.data.movies.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-slate-400">
                      No movies found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination page={state.data.page} totalPages={state.data.totalPages} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
