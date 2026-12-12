import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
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
  book(
    @Param('id', new ParseUUIDPipe()) eventId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: BookTicketsDto,
  ): Promise<BookingResponse> {
    return this.bookingsService.bookTickets(user.userId, eventId, dto.tickets);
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
    return this.bookingsService.cancelBooking(user.userId, bookingId);
  }
}
