import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { AuthUser } from '../../auth/domain/auth-user';
import { parseDayUtc } from '../../common/parse-day-utc';
import { AttendanceStatus } from '../../attendance/domain/attendance-status';
import {
  Attendance,
  AttendanceDocument,
} from '../../attendance/infrastructure/attendance.schema';
import { CoursesService } from '../../courses/application/courses.service';
import { Course, CourseDocument } from '../../courses/infrastructure/course.schema';
import { Student, StudentDocument } from '../../students/infrastructure/student.schema';
import { UserRole } from '../../users/domain/user-role';

/** Límite de días por consulta (inclusive) para evitar respuestas enormes. */
const MAX_RANGE_DAYS = 120;

export interface ReportDayDetailRow {
  /** Día de la marca (YYYY-MM-DD, UTC alineado a asistencia). */
  recordDate: string;
  studentId: string;
  fullName: string;
  grade: string;
  section: string;
  status: AttendanceStatus;
  courseName?: string;
}

export interface ReportTrendPoint {
  date: string;
  totalRecords: number;
  present: number;
  late: number;
  absent: number;
  attendanceRatePercent: number | null;
}

export interface ReportsSummaryResponse {
  dateFrom: string;
  dateTo: string;
  totalStudents: number;
  today: {
    totalRecords: number;
    present: number;
    late: number;
    absent: number;
    /** (present + late) / totalRecords * 100, o null si no hay registros */
    attendanceRatePercent: number | null;
  };
  detail: ReportDayDetailRow[];
  trend: ReportTrendPoint[];
}

