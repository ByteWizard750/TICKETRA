import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export class BookTicketsDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  tickets!: number;
}
