import { Transform } from 'class-transformer';
import { IsMongoId, IsOptional, Matches } from 'class-validator';

function emptyToUndefined({ value }: { value: unknown }) {
  return value === '' || value === undefined || value === null
    ? undefined
    : value;
}

export class QueryAttendanceDto {
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsMongoId({ message: 'Identificador de curso inválido' })
  courseId?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsMongoId({ message: 'Identificador de estudiante inválido' })
  studentId?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha debe tener formato YYYY-MM-DD',
  })
  date?: string;
}
