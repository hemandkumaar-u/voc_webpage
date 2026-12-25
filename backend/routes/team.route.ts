import { Router } from 'express';
import {
  createTeamMember,
  createTeamMemberSchema,
  deleteTeamMember,
  listTeamMembers,
  updateTeamMember,
  updateTeamMemberSchema,
} from '../controllers/team.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { roleMiddleware } from '../middleware/role.middleware';
import { uploadSingleImage } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

router.get('/', listTeamMembers);

router.use(authMiddleware, roleMiddleware('admin'));
router.post('/', uploadSingleImage, validate(createTeamMemberSchema), createTeamMember);
router.patch('/:id', uploadSingleImage, validate(updateTeamMemberSchema), updateTeamMember);
router.delete('/:id', deleteTeamMember);

export default router;
