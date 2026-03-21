import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Attendance, AttendanceSchema } from '../attendance/infrastructure/attendance.schema';
import { CoursesModule } from '../courses/courses.module';
import { Student, StudentSchema } from '../students/infrastructure/student.schema';
import { AlertsService } from './application/alerts.service';
import { AlertsController } from './presentation/alerts.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Attendance.name, schema: AttendanceSchema },
      { name: Student.name, schema: StudentSchema },
    ]),
    CoursesModule,
  ],
  controllers: [AlertsController],
  providers: [AlertsService],
})
export class AlertsModule {}
