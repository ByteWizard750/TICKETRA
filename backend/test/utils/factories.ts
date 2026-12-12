import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import {
  Event,
  EventCategory,
  Role,
  User,
} from '../../src/generated/prisma/client';
import { PrismaService } from '../../src/prisma/prisma.service';

export async function createTestUser(
  prisma: PrismaService,
  jwtService: JwtService,
  overrides: Partial<{
    email: string;
    name: string;
    role: Role;
    password: string;
  }> = {},
): Promise<{ user: User; token: string }> {
  const email = (
    overrides.email ?? `user-${Date.now()}-${Math.random()}@example.com`
  )
    .trim()
    .toLowerCase();
  const passwordHash = await bcrypt.hash(
    overrides.password ?? 'StrongPass123!',
    4,
  );

  const user = await prisma.user.create({
    data: {
      email,
      name: overrides.name ?? 'Test User',
      passwordHash,
      role: overrides.role ?? Role.USER,
    },
  });

  const token = await jwtService.signAsync({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  return { user, token };
}

export async function createTestEvent(
  prisma: PrismaService,
  overrides: Partial<{
    code: string;
    name: string;
    venue: string;
    category: EventCategory;
    dateTime: Date;
    ticketPrice: number;
    totalSeats: number;
    seatsAvailable: number;
    deletedAt: Date | null;
  }> = {},
): Promise<Event> {
  const totalSeats = overrides.totalSeats ?? 100;
  const seatsAvailable = overrides.seatsAvailable ?? totalSeats;
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();

  return prisma.event.create({
    data: {
      code: (overrides.code ?? `EVT-${suffix}`).trim().toUpperCase(),
      name: overrides.name ?? `Event ${suffix}`,
      venue: overrides.venue ?? 'Main Hall',
      category: overrides.category ?? EventCategory.CONCERT,
      dateTime:
        overrides.dateTime ?? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ticketPrice: overrides.ticketPrice ?? 50.0,
      totalSeats,
      seatsAvailable,
      deletedAt: overrides.deletedAt ?? null,
    },
  });
}
