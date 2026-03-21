import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Course, CourseSchema } from '../courses/infrastructure/course.schema';
import { CoursesModule } from '../courses/courses.module';
import { StudentsService } from './application/students.service';
import { EnrollmentMigrationService } from './enrollment-migration.service';
import { Student, StudentSchema } from './infrastructure/student.schema';
import { StudentsController } from './presentation/students.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Student.name, schema: StudentSchema },
      { name: Course.name, schema: CourseSchema },
    ]),
    CoursesModule,
  ],
  controllers: [StudentsController],
  providers: [StudentsService, EnrollmentMigrationService],
  exports: [StudentsService],
})
export class StudentsModule {}
