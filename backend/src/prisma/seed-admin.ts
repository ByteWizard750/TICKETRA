import path from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { PrismaClient, Role } from '../generated/prisma/client';

dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || 'TICKETRA Admin';

  if (!connectionString || !email || !password) {
    throw new Error(
      'DATABASE_URL, ADMIN_EMAIL, and ADMIN_PASSWORD must be set',
    );
  }

  const adapter = new PrismaPg({ connectionString, max: 2 });
  const prisma = new PrismaClient({ adapter });

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const admin = await prisma.user.upsert({
      where: { email },
      update: {
        name,
        passwordHash,
        role: Role.ADMIN,
      },
      create: {
        email,
        name,
        passwordHash,
        role: Role.ADMIN,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      },
    });

    console.log(`Seeded admin user: ${admin.email} (${admin.role})`);
  } finally {
    await prisma.$disconnect();
  }
}

void main();
