import { Router } from 'express';
import { deleteUser, getUsers, updateUserRole } from '../controllers/userController';
import { adminOnly, protect } from '../middleware/auth';
import { validateObjectId } from '../middleware/validateObjectId';

const router = Router();

router.use(protect, adminOnly);

router.get('/', getUsers);
router.patch('/:id/role', validateObjectId('id'), updateUserRole);
router.delete('/:id', validateObjectId('id'), deleteUser);

export default router;
