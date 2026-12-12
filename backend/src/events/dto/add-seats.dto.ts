import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export class AddSeatsDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  seats!: number;
}
