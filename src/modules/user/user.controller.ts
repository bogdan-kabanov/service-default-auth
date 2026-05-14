import { Request, Response } from 'express';
import { userService } from './user.service';
import { toUserResponseDto } from './dto';
import { AuthPayload } from '../../common/types';

export class UserController {
  async getById(req: Request, res: Response) {
    const user = await userService.getById(req.params.id, req.user as AuthPayload);
    res.status(200).json({
      success: true,
      data: toUserResponseDto(user),
    });
  }

  async getAll(req: Request, res: Response) {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);

    const result = await userService.getAll(page, limit);
    res.status(200).json({
      success: true,
      data: result.users.map(toUserResponseDto),
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: Math.ceil(result.total / result.limit),
      },
    });
  }

  async block(req: Request, res: Response) {
    const user = await userService.block(req.params.id, req.user as AuthPayload);
    res.status(200).json({
      success: true,
      data: toUserResponseDto(user),
      message: 'User has been blocked',
    });
  }
}

export const userController = new UserController();
