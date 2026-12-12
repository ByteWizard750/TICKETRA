import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { BookingsService, type BookingResponse } from './bookings.service';
import { BookTicketsDto } from './dto/book-tickets.dto';

@ApiTags('bookings')
@ApiBearerAuth()
@Controller()
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post('events/:id/book')
  @ApiOperation({ summary: 'Book tickets for an upcoming event' })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description:
      'Optional 8-128 character key [A-Za-z0-9_-] to make booking retries idempotent',
  })
  async book(
    @Param('id', new ParseUUIDPipe()) eventId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: BookTicketsDto,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<BookingResponse> {
    const { booking, replayed } = await this.bookingsService.bookTickets(
      user.userId,
      eventId,
      dto.tickets,
      idempotencyKey,
      user.role,
    );

    if (replayed) {
      res.setHeader('Idempotency-Replayed', 'true');
    }

    return booking;
  }

  @Get('bookings/me')
  @ApiOperation({ summary: "List the authenticated user's bookings" })
  findMyBookings(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<BookingResponse[]> {
    return this.bookingsService.findMyBookings(user.userId);
  }

  @Post('bookings/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancel a confirmed booking before the event starts',
  })
  cancel(
    @Param('id', new ParseUUIDPipe()) bookingId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<BookingResponse> {
    return this.bookingsService.cancelBooking(
      user.userId,
      bookingId,
      user.role,
    );
  }
}
