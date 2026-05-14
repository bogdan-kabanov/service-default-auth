import { Router } from 'express';
import { userController } from './user.controller';
import { authenticate, authorize } from '../../middleware';
import { asyncHandler } from '../../common/asyncHandler';

const router = Router();

/**
 * GET /api/users
 * Получение списка пользователей (только admin)
 */
router.get(
  '/',
  authenticate,
  authorize('admin'),
  asyncHandler(userController.getAll.bind(userController)),
);

/**
 * GET /api/users/:id
 * Получение пользователя по ID (admin или сам пользователь)
 */
router.get(
  '/:id',
  authenticate,
  asyncHandler(userController.getById.bind(userController)),
);

/**
 * PATCH /api/users/:id/block
 * Блокировка пользователя (admin или сам пользователь)
 */
router.patch(
  '/:id/block',
  authenticate,
  asyncHandler(userController.block.bind(userController)),
);

export { router as userRouter };
