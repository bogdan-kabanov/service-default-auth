import { Router } from 'express';
import { authController } from './auth.controller';
import { validate } from '../../middleware';
import { registerSchema, loginSchema } from './dto';
import { asyncHandler } from '../../common/asyncHandler';

const router = Router();

router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(authController.register.bind(authController)),
);

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(authController.login.bind(authController)),
);

export { router as authRouter };
