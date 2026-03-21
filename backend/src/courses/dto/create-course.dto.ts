import { Type } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { SchoolInstitution } from '../domain/school-institution.enum';
import { WeeklyScheduleDto } from './time-slot.dto';

export class CreateCourseDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(32)
  grade!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(32)
  section!: string;

  @IsEnum(SchoolInstitution)
  institution!: SchoolInstitution;

  @IsOptional()
  @ValidateNested()
  @Type(() => WeeklyScheduleDto)
  weeklySchedule?: WeeklyScheduleDto;

  /** Ruta devuelta por POST /uploads/image (p. ej. /uploads/uuid.jpg). */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  coverImageUrl?: string;
}
