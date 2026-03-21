import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AttendanceService } from './application/attendance.service';
import {
  Attendance,
  AttendanceSchema,
} from './infrastructure/attendance.schema';
import { AttendanceController } from './presentation/attendance.controller';
import { Student, StudentSchema } from '../students/infrastructure/student.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Attendance.name, schema: AttendanceSchema },
      { name: Student.name, schema: StudentSchema },
    ]),
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
