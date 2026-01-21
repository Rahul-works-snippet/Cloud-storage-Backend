import { Router } from 'express';
import { folderController } from '../controllers/folderController.js';
import { authMiddleware } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { createFolderSchema, updateFolderSchema } from '../validators/schemas.js';

const router = Router();

router.use(authMiddleware);

router.post('/', validateRequest(createFolderSchema), (req, res) => folderController.createFolder(req, res));
router.get('/root', (req, res) => folderController.getRootFolders(req, res));
router.get('/:id', (req, res) => folderController.getFolder(req, res));
router.patch('/:id', validateRequest(updateFolderSchema), (req, res) => folderController.updateFolder(req, res));
router.delete('/:id', (req, res) => folderController.deleteFolder(req, res));
router.get('/:id/breadcrumb', (req, res) => folderController.getBreadcrumb(req, res));

export default router;
