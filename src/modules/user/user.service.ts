import { prisma } from '../../prisma/client';
import { ForbiddenError, NotFoundError } from '../../common/errors';
import { AuthPayload } from '../../common/types';

export class UserService {
  /**
   * Получение пользователя по ID.
   * Доступно: admin или сам пользователь.
   */
  async getById(id: string, requester: AuthPayload) {
    if (requester.role !== 'admin' && requester.sub !== id) {
      throw new ForbiddenError('You can only view your own profile');
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundError('User not found');
    }

    return user;
  }

  /**
   * Получение списка пользователей.
   * Доступно: только admin.
   */
  async getAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
    ]);

    return { users, total, page, limit };
  }

  /**
   * Блокировка пользователя (isActive = false).
   * Доступно: admin или сам пользователь.
   */
  async block(id: string, requester: AuthPayload) {
    if (requester.role !== 'admin' && requester.sub !== id) {
      throw new ForbiddenError('You can only block your own account');
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: false },
    });

    return updated;
  }
}

export const userService = new UserService();
