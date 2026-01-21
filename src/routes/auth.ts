import { Router } from 'express';
import { authController } from '../controllers/authController.js';
import { authMiddleware } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { registerSchema, loginSchema } from '../validators/schemas.js';

const router = Router();

router.post('/register', validateRequest(registerSchema), (req, res) => authController.register(req, res));
router.post('/login', validateRequest(loginSchema), (req, res) => authController.login(req, res));
router.post('/logout', authMiddleware, (req, res) => authController.logout(req, res));
router.get('/me', authMiddleware, (req, res) => authController.getMe(req, res));
router.post('/refresh', (req, res) => authController.refreshToken(req, res));

export default router;
