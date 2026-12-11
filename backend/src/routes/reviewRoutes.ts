import { Router } from 'express';
import { deleteReview, getMyReviews, updateReview } from '../controllers/reviewController';
import { protect } from '../middleware/auth';
import { validateObjectId } from '../middleware/validateObjectId';

const router = Router();

router.use(protect);

router.get('/me', getMyReviews);
router.put('/:id', validateObjectId('id'), updateReview);
router.delete('/:id', validateObjectId('id'), deleteReview);

export default router;
