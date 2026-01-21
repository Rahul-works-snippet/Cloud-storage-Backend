import { Router } from 'express';
import { shareController } from '../controllers/shareController.js';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { createShareSchema, createLinkShareSchema } from '../validators/schemas.js';

const router = Router();

// User shares
router.post('/', authMiddleware, validateRequest(createShareSchema), (req, res) => shareController.grantShare(req, res));
router.get('/:resourceType/:resourceId', authMiddleware, (req, res) => shareController.getShares(req, res));
router.delete('/:shareId', authMiddleware, (req, res) => shareController.revokeShare(req, res));

// Public link shares
router.post('/links', authMiddleware, validateRequest(createLinkShareSchema), (req, res) => shareController.createLinkShare(req, res));
router.get('/links/:token', optionalAuthMiddleware, (req, res) => shareController.resolveLinkShare(req, res));
router.delete('/links/:linkShareId', authMiddleware, (req, res) => shareController.deleteLinkShare(req, res));

export default router;
