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
  create(@Body() dto: CreateEventDto): Promise<EventResponse> {
    return this.eventsService.create(dto);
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
  ): Promise<EventResponse> {
    return this.eventsService.update(id, dto);
  }

  @Post(':id/add-seats')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add seats to an event (Admin only)' })
  addSeats(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: AddSeatsDto,
  ): Promise<EventResponse> {
    return this.eventsService.addSeats(id, dto.seats);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Soft-delete an event (Admin only)' })
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<{ id: string; deletedAt: Date }> {
    return this.eventsService.softDelete(id);
  }
}
