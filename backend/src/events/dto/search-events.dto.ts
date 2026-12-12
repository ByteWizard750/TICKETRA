import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { EventCategory } from '../../generated/prisma/client';
import { ISO_OFFSET_REGEX } from './create-event.dto';

export class SearchEventsDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  name?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  venue?: string;

  @IsOptional()
  @IsEnum(EventCategory)
  category?: EventCategory;

  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(ISO_OFFSET_REGEX, {
    message:
      'dateFrom must be an ISO-8601 string with an explicit timezone offset or Z',
  })
  dateFrom?: string;

  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(ISO_OFFSET_REGEX, {
    message:
      'dateTo must be an ISO-8601 string with an explicit timezone offset or Z',
  })
  dateTo?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  maxPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 12;
}
