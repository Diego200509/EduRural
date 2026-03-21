import { IsArray, IsMongoId } from 'class-validator';

export class AssignTeachersDto {
  @IsArray()
  @IsMongoId({ each: true })
  teacherIds!: string[];
}
