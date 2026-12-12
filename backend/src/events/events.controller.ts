import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
import { AddSeatsDto } from './dto/add-seats.dto';
import { CreateEventDto } from './dto/create-event.dto';
import { SearchEventsDto } from './dto/search-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import {
  EventsService,
  type EventResponse,
  type PaginatedEventsResponse,
} from './events.service';

@ApiTags('events')
@ApiBearerAuth()
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create a new event (Admin only)' })
  create(
    @Body() dto: CreateEventDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<EventResponse> {
    return this.eventsService.create(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'List all upcoming events' })
  findAll(@Query() query: SearchEventsDto): Promise<PaginatedEventsResponse> {
    return this.eventsService.findUpcoming(query);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search and filter upcoming events' })
  search(@Query() query: SearchEventsDto): Promise<PaginatedEventsResponse> {
    return this.eventsService.findUpcoming(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get event details by ID' })
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<EventResponse> {
    return this.eventsService.findOne(id);
  }

  @Put(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Update event details (Admin only)' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateEventDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<EventResponse> {
    return this.eventsService.update(id, dto, user);
  }

  @Post(':id/add-seats')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add seats to an event (Admin only)' })
  addSeats(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: AddSeatsDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<EventResponse> {
    return this.eventsService.addSeats(id, dto.seats, user);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Soft-delete an event (Admin only)' })
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ id: string; deletedAt: Date }> {
    return this.eventsService.softDelete(id, user);
  }
}
