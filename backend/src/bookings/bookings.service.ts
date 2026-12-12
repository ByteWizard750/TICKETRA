import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { ClockService } from '../common/clock/clock.module';
import {
  Booking,
  BookingStatus,
  Event,
  Prisma,
  Role,
} from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const IDEMPOTENCY_KEY_REGEX = /^[A-Za-z0-9_-]{8,128}$/;

export interface BookingEventSummary {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Event['category'];
  dateTime: Date;
  deletedAt: Date | null;
}

export interface BookingResponse {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  ticketPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  canCancel: boolean;
  event: BookingEventSummary;
}

type BookingWithEvent = Booking & { event: Event };

/*
 * Deadlock-freedom invariants:
 * 1. Booking always locks the event row (via atomic conditional UPDATE) before inserting its booking row.
 *    Never insert first, because the idempotency unique index makes an insert wait on another
 *    transaction's uncommitted insert, which could form a cycle.
 * 2. Only cancel updates existing booking rows, and it acquires booking row lock first, then event row lock.
 * 3. No code path holds an event lock while waiting on an existing booking row.
 */
@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
    private readonly audit: AuditService,
  ) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
    idempotencyKey?: string,
    actorRole: Role = Role.USER,
  ): Promise<{ booking: BookingResponse; replayed: boolean }> {
    const now = this.clock.now();

    if (idempotencyKey !== undefined) {
      if (!IDEMPOTENCY_KEY_REGEX.test(idempotencyKey)) {
        throw new BadRequestException({
          code: 'INVALID_IDEMPOTENCY_KEY',
          message: 'Idempotency-Key must be 8-128 characters of [A-Za-z0-9_-]',
        });
      }

      const fingerprint = this.computeFingerprint(eventId, tickets);
      const existing = await this.findByIdempotencyKey(userId, idempotencyKey);
      if (existing) {
        return {
          booking: this.resolveIdempotent(existing, fingerprint, now),
          replayed: true,
        };
      }

      try {
        const created = await this.executeBookTransaction(
          userId,
          eventId,
          tickets,
          now,
          actorRole,
          idempotencyKey,
          fingerprint,
        );
        return { booking: this.toResponse(created, now), replayed: false };
      } catch (error) {
        const recheck = await this.findByIdempotencyKey(userId, idempotencyKey);
        if (recheck) {
          return {
            booking: this.resolveIdempotent(recheck, fingerprint, now),
            replayed: true,
          };
        }
        throw error;
      }
    }

    const created = await this.executeBookTransaction(
      userId,
      eventId,
      tickets,
      now,
      actorRole,
    );
    return { booking: this.toResponse(created, now), replayed: false };
  }

  private async executeBookTransaction(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
    actorRole: Role,
    idempotencyKey?: string,
    requestFingerprint?: string,
  ): Promise<BookingWithEvent> {
    return this.prisma.$transaction(
      async (tx) => {
        const reserved = await tx.$queryRaw<
          Array<{ ticket_price: string; seats_available: number }>
        >`
          UPDATE events
          SET seats_available = seats_available - ${tickets}::int,
              updated_at = ${now}::timestamptz
          WHERE id = ${eventId}::uuid
            AND deleted_at IS NULL
            AND date_time > ${now}::timestamptz
            AND seats_available >= ${tickets}::int
          RETURNING ticket_price::text AS ticket_price, seats_available
        `;

        if (reserved.length === 0) {
          await this.diagnoseBookFailure(tx, eventId, tickets, now);
        }

        const ticketPrice = new Prisma.Decimal(reserved[0].ticket_price);
        const totalPrice = ticketPrice.mul(tickets);

        const created = await tx.booking.create({
          data: {
            userId,
            eventId,
            tickets,
            ticketPrice,
            totalPrice,
            status: BookingStatus.CONFIRMED,
            bookedAt: now,
            ...(idempotencyKey !== undefined && {
              idempotencyKey,
              requestFingerprint,
            }),
          },
          include: { event: true },
        });

        await this.audit.record(tx, {
          actorId: userId,
          actorRole,
          action: 'BOOKING_CREATED',
          entityType: 'BOOKING',
          entityId: created.id,
          afterState: {
            id: created.id,
            eventId: created.eventId,
            tickets: created.tickets,
            ticketPrice: Number(created.ticketPrice),
            totalPrice: Number(created.totalPrice),
            status: created.status,
          },
          metadata: {
            eventId: created.eventId,
            tickets: created.tickets,
          },
        });

        return created;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        maxWait: 5000,
        timeout: 10000,
      },
    );
  }

  private computeFingerprint(eventId: string, tickets: number): string {
    return createHash('sha256').update(`${eventId}:${tickets}`).digest('hex');
  }

  private findByIdempotencyKey(
    userId: string,
    idempotencyKey: string,
  ): Promise<BookingWithEvent | null> {
    return this.prisma.booking.findUnique({
      where: {
        userId_idempotencyKey: { userId, idempotencyKey },
      },
      include: { event: true },
    });
  }

  private resolveIdempotent(
    existing: BookingWithEvent,
    fingerprint: string,
    now: Date,
  ): BookingResponse {
    if (existing.requestFingerprint !== fingerprint) {
      throw new UnprocessableEntityException({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message:
          'Idempotency-Key was already used with a different request payload',
      });
    }
    return this.toResponse(existing, now);
  }

  async cancelBooking(
    userId: string,
    bookingId: string,
    actorRole: Role = Role.USER,
  ): Promise<BookingResponse> {
    const now = this.clock.now();

    const booking = await this.prisma.$transaction(
      async (tx) => {
        const cancelled = await tx.$queryRaw<Array<{ booking_id: string }>>`
          WITH cancelled AS (
            UPDATE bookings b
            SET status = 'CANCELLED',
                cancelled_at = ${now}::timestamptz
            FROM events e
            WHERE b.id = ${bookingId}::uuid
              AND b.user_id = ${userId}::uuid
              AND b.status = 'CONFIRMED'
              AND e.id = b.event_id
              AND e.date_time > ${now}::timestamptz
            RETURNING b.id, b.event_id, b.tickets
          )
          UPDATE events ev
          SET seats_available = ev.seats_available + c.tickets,
              updated_at = ${now}::timestamptz
          FROM cancelled c
          WHERE ev.id = c.event_id
          RETURNING c.id AS booking_id
        `;

        if (cancelled.length === 0) {
          await this.diagnoseCancelFailure(tx, bookingId, userId, now);
        }

        const loaded = await tx.booking.findUniqueOrThrow({
          where: { id: bookingId },
          include: { event: true },
        });

        await this.audit.record(tx, {
          actorId: userId,
          actorRole,
          action: 'BOOKING_CANCELLED',
          entityType: 'BOOKING',
          entityId: loaded.id,
          beforeState: {
            status: BookingStatus.CONFIRMED,
            cancelledAt: null,
          },
          afterState: {
            status: loaded.status,
            cancelledAt: loaded.cancelledAt?.toISOString() ?? null,
          },
          metadata: {
            eventId: loaded.eventId,
            ticketsRestored: loaded.tickets,
          },
        });

        return loaded;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        maxWait: 5000,
        timeout: 10000,
      },
    );

    return this.toResponse(booking, now);
  }

  async findMyBookings(userId: string): Promise<BookingResponse[]> {
    const now = this.clock.now();
    const bookings = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
    });

    return bookings.map((b) => this.toResponse(b, now));
  }

  private async diagnoseBookFailure(
    tx: Prisma.TransactionClient,
    eventId: string,
    tickets: number,
    now: Date,
  ): Promise<never> {
    const event = await tx.event.findUnique({ where: { id: eventId } });

    if (!event || event.deletedAt !== null) {
      throw new NotFoundException({
        code: 'EVENT_NOT_FOUND',
        message: 'Event not found',
      });
    }

    if (event.dateTime <= now) {
      throw new ConflictException({
        code: 'EVENT_ALREADY_STARTED',
        message: 'Cannot book tickets for an event that has already started',
      });
    }

    if (event.seatsAvailable < tickets) {
      throw new ConflictException({
        code: 'SEATS_UNAVAILABLE',
        message: 'Not enough seats available',
        details: { available: event.seatsAvailable },
      });
    }

    throw new ConflictException({
      code: 'CONFLICT_RETRY',
      message: 'Concurrent booking conflict, please retry',
    });
  }

  private async diagnoseCancelFailure(
    tx: Prisma.TransactionClient,
    bookingId: string,
    userId: string,
    now: Date,
  ): Promise<never> {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!booking) {
      throw new NotFoundException({
        code: 'BOOKING_NOT_FOUND',
        message: 'Booking not found',
      });
    }

    if (booking.userId !== userId) {
      throw new ForbiddenException({
        code: 'NOT_BOOKING_OWNER',
        message: 'You can only cancel your own bookings',
      });
    }

    if (booking.status === BookingStatus.CANCELLED) {
      throw new ConflictException({
        code: 'BOOKING_ALREADY_CANCELLED',
        message: 'Booking is already cancelled',
      });
    }

    if (booking.event.dateTime <= now) {
      throw new ConflictException({
        code: 'EVENT_ALREADY_STARTED',
        message: 'Cannot cancel a booking after the event has started',
      });
    }

    throw new ConflictException({
      code: 'CONFLICT_RETRY',
      message: 'Concurrent cancellation conflict, please retry',
    });
  }

  toResponse(booking: BookingWithEvent, now: Date): BookingResponse {
    return {
      id: booking.id,
      userId: booking.userId,
      eventId: booking.eventId,
      tickets: booking.tickets,
      ticketPrice: Number(booking.ticketPrice),
      totalPrice: Number(booking.totalPrice),
      status: booking.status,
      bookedAt: booking.bookedAt,
      cancelledAt: booking.cancelledAt,
      canCancel:
        booking.status === BookingStatus.CONFIRMED &&
        booking.event.dateTime > now,
      event: {
        id: booking.event.id,
        code: booking.event.code,
        name: booking.event.name,
        venue: booking.event.venue,
        category: booking.event.category,
        dateTime: booking.event.dateTime,
        deletedAt: booking.event.deletedAt,
      },
    };
  }
}
