import { Request, Response } from 'express';
import { authService } from './auth.service';
import { toUserResponseDto } from '../user/dto';

export class AuthController {
  async register(req: Request, res: Response) {
    const { user, token } = await authService.register(req.body);
    res.status(201).json({
      success: true,
      data: {
        user: toUserResponseDto(user),
        token,
      },
    });
  }

  async login(req: Request, res: Response) {
    const { user, token } = await authService.login(req.body);
    res.status(200).json({
      success: true,
      data: {
        user: toUserResponseDto(user),
        token,
      },
    });
  }
}

export const authController = new AuthController();
