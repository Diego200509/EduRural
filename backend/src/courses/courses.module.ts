import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Student, StudentSchema } from '../students/infrastructure/student.schema';
import { CourseDataMigrationService } from './application/course-data-migration.service';
import { CoursesService } from './application/courses.service';
import { Course, CourseSchema } from './infrastructure/course.schema';
import { CoursesController } from './presentation/courses.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Course.name, schema: CourseSchema },
      { name: Student.name, schema: StudentSchema },
    ]),
  ],
  controllers: [CoursesController],
  providers: [CoursesService, CourseDataMigrationService],
  exports: [CoursesService],
})
export class CoursesModule {}
