import { Router } from 'express';
import { ProjectController } from '../controllers/projectController.js';
import { FeedbackController } from '../controllers/feedbackController.js';
import { validateBody } from '../middleware/validate.js';
import { requireUser } from '../middleware/auth.js';
import { createProjectSchema } from '../validation/schemas.js';

const router = Router();

// Projects
router.post('/', requireUser, validateBody(createProjectSchema), ProjectController.create);
router.get('/', ProjectController.list);
router.get('/:id', ProjectController.get);

// Feedback (Admin View)
router.get('/:projectId/feedback', FeedbackController.listByProject);

export default router;
