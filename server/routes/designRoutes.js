import express from 'express';
import {
    createDesign,
    getUserDesigns,
    getDesignById,
    updateDesign,
    deleteDesign,
} from '../controllers/designController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // All design routes are protected

router.route('/').get(getUserDesigns).post(createDesign);
router.route('/:id').get(getDesignById).put(updateDesign).delete(deleteDesign);

export default router;
