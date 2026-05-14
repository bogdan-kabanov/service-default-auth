import { prisma } from '../prisma/client';

beforeAll(async () => {
  // Очистка БД перед тестами
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.user.deleteMany();
  await prisma.$disconnect();
});
