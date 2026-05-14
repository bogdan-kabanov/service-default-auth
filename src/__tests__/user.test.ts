import request from 'supertest';
import { app } from '../app';
import { prisma } from '../prisma/client';

describe('User Module', () => {
  let userToken: string;
  let adminToken: string;
  let userId: string;
  let adminId: string;

  beforeAll(async () => {
    await prisma.user.deleteMany();

    // Регистрируем обычного пользователя
    const userRes = await request(app).post('/api/auth/register').send({
      fullName: 'Regular User',
      birthDate: '1992-03-10T00:00:00.000Z',
      email: 'user@example.com',
      password: 'userpass123',
    });
    userToken = userRes.body.data.token;
    userId = userRes.body.data.user.id;

    // Регистрируем админа
    const adminRes = await request(app).post('/api/auth/register').send({
      fullName: 'Admin User',
      birthDate: '1988-07-25T00:00:00.000Z',
      email: 'admin@example.com',
      password: 'adminpass123',
      role: 'admin',
    });
    adminToken = adminRes.body.data.token;
    adminId = adminRes.body.data.user.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('GET /api/users', () => {
    it('должен вернуть список пользователей для admin', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
      expect(res.body.meta).toMatchObject({
        total: expect.any(Number),
        page: 1,
        limit: 20,
        totalPages: expect.any(Number),
      });
    });

    it('должен поддерживать пагинацию', async () => {
      const res = await request(app)
        .get('/api/users?page=1&limit=1')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.meta.limit).toBe(1);
    });

    it('должен вернуть 403 для обычного пользователя', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('должен вернуть 401 без токена', async () => {
      const res = await request(app).get('/api/users');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('должен вернуть 401 с невалидным токеном', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', 'Bearer invalid-token');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/users/:id', () => {
    it('должен вернуть профиль самого пользователя', async () => {
      const res = await request(app)
        .get(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(userId);
      expect(res.body.data.email).toBe('user@example.com');
    });

    it('admin должен видеть любого пользователя', async () => {
      const res = await request(app)
        .get(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(userId);
    });

    it('обычный пользователь не может смотреть чужой профиль', async () => {
      const res = await request(app)
        .get(`/api/users/${adminId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('должен вернуть 404 для несуществующего пользователя', async () => {
      const res = await request(app)
        .get('/api/users/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('должен вернуть 401 без токена', async () => {
      const res = await request(app).get(`/api/users/${userId}`);

      expect(res.status).toBe(401);
    });
  });

  describe('PATCH /api/users/:id/block', () => {
    it('пользователь может заблокировать свой аккаунт', async () => {
      // Создаём отдельного пользователя для блокировки
      const regRes = await request(app).post('/api/auth/register').send({
        fullName: 'Block Me',
        birthDate: '1995-01-01T00:00:00.000Z',
        email: 'blockme@example.com',
        password: 'blockpass123',
      });
      const blockToken = regRes.body.data.token;
      const blockId = regRes.body.data.user.id;

      const res = await request(app)
        .patch(`/api/users/${blockId}/block`)
        .set('Authorization', `Bearer ${blockToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isActive).toBe(false);
      expect(res.body.message).toBe('User has been blocked');
    });

    it('admin может заблокировать любого пользователя', async () => {
      // Создаём пользователя для блокировки админом
      const regRes = await request(app).post('/api/auth/register').send({
        fullName: 'Admin Block',
        birthDate: '1993-06-15T00:00:00.000Z',
        email: 'adminblock@example.com',
        password: 'adminblock123',
      });
      const targetId = regRes.body.data.user.id;

      const res = await request(app)
        .patch(`/api/users/${targetId}/block`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.isActive).toBe(false);
    });

    it('обычный пользователь не может заблокировать другого', async () => {
      const res = await request(app)
        .patch(`/api/users/${adminId}/block`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('должен вернуть 404 для несуществующего пользователя', async () => {
      const res = await request(app)
        .patch('/api/users/non-existent-id/block')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('должен вернуть 401 без токена', async () => {
      const res = await request(app).patch(`/api/users/${userId}/block`);

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/health', () => {
    it('должен вернуть статус ok', async () => {
      const res = await request(app).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.timestamp).toBeDefined();
    });
  });
});
