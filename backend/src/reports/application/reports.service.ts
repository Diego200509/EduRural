import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { AuthUser } from '../../auth/domain/auth-user';
import { parseDayUtc } from '../../common/parse-day-utc';
import { CoursesService } from '../../courses/application/courses.service';
import { AttendanceStatus } from '../../attendance/domain/attendance-status';
import {
  Attendance,
  AttendanceDocument,
} from '../../attendance/infrastructure/attendance.schema';
import { Student, StudentDocument } from '../../students/infrastructure/student.schema';
import { UserRole } from '../../users/domain/user-role';

export interface ReportsSummaryResponse {
  date: string;
  totalStudents: number;
  today: {
    totalRecords: number;
    present: number;
    late: number;
    absent: number;
    /** (present + late) / totalRecords * 100, o null si no hay registros */
    attendanceRatePercent: number | null;
  };
}

function defaultLocalCalendarDay(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(Student.name)
    private readonly studentModel: Model<StudentDocument>,
    @InjectModel(Attendance.name)
    private readonly attendanceModel: Model<AttendanceDocument>,
    private readonly coursesService: CoursesService,
  ) {}

  async getSummary(
    user: AuthUser,
    dateIso?: string,
  ): Promise<ReportsSummaryResponse> {
    const date = dateIso?.trim() || defaultLocalCalendarDay();
    const day = parseDayUtc(date);

    if (user.role === UserRole.ADMIN) {
      const [totalStudents, records] = await Promise.all([
        this.studentModel.countDocuments().exec(),
        this.attendanceModel.find({ date: day }).lean().exec(),
      ]);
      return this.buildSummary(date, totalStudents, records);
    }

    if (user.role === UserRole.TEACHER && user.teacherId) {
      const courseIds =
        await this.coursesService.getCourseObjectIdsForTeacher(user.teacherId);
      if (!courseIds.length) {
        return {
          date,
          totalStudents: 0,
          today: {
            totalRecords: 0,
            present: 0,
            late: 0,
            absent: 0,
            attendanceRatePercent: null,
          },
        };
      }
      const studentIds = await this.studentModel
        .find({ courseId: { $in: courseIds } })
        .distinct('_id')
        .exec();
      const totalStudents = studentIds.length;
      const records = await this.attendanceModel
        .find({ date: day, studentId: { $in: studentIds } })
        .lean()
        .exec();
      return this.buildSummary(date, totalStudents, records);
    }

    throw new ForbiddenException();
  }

  private buildSummary(
    date: string,
    totalStudents: number,
    records: { status: string }[],
  ): ReportsSummaryResponse {
    let present = 0;
    let late = 0;
    let absent = 0;
    for (const r of records) {
      if (r.status === AttendanceStatus.PRESENT) present++;
      else if (r.status === AttendanceStatus.LATE) late++;
      else absent++;
    }

    const totalRecords = records.length;
    const attended = present + late;
    const attendanceRatePercent =
      totalRecords > 0
        ? Math.round((attended / totalRecords) * 1000) / 10
        : null;

    return {
      date,
      totalStudents,
      today: {
        totalRecords,
        present,
        late,
        absent,
        attendanceRatePercent,
      },
    };
  }
}
