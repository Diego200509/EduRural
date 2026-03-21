import { IsEnum, IsMongoId, Matches } from 'class-validator';
import { AttendanceStatus } from '../domain/attendance-status';

export class CreateAttendanceDto {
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
}
