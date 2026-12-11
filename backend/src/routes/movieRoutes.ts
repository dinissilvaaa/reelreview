import { Router } from 'express';
import {
  createMovie,
  deleteMovie,
  getGenres,
  getMovieById,
  getMovies,
  updateMovie,
} from '../controllers/movieController';
import { createReview, getMovieReviews } from '../controllers/reviewController';
import { adminOnly, protect } from '../middleware/auth';
import { uploadPoster } from '../middleware/upload';
import { validateObjectId } from '../middleware/validateObjectId';

const router = Router();

router.get('/', getMovies);
router.get('/genres', getGenres);
router.get('/:id', validateObjectId('id'), getMovieById);

router.get('/:movieId/reviews', validateObjectId('movieId'), getMovieReviews);
router.post('/:movieId/reviews', protect, validateObjectId('movieId'), createReview);

router.post('/', protect, adminOnly, uploadPoster, createMovie);
router.put('/:id', protect, adminOnly, validateObjectId('id'), uploadPoster, updateMovie);
router.delete('/:id', protect, adminOnly, validateObjectId('id'), deleteMovie);

export default router;
