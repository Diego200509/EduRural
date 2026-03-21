import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { AuthUser } from '../../auth/domain/auth-user';
import { AttendanceStatus } from '../../attendance/domain/attendance-status';
import { CoursesService } from '../../courses/application/courses.service';
import { UserRole } from '../../users/domain/user-role';
import {
  Attendance,
  AttendanceDocument,
} from '../../attendance/infrastructure/attendance.schema';
import {
  Student,
  StudentDocument,
} from '../../students/infrastructure/student.schema';
import {
  RISK_ORDER,
  type RiskLevel,
  parseRiskLevel,
} from '../domain/risk-level';
import {
  aggregateWindow,
  countConsecutiveAbsencesFromLatest,
  evaluateDropoutRisk,
  filterRecordsInWindow,
  type StatusAtDate,
} from './risk-evaluator';

const FETCH_MS = 60 * 24 * 60 * 60 * 1000;
const WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export interface AtRiskStudentResponse {
  student: {
    _id: string;
    firstName: string;
    lastName: string;
    documentId: string;
    grade: string;
    section: string;
    schoolName: string;
    courseIds: string[];
    /** Teléfono del tutor si está en la ficha (acción rápida en UI) */
    guardianPhone?: string;
    photoUrl?: string;
  };
  riskLevel: RiskLevel;
  reasons: string[];
  metrics: {
    windowDays: number;
    recordCount: number;
    present: number;
    late: number;
    absent: number;
    attendanceRatePercent: number | null;
    consecutiveAbsences: number;
  };
}

@Injectable()
export class AlertsService {
  constructor(
    @InjectModel(Attendance.name)
    private readonly attendanceModel: Model<AttendanceDocument>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<StudentDocument>,
    private readonly coursesService: CoursesService,
  ) {}

  async findAtRisk(
    user: AuthUser,
    minRiskParam?: string,
  ): Promise<AtRiskStudentResponse[]> {
    const minRisk: RiskLevel = parseRiskLevel(minRiskParam) ?? 'low';
    const minOrder = RISK_ORDER[minRisk];

    let studentQuery = this.studentModel.find();
    if (user.role === UserRole.TEACHER && user.teacherId) {
      const studentIds =
        await this.coursesService.getStudentObjectIdsForTeacher(user.teacherId);
      if (!studentIds.length) return [];
      studentQuery = studentQuery.where({ _id: { $in: studentIds } });
    } else if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException();
    }

    const courseMap = await this.coursesService.buildStudentCourseIdsMap(user);

    const students = await studentQuery.lean().exec();
    const now = new Date();
    const fetchFrom = new Date(now.getTime() - FETCH_MS);
    const windowEnd = now;

    const allAttendance = await this.attendanceModel
      .find({ date: { $gte: fetchFrom } })
      .sort({ date: -1 })
      .lean()
      .exec();

    const byStudentId = new Map<string, StatusAtDate[]>();
    for (const doc of allAttendance) {
      const sid = String(doc.studentId);
      const row: StatusAtDate = {
        date: doc.date as Date,
        status: doc.status as AttendanceStatus,
      };
      const list = byStudentId.get(sid);
      if (list) list.push(row);
      else byStudentId.set(sid, [row]);
    }

    const out: AtRiskStudentResponse[] = [];

    for (const s of students) {
      const sid = (s._id as Types.ObjectId).toString();
      const asRows = [...(byStudentId.get(sid) ?? [])].sort(
        (a, b) => b.date.getTime() - a.date.getTime(),
      );

      const consecutive = countConsecutiveAbsencesFromLatest(asRows);
      const inWindow = filterRecordsInWindow(asRows, windowEnd);
      const wm = aggregateWindow(inWindow);
      const evalResult = evaluateDropoutRisk(wm, consecutive);

      if (!evalResult) continue;
      if (RISK_ORDER[evalResult.level] < minOrder) continue;

      const attended = wm.present + wm.late;
      const rate =
        wm.recordCount > 0
          ? Math.round((attended / wm.recordCount) * 1000) / 10
          : null;

      out.push({
        student: {
          _id: sid.toString(),
          firstName: s.firstName,
          lastName: s.lastName,
          documentId: s.documentId,
          grade: s.grade,
          section: s.section,
          schoolName: s.schoolName,
          courseIds: courseMap.get(sid) ?? [],
          guardianPhone: s.guardianPhone?.trim() || undefined,
          photoUrl: s.photoUrl?.trim() || undefined,
        },
        riskLevel: evalResult.level,
        reasons: evalResult.reasons,
        metrics: {
          windowDays: Math.round(WINDOW_MS / (24 * 60 * 60 * 1000)),
          recordCount: wm.recordCount,
          present: wm.present,
          late: wm.late,
          absent: wm.absent,
          attendanceRatePercent: rate,
          consecutiveAbsences: consecutive,
        },
      });
    }

    out.sort((a, b) => {
      const dr = RISK_ORDER[b.riskLevel] - RISK_ORDER[a.riskLevel];
      if (dr !== 0) return dr;
      return `${a.student.lastName} ${a.student.firstName}`.localeCompare(
        `${b.student.lastName} ${b.student.firstName}`,
        'es',
      );
    });

    return out;
  }
}
