import {
  IsMongoId,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateStudentDto {
  @IsOptional()
  @IsMongoId({ message: 'Curso inválido' })
  courseId?: string;

  @IsString()
  @MinLength(1, { message: 'El nombre es obligatorio' })
  @MaxLength(120)
  firstName!: string;

  @IsString()
  @MinLength(1, { message: 'El apellido es obligatorio' })
  @MaxLength(120)
  lastName!: string;

  @IsString()
  @MinLength(1, { message: 'La cédula es obligatoria' })
  @MaxLength(32)
  documentId!: string;

  @IsString()
  @MinLength(1, { message: 'El curso es obligatorio' })
  @MaxLength(32)
  grade!: string;

  @IsString()
  @MinLength(1, { message: 'El paralelo es obligatorio' })
  @MaxLength(32)
  section!: string;

  @IsString()
  @MinLength(1, { message: 'La institución es obligatoria' })
  @MaxLength(200)
  schoolName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  guardianPhone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  community?: string;
}
