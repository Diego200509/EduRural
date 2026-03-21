import {
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateStudentDto {
  @IsString()
  @MinLength(1, { message: 'El nombre es obligatorio' })
  @MaxLength(120)
  firstName!: string;

  @IsString()
  @MinLength(1, { message: 'El apellido es obligatorio' })
  @MaxLength(120)
  lastName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  documentId?: string;

  @IsString()
  @MinLength(1, { message: 'El grado es obligatorio' })
  @MaxLength(32)
  grade!: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  section?: string;

  @IsString()
  @MinLength(1, { message: 'La institución o sede es obligatoria' })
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
