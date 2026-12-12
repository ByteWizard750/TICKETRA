import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { ClockService } from '../common/clock/clock.module';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import {
  BookingStatus,
  Event,
  EventCategory,
  Prisma,
} from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { SearchEventsDto } from './dto/search-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';

export interface EventResponse {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: number;
  totalSeats: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedEventsResponse {
  items: EventResponse[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
    private readonly audit: AuditService,
  ) {}

  async lockEvent(
    tx: Prisma.TransactionClient,
    eventId: string,
  ): Promise<void> {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM events WHERE id = ${eventId}::uuid AND deleted_at IS NULL FOR UPDATE
    `;

    if (locked.length === 0) {
      throw new NotFoundException({
        code: 'EVENT_NOT_FOUND',
        message: 'Event not found',
      });
    }
  }

  async create(
    dto: CreateEventDto,
    actor?: AuthenticatedUser,
  ): Promise<EventResponse> {
    try {
      const event = await this.prisma.$transaction(
        async (tx) => {
          const created = await tx.event.create({
            data: {
              code: dto.code.trim().toUpperCase(),
              name: dto.name.trim(),
              venue: dto.venue.trim(),
              category: dto.category,
              dateTime: new Date(dto.dateTime),
              ticketPrice: dto.ticketPrice,
              totalSeats: dto.seatsAvailable,
              seatsAvailable: dto.seatsAvailable,
            },
          });

          await this.audit.record(tx, {
            actorId: actor?.userId,
            actorRole: actor?.role,
            action: 'EVENT_CREATED',
            entityType: 'EVENT',
            entityId: created.id,
            afterState: this.toAuditSnapshot(created),
          });

          return created;
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
          maxWait: 5000,
          timeout: 10000,
        },
      );
      return this.toResponse(event);
    } catch (error) {
      this.handleUniqueCodeError(error);
      throw error;
    }
  }

  async update(
    id: string,
    dto: UpdateEventDto,
    actor?: AuthenticatedUser,
  ): Promise<EventResponse> {
    const hasField = Object.values(dto).some((v) => v !== undefined);
    if (!hasField) {
      throw new BadRequestException({
        code: 'EMPTY_UPDATE',
        message: 'At least one updatable field must be provided',
      });
    }

    try {
      const updated = await this.prisma.$transaction(
        async (tx) => {
          await this.lockEvent(tx, id);
          const before = await tx.event.findUniqueOrThrow({ where: { id } });
          const after = await tx.event.update({
            where: { id },
            data: {
              ...(dto.code !== undefined && {
                code: dto.code.trim().toUpperCase(),
              }),
              ...(dto.name !== undefined && { name: dto.name.trim() }),
              ...(dto.venue !== undefined && { venue: dto.venue.trim() }),
              ...(dto.category !== undefined && { category: dto.category }),
              ...(dto.dateTime !== undefined && {
                dateTime: new Date(dto.dateTime),
              }),
              ...(dto.ticketPrice !== undefined && {
                ticketPrice: dto.ticketPrice,
              }),
            },
          });

          await this.audit.record(tx, {
            actorId: actor?.userId,
            actorRole: actor?.role,
            action: 'EVENT_UPDATED',
            entityType: 'EVENT',
            entityId: id,
            beforeState: this.toAuditSnapshot(before),
            afterState: this.toAuditSnapshot(after),
            metadata: {
              updatedFields: Object.keys(dto).filter(
                (k) => dto[k as keyof UpdateEventDto] !== undefined,
              ),
            },
          });

          return after;
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
          maxWait: 5000,
          timeout: 10000,
        },
      );

      return this.toResponse(updated);
    } catch (error) {
      this.handleUniqueCodeError(error);
      throw error;
    }
  }

  async addSeats(
    id: string,
    seats: number,
    actor?: AuthenticatedUser,
  ): Promise<EventResponse> {
    const updated = await this.prisma.$transaction(
      async (tx) => {
        await this.lockEvent(tx, id);
        const before = await tx.event.findUniqueOrThrow({ where: { id } });
        const after = await tx.event.update({
          where: { id },
          data: {
            totalSeats: { increment: seats },
            seatsAvailable: { increment: seats },
          },
        });

        await this.audit.record(tx, {
          actorId: actor?.userId,
          actorRole: actor?.role,
          action: 'EVENT_SEATS_ADDED',
          entityType: 'EVENT',
          entityId: id,
          beforeState: this.toAuditSnapshot(before),
          afterState: this.toAuditSnapshot(after),
          metadata: { seatsAdded: seats },
        });

        return after;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        maxWait: 5000,
        timeout: 10000,
      },
    );

    return this.toResponse(updated);
  }

  async softDelete(
    id: string,
    actor?: AuthenticatedUser,
  ): Promise<{ id: string; deletedAt: Date }> {
    const now = this.clock.now();
    const deleted = await this.prisma.$transaction(
      async (tx) => {
        await this.lockEvent(tx, id);

        const activeBookings = await tx.booking.count({
          where: {
            eventId: id,
            status: BookingStatus.CONFIRMED,
            event: { dateTime: { gt: now } },
          },
        });

        if (activeBookings > 0) {
          throw new ConflictException({
            code: 'EVENT_HAS_ACTIVE_BOOKINGS',
            message:
              'Cannot delete an upcoming event that has confirmed bookings',
          });
        }

        const before = await tx.event.findUniqueOrThrow({ where: { id } });
        const after = await tx.event.update({
          where: { id },
          data: { deletedAt: now },
        });

        await this.audit.record(tx, {
          actorId: actor?.userId,
          actorRole: actor?.role,
          action: 'EVENT_DELETED',
          entityType: 'EVENT',
          entityId: id,
          beforeState: this.toAuditSnapshot(before),
          afterState: this.toAuditSnapshot(after),
        });

        return { id: after.id, deletedAt: after.deletedAt };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        maxWait: 5000,
        timeout: 10000,
      },
    );

    return { id: deleted.id, deletedAt: deleted.deletedAt! };
  }

  private toAuditSnapshot(event: Event): Prisma.InputJsonObject {
    return {
      id: event.id,
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: event.dateTime.toISOString(),
      ticketPrice: Number(event.ticketPrice),
      totalSeats: event.totalSeats,
      seatsAvailable: event.seatsAvailable,
      deletedAt: event.deletedAt ? event.deletedAt.toISOString() : null,
    };
  }

  async findUpcoming(dto: SearchEventsDto): Promise<PaginatedEventsResponse> {
    if (
      dto.minPrice !== undefined &&
      dto.maxPrice !== undefined &&
      dto.minPrice > dto.maxPrice
    ) {
      throw new BadRequestException({
        code: 'INVALID_PRICE_RANGE',
        message: 'minPrice must be less than or equal to maxPrice',
      });
    }

    const fromDate = dto.dateFrom ? new Date(dto.dateFrom) : undefined;
    const toDate = dto.dateTo ? new Date(dto.dateTo) : undefined;
    if (fromDate && toDate && fromDate > toDate) {
      throw new BadRequestException({
        code: 'INVALID_DATE_RANGE',
        message: 'dateFrom must be before or equal to dateTo',
      });
    }

    const now = this.clock.now();
    const where: Prisma.EventWhereInput = {
      deletedAt: null,
      dateTime: {
        gt: now,
        ...(fromDate && { gte: fromDate }),
        ...(toDate && { lte: toDate }),
      },
      ...(dto.name && { name: { contains: dto.name, mode: 'insensitive' } }),
      ...(dto.venue && { venue: { contains: dto.venue, mode: 'insensitive' } }),
      ...(dto.category && { category: dto.category }),
      ...((dto.minPrice !== undefined || dto.maxPrice !== undefined) && {
        ticketPrice: {
          ...(dto.minPrice !== undefined && { gte: dto.minPrice }),
          ...(dto.maxPrice !== undefined && { lte: dto.maxPrice }),
        },
      }),
    };

    const page = dto.page ?? 1;
    const limit = dto.limit ?? 12;
    const skip = (page - 1) * limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where,
        orderBy: [{ dateTime: 'asc' }, { id: 'asc' }],
        skip,
        take: limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      items: items.map((event) => this.toResponse(event)),
      meta: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string): Promise<EventResponse> {
    const event = await this.prisma.event.findFirst({
      where: { id, deletedAt: null },
    });

    if (!event) {
      throw new NotFoundException({
        code: 'EVENT_NOT_FOUND',
        message: 'Event not found',
      });
    }

    return this.toResponse(event);
  }

  toResponse(event: Event): EventResponse {
    return {
      id: event.id,
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: event.dateTime,
      ticketPrice: Number(event.ticketPrice),
      totalSeats: event.totalSeats,
      seatsAvailable: event.seatsAvailable,
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
    };
  }

  private handleUniqueCodeError(error: unknown): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException({
        code: 'EVENT_CODE_EXISTS',
        message: 'An event with this code already exists',
      });
    }
  }
}
