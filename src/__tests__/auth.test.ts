import request from 'supertest';
import { app } from '../app';
import { prisma } from '../prisma/client';

describe('Auth Module', () => {
  beforeAll(async () => {
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  const validUser = {
    fullName: 'Test User',
    birthDate: '1990-01-15T00:00:00.000Z',
    email: 'test@example.com',
    password: 'password123',
  };

  describe('POST /api/auth/register', () => {
    it('должен зарегистрировать нового пользователя', async () => {
      const res = await request(app).post('/api/auth/register').send(validUser);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toMatchObject({
        fullName: validUser.fullName,
        email: validUser.email,
        role: 'user',
        isActive: true,
      });
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user).not.toHaveProperty('passwordHash');
    });

    it('должен вернуть 409 при повторной регистрации с тем же email', async () => {
      const res = await request(app).post('/api/auth/register').send(validUser);

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('должен зарегистрировать пользователя с ролью admin', async () => {
      const adminUser = {
        fullName: 'Admin User',
        birthDate: '1985-05-20T00:00:00.000Z',
        email: 'admin@example.com',
        password: 'adminpass123',
        role: 'admin',
      };

      const res = await request(app).post('/api/auth/register').send(adminUser);

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('admin');
    });

    it('должен вернуть 400 при невалидном email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, email: 'not-an-email' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('должен вернуть 400 при коротком пароле', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, email: 'short@example.com', password: '123' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('должен вернуть 400 при отсутствии обязательных полей', async () => {
      const res = await request(app).post('/api/auth/register').send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('должен вернуть 400 при невалидной дате рождения', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, email: 'date@example.com', birthDate: 'not-a-date' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    it('должен авторизовать пользователя с верными данными', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: validUser.email, password: validUser.password });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(validUser.email);
      expect(res.body.data.token).toBeDefined();
    });

    it('должен вернуть 401 при неверном пароле', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: validUser.email, password: 'wrongpassword' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('должен вернуть 401 при несуществующем email', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'password123' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('должен вернуть 400 при невалидном email', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'bad-email', password: 'password123' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('должен вернуть 400 при пустом пароле', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: validUser.email, password: '' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('должен вернуть 401 при заблокированном аккаунте', async () => {
      // Блокируем пользователя напрямую в БД
      await prisma.user.update({
        where: { email: validUser.email },
        data: { isActive: false },
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: validUser.email, password: validUser.password });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);

      // Восстанавливаем
      await prisma.user.update({
        where: { email: validUser.email },
        data: { isActive: true },
      });
    });
  });
});
