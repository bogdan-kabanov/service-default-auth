import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../prisma/client';
import { config } from '../../config/env';
import { RegisterDto, LoginDto } from './dto';
import { AuthPayload } from '../../common/types';
import { ConflictError, UnauthorizedError } from '../../common/errors';

export class AuthService {
  async register(dto: RegisterDto) {
    const existing = await prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictError('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, config.bcryptRounds);

    const user = await prisma.user.create({
      data: {
        fullName: dto.fullName,
        birthDate: dto.birthDate,
        email: dto.email,
        passwordHash,
        role: dto.role ?? 'user',
      },
    });

    const token = this.generateToken({ sub: user.id, role: user.role as AuthPayload['role'] });

    return { user, token };
  }

  async login(dto: LoginDto) {
    const user = await prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedError('Account is blocked');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = this.generateToken({ sub: user.id, role: user.role as AuthPayload['role'] });

    return { user, token };
  }

  private generateToken(payload: AuthPayload): string {
    return jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn as string,
    } as jwt.SignOptions);
  }
}

export const authService = new AuthService();
