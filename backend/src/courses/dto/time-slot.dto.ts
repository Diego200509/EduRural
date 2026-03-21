import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  Matches,
  ValidateNested,
} from 'class-validator';

export class TimeSlotDto {
  @Matches(/^\d{2}:\d{2}$/, { message: 'Hora inicio HH:mm' })
  start!: string;

  @Matches(/^\d{2}:\d{2}$/, { message: 'Hora fin HH:mm' })
  end!: string;
}

export class WeeklyScheduleDto {
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => TimeSlotDto)
  mon?: TimeSlotDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => TimeSlotDto)
  tue?: TimeSlotDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => TimeSlotDto)
  wed?: TimeSlotDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => TimeSlotDto)
  thu?: TimeSlotDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => TimeSlotDto)
  fri?: TimeSlotDto[];
}
