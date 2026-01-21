import { Router } from 'express';
import { searchController } from '../controllers/searchController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/', (req, res) => searchController.search(req, res));
router.get('/recent', (req, res) => searchController.getRecent(req, res));
router.post('/stars', (req, res) => searchController.addStar(req, res));
router.delete('/stars', (req, res) => searchController.removeStar(req, res));
router.get('/stars', (req, res) => searchController.getStars(req, res));

export default router;
