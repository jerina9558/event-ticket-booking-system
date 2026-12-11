import { beforeAll, afterAll } from 'vitest';
import { prisma } from '../../config/prisma';

export function setupTestDatabaseLifecycle(): void {
  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });
}

export async function resetDatabase(): Promise<void> {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}
