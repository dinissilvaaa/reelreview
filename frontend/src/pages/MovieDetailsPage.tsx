import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchMovie } from '../api/movieApi';
import { createReview, deleteReview, fetchMovieReviews, updateReview } from '../api/reviewApi';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Poster } from '../components/Poster';
import { StarRating } from '../components/StarRating';
import { RatingBreakdown } from '../components/RatingBreakdown';
import { ReviewForm } from '../components/ReviewForm';
import { ReviewItem } from '../components/ReviewItem';
import { Spinner } from '../components/Spinner';
import { Alert } from '../components/Alert';
import { formatDuration, formatRating, pluralize } from '../utils/format';
import type { Movie, Review, ReviewInput } from '../types';

// Data of the page, tagged with the movie id it belongs to
interface DetailsState {
  id: string;
  movie: Movie | null;
  reviews: Review[];
  error: string;
}

export function MovieDetailsPage() {
  const { id = '' } = useParams();
  const { user, isAdmin } = useAuth();
  const [state, setState] = useState<DetailsState>({ id: '', movie: null, reviews: [], error: '' });
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  useDocumentTitle(state.movie?.title ?? 'Movie');

  useEffect(() => {
    let ignore = false;
    Promise.all([fetchMovie(id), fetchMovieReviews(id)])
      .then(([movie, reviews]) => {
        if (!ignore) setState({ id, movie, reviews, error: '' });
      })
      .catch((error: unknown) => {
        if (!ignore) setState({ id, movie: null, reviews: [], error: getErrorMessage(error) });
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  const loading = state.id !== id;
  const myReview = user ? state.reviews.find((review) => review.user._id === user.id) : undefined;

  const reload = async () => {
    const [movie, reviews] = await Promise.all([fetchMovie(id), fetchMovieReviews(id)]);
    setState({ id, movie, reviews, error: '' });
  };

  const handleCreate = async (input: ReviewInput) => {
    await createReview(id, input);
    await reload();
    setNotice('Thanks! Your review has been published.');
  };

  const handleUpdate = async (input: ReviewInput) => {
    if (!myReview) return;
    await updateReview(myReview._id, input);
    await reload();
    setEditing(false);
    setNotice('Your review has been updated.');
  };

  const handleDelete = async (review: Review) => {
    if (!window.confirm('Delete this review? This cannot be undone.')) return;
    setActionError('');
    try {
      await deleteReview(review._id);
      await reload();
      setEditing(false);
      setNotice('The review has been deleted.');
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  };

  if (loading) return <Spinner label="Loading movie..." />;

  if (!state.movie) {
    return (
      <div className="space-y-4">
        <Alert type="error">{state.error || 'Movie not found.'}</Alert>
        <Link to="/" className="btn btn-secondary">
          ← Back to movies
        </Link>
      </div>
    );
  }

  const { movie, reviews } = state;

  return (
    <div className="space-y-12">
      <Link to="/" className="text-sm text-slate-400 hover:text-amber-300">
        ← Back to movies
      </Link>

      <section className="grid gap-8 md:grid-cols-[280px_1fr]">
        <div className="mx-auto w-56 md:w-full">
          <Poster title={movie.title} posterUrl={movie.posterUrl} className="rounded-2xl shadow-2xl shadow-black/50" />
        </div>

        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{movie.title}</h1>
            <p className="mt-2 text-slate-400">
              {movie.releaseYear}
              {movie.durationMinutes ? ` · ${formatDuration(movie.durationMinutes)}` : ''} · Directed by{' '}
              <span className="text-slate-200">{movie.director}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {movie.genres.map((genre) => (
              <Link key={genre} to={`/?genre=${encodeURIComponent(genre)}`} className="rounded-full border border-slate-700 px-3 py-1 text-sm text-slate-300 hover:border-amber-400 hover:text-amber-300">
                {genre}
              </Link>
            ))}
          </div>

          <div className="card grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
            <div className="text-center sm:pr-6">
              <p className="text-5xl font-extrabold text-amber-300">{movie.reviewCount > 0 ? formatRating(movie.averageRating) : '–'}</p>
              <StarRating value={movie.averageRating} size="md" />
              <p className="text-xs text-slate-400">{pluralize(movie.reviewCount, 'review')}</p>
            </div>
            <RatingBreakdown reviews={reviews} />
          </div>

          <div>
            <h2 className="mb-2 text-lg font-semibold text-white">Synopsis</h2>
            <p className="leading-relaxed text-slate-300">{movie.description}</p>
          </div>
        </div>
      </section>

      <section className="space-y-5" aria-labelledby="reviews-title">
        <h2 id="reviews-title" className="text-2xl font-bold text-white">
          Reviews <span className="text-slate-500">({reviews.length})</span>
        </h2>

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

        {!user && (
          <div className="card flex flex-wrap items-center justify-between gap-3">
            <p className="text-slate-300">Want to share your opinion?</p>
            <Link to="/login" state={{ from: `/movies/${movie._id}` }} className="btn btn-primary">
              Log in to write a review
            </Link>
          </div>
        )}
        {user && !myReview && <ReviewForm submitLabel="Publish review" onSubmit={handleCreate} />}
        {user && myReview && editing && (
          <ReviewForm
            initialRating={myReview.rating}
            initialComment={myReview.comment}
            submitLabel="Save changes"
            onSubmit={handleUpdate}
            onCancel={() => setEditing(false)}
          />
        )}

        {reviews.length === 0 ? (
          <p className="text-slate-400">No reviews yet. Be the first to review this movie!</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => {
              const isMine = review.user._id === user?.id;
              return (
                <ReviewItem
                  key={review._id}
                  review={review}
                  canEdit={isMine && !editing}
                  canDelete={isMine || isAdmin}
                  onEdit={() => setEditing(true)}
                  onDelete={() => void handleDelete(review)}
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