type LeanAttendance = {
  studentId: Types.ObjectId;
  courseId?: Types.ObjectId | null;
  date: Date;
  status: string;
};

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
    @InjectModel(Course.name)
    private readonly courseModel: Model<CourseDocument>,
    private readonly coursesService: CoursesService,
  ) {}

  async getSummary(
    user: AuthUser,
    dateFromRaw?: string,
    dateToRaw?: string,
  ): Promise<ReportsSummaryResponse> {
    const dateFrom = (dateFromRaw ?? defaultLocalCalendarDay()).trim();
    const dateTo = (dateToRaw ?? defaultLocalCalendarDay()).trim();

    const fromDay = parseDayUtc(dateFrom);
    const toDay = parseDayUtc(dateTo);
    if (fromDay.getTime() > toDay.getTime()) {
      throw new BadRequestException(
        'La fecha de inicio no puede ser posterior a la fecha fin',
      );
    }

    const rangeDays = this.countDaysInclusive(dateFrom, dateTo);
    if (rangeDays > MAX_RANGE_DAYS) {
      throw new BadRequestException(
        `El rango máximo permitido es de ${MAX_RANGE_DAYS} días`,
      );
    }

    if (user.role === UserRole.ADMIN) {
      const [totalStudents, records, trend] = await Promise.all([
        this.studentModel.countDocuments().exec(),
        this.attendanceModel
          .find({
            date: { $gte: fromDay, $lte: toDay },
          })
          .lean()
          .exec(),
        this.loadTrendForRange(user, dateFrom, dateTo, undefined),
      ]);
      const summary = this.buildDayStats(records as LeanAttendance[]);
      const detail = await this.buildDetailRows(records as LeanAttendance[]);
      return {
        dateFrom,
        dateTo,
        totalStudents,
        today: summary,
        detail,
        trend,
      };
    }

    if (user.role === UserRole.TEACHER && user.teacherId) {
      const studentIds =
        await this.coursesService.getStudentObjectIdsForTeacher(user.teacherId);
      if (!studentIds.length) {
        return {
          dateFrom,
          dateTo,
          totalStudents: 0,
          today: {
            totalRecords: 0,
            present: 0,
            late: 0,
            absent: 0,
            attendanceRatePercent: null,
          },
          detail: [],
          trend: this.emptyTrendForRange(dateFrom, dateTo),
        };
      }
      const totalStudents = studentIds.length;
      const [records, trend] = await Promise.all([
        this.attendanceModel
          .find({
            date: { $gte: fromDay, $lte: toDay },
            studentId: { $in: studentIds },
          })
          .lean()
          .exec(),
        this.loadTrendForRange(user, dateFrom, dateTo, studentIds),
      ]);
      const summary = this.buildDayStats(records as LeanAttendance[]);
      const detail = await this.buildDetailRows(records as LeanAttendance[]);
      return {
        dateFrom,
        dateTo,
        totalStudents,
        today: summary,
        detail,
        trend,
      };
    }

    throw new ForbiddenException();
  }

  private countDaysInclusive(fromIso: string, toIso: string): number {
    const from = parseDayUtc(fromIso);
    const to = parseDayUtc(toIso);
    const ms = to.getTime() - from.getTime();
    return Math.floor(ms / (24 * 60 * 60 * 1000)) + 1;
  }

  private emptyTrendForRange(
    fromIso: string,
    toIso: string,
  ): ReportTrendPoint[] {
    const days = this.enumerateRangeInclusive(fromIso, toIso);
    return days.map((d) => ({
      date: d,
      totalRecords: 0,
      present: 0,
      late: 0,
      absent: 0,
      attendanceRatePercent: null,
    }));
  }

  private isoDayFromUtcDate(d: Date): string {
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  private enumerateRangeInclusive(fromIso: string, toIso: string): string[] {
    const from = parseDayUtc(fromIso);
    const to = parseDayUtc(toIso);
    const out: string[] = [];
    const cur = new Date(from);
    while (cur.getTime() <= to.getTime()) {
      out.push(this.isoDayFromUtcDate(cur));
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    return out;
  }

  private buildDayStats(records: LeanAttendance[]): ReportsSummaryResponse['today'] {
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
      totalRecords,
      present,
      late,
      absent,
      attendanceRatePercent,
    };
  }

  private async loadTrendForRange(
    user: AuthUser,
    fromIso: string,
    toIso: string,
    studentIds: Types.ObjectId[] | undefined,
  ): Promise<ReportTrendPoint[]> {
    const days = this.enumerateRangeInclusive(fromIso, toIso);
    if (!days.length) return [];

    const from = parseDayUtc(fromIso);
    const to = parseDayUtc(toIso);

    const filter: Record<string, unknown> = {
      date: { $gte: from, $lte: to },
    };
    if (studentIds?.length) {
      filter.studentId = { $in: studentIds };
    }

    if (user.role === UserRole.TEACHER && !studentIds?.length) {
      return this.emptyTrendForRange(fromIso, toIso);
    }

    const trendRecords = (await this.attendanceModel
      .find(filter)
      .lean()
      .exec()) as LeanAttendance[];

    const byDay = new Map<string, LeanAttendance[]>();
    for (const r of trendRecords) {
      const key = this.isoDayFromUtcDate(r.date as Date);
      const list = byDay.get(key) ?? [];
      list.push(r);
      byDay.set(key, list);
    }

    return days.map((dayIso) => {
      const list = byDay.get(dayIso) ?? [];
      return {
        date: dayIso,
        ...this.buildDayStats(list),
      };
    });
  }

  private async buildDetailRows(
    records: LeanAttendance[],
  ): Promise<ReportDayDetailRow[]> {
    if (!records.length) return [];

    const studentIdSet = new Set<string>();
    const courseIdSet = new Set<string>();
    for (const r of records) {
      studentIdSet.add(String(r.studentId));
      if (r.courseId) courseIdSet.add(String(r.courseId));
    }

    const studentOids = [...studentIdSet].map((id) => new Types.ObjectId(id));
    const courseOids = [...courseIdSet].map((id) => new Types.ObjectId(id));

    const [students, courses] = await Promise.all([
      this.studentModel
        .find({ _id: { $in: studentOids } })
        .select({ firstName: 1, lastName: 1, grade: 1, section: 1 })
        .lean()
        .exec(),
      courseOids.length
        ? this.courseModel
            .find({ _id: { $in: courseOids } })
            .select({ name: 1 })
            .lean()
            .exec()
        : [],
    ]);

    const sm = new Map(
      students.map((s) => [String(s._id), s] as const),
    );
    const cm = new Map(courses.map((c) => [String(c._id), c] as const));

    const rows: ReportDayDetailRow[] = records.map((r) => {
      const sid = String(r.studentId);
      const s = sm.get(sid);
      const cid = r.courseId ? String(r.courseId) : undefined;
      const c = cid ? cm.get(cid) : undefined;
      return {
        recordDate: this.isoDayFromUtcDate(r.date as Date),
        studentId: sid,
        fullName: s
          ? `${s.firstName} ${s.lastName}`.trim()
          : 'Estudiante',
        grade: s?.grade ?? '—',
        section: s?.section ?? '—',
        status: r.status as AttendanceStatus,
        courseName: c?.name,
      };
    });

    rows.sort((a, b) => {
      const dc = a.recordDate.localeCompare(b.recordDate);
      if (dc !== 0) return dc;
      return a.fullName.localeCompare(b.fullName, 'es', {
        sensitivity: 'base',
      });
    });
    return rows;
  }
}
