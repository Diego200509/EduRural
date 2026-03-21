import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CoursesService } from '../../courses/application/courses.service';
import {
  Attendance,
  AttendanceDocument,
} from '../infrastructure/attendance.schema';

@Injectable()
export class AttendanceIndexMigrationService implements OnModuleInit {
  private readonly logger = new Logger(AttendanceIndexMigrationService.name);

  constructor(
    @InjectModel(Attendance.name)
    private readonly attendanceModel: Model<AttendanceDocument>,
    private readonly coursesService: CoursesService,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      const coll = this.attendanceModel.collection;
      try {
        await coll.dropIndex('studentId_1_date_1');
      } catch {
        /* ya no existe */
      }

      const cursor = this.attendanceModel.find({
        $or: [{ courseId: { $exists: false } }, { courseId: null }],
      });
      for await (const doc of cursor) {
        const sid = String(doc.studentId);
        const courses =
          await this.coursesService.findCoursesContainingStudentId(sid);
        const cid = courses[0]?._id;
        if (cid) {
          await this.attendanceModel.updateOne(
            { _id: doc._id },
            { $set: { courseId: cid } },
          );
        }
      }

      await this.attendanceModel.syncIndexes();
    } catch (e) {
      this.logger.warn(`Migración de asistencia (índices): ${String(e)}`);
    }
  }
}
