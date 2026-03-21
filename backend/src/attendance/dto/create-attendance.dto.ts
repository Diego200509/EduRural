import { Transform } from 'class-transformer';
import { IsEnum, IsMongoId, IsOptional, Matches } from 'class-validator';
import { AttendanceStatus } from '../domain/attendance-status';

export class CreateAttendanceDto {
  @IsMongoId({ message: 'Identificador de curso inválido' })
  courseId!: string;

  @IsMongoId({ message: 'Identificador de estudiante inválido' })
  studentId!: string;

  /** Fecha calendario en formato YYYY-MM-DD */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha debe tener formato YYYY-MM-DD',
  })
  date!: string;

  @IsEnum(AttendanceStatus, {
    message: 'El estado debe ser present, absent o late',
  })
  status!: AttendanceStatus;

  /** Franja del horario del curso (HH:mm); opcional si solo hay una franja ese día */
  @IsOptional()
  @Transform(({ value }) =>
    value === '' || value === undefined || value === null ? undefined : value,
  )
  @Matches(/^\d{2}:\d{2}$/, {
    message: 'slotStart debe ser HH:mm',
  })
  slotStart?: string;
}
