import { Router } from 'express';
import { fileController } from '../controllers/fileController.js';
import { authMiddleware } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { fileUploadInitSchema, fileUploadCompleteSchema, updateFileSchema } from '../validators/schemas.js';

const router = Router();

router.use(authMiddleware);

router.post('/init', validateRequest(fileUploadInitSchema), (req, res) => fileController.initiateUpload(req, res));
router.post('/complete', validateRequest(fileUploadCompleteSchema), (req, res) => fileController.completeUpload(req, res));
router.get('/trash', (req, res) => fileController.getTrash(req, res));
router.get('/:id', (req, res) => fileController.getFile(req, res));
router.get('/:id/versions', (req, res) => fileController.getFileVersions(req, res));
router.patch('/:id', validateRequest(updateFileSchema), (req, res) => fileController.updateFile(req, res));
router.delete('/:id', (req, res) => fileController.deleteFile(req, res));
router.post('/:id/restore', (req, res) => fileController.restoreFile(req, res));

export default router;
