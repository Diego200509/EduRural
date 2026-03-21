import { IsString, MaxLength, MinLength } from 'class-validator';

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

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  schoolName!: string;
}
