import {
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { AuthUser } from '../../auth/domain/auth-user';
import { CoursesService } from '../../courses/application/courses.service';
import { parseDayUtc } from '../../common/parse-day-utc';
import { UserRole } from '../../users/domain/user-role';
import { AttendanceStatus } from '../domain/attendance-status';
import { CreateAttendanceDto } from '../dto/create-attendance.dto';
import { QueryAttendanceDto } from '../dto/query-attendance.dto';
import { UpdateAttendanceDto } from '../dto/update-attendance.dto';
import {
  Attendance,
  AttendanceDocument,
} from '../infrastructure/attendance.schema';
import { Student, StudentDocument } from '../../students/infrastructure/student.schema';
import { assertDateMatchesCourseSchedule } from './attendance-schedule.util';

@Injectable()
export class AttendanceService {
  constructor(
    @InjectModel(Attendance.name)
    private readonly attendanceModel: Model<AttendanceDocument>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<StudentDocument>,
    private readonly coursesService: CoursesService,
  ) {}

  async create(
    dto: CreateAttendanceDto,
    user: AuthUser,
  ): Promise<AttendanceDocument> {
    await this.assertCanMarkAttendanceForCourse(user, dto.courseId);
    const course = await this.coursesService.requireById(dto.courseId);
    const enrolled = await this.coursesService.studentEnrolledInCourse(
      dto.courseId,
      dto.studentId,
    );
    if (!enrolled) {
      throw new ForbiddenException(
        'El estudiante no está matriculado en este curso',
      );
    }
    const student = await this.studentModel.findById(dto.studentId).exec();
    if (!student) {
      throw new NotFoundException('No se encontró el estudiante indicado');
    }

    const day = parseDayUtc(dto.date);
    assertDateMatchesCourseSchedule(course, day, dto.slotStart);

    try {
      const doc = new this.attendanceModel({
        courseId: new Types.ObjectId(dto.courseId),
        studentId: new Types.ObjectId(dto.studentId),
        date: day,
        status: dto.status as AttendanceStatus,
        slotStart: dto.slotStart?.trim() || undefined,
      });
      return await doc.save();
    } catch (err: unknown) {
      if (this.isDuplicateKeyError(err)) {
        throw new ConflictException(
          'Ya existe un registro de asistencia para ese estudiante, curso y fecha',
        );
      }
      throw new InternalServerErrorException(
        'No se pudo guardar el registro de asistencia',
      );
    }
  }

  async findAll(
    query: QueryAttendanceDto,
    user: AuthUser,
  ): Promise<AttendanceDocument[]> {
    const filter: Record<string, unknown> = {};

    if (query.courseId) {
      await this.assertCanMarkAttendanceForCourse(user, query.courseId);
      filter.courseId = new Types.ObjectId(query.courseId);
    }

    if (query.studentId) {
      await this.assertCanMarkAttendanceForStudent(user, query.studentId);
      filter.studentId = new Types.ObjectId(query.studentId);
    }
    if (query.date) {
      filter.date = parseDayUtc(query.date);
    }

    if (user.role === UserRole.TEACHER && user.teacherId) {
      const inScope =
        await this.coursesService.getStudentObjectIdsForTeacher(user.teacherId);
      if (!inScope.length) return [];
      const teacherCourseIds =
        await this.coursesService.getCourseObjectIdsForTeacher(user.teacherId);

      if (query.courseId) {
        const allowed = teacherCourseIds.some(
          (cid) => String(cid) === query.courseId,
        );
        if (!allowed) return [];
      } else {
        filter.$or = [
          { courseId: { $in: teacherCourseIds } },
          { courseId: { $exists: false } },
        ];
      }

      if (!query.studentId) {
        filter.studentId = { $in: inScope };
      }
    }

    return this.attendanceModel
      .find(filter)
      .populate(
        'studentId',
        'firstName lastName documentId grade section schoolName',
      )
      .populate('courseId', 'name grade section institution weeklySchedule')
      .sort({ date: -1, createdAt: -1 })
      .exec();
  }

  async findOne(id: string, user: AuthUser): Promise<AttendanceDocument | null> {
    const record = await this.attendanceModel
      .findById(id)
      .populate(
        'studentId',
        'firstName lastName documentId grade section schoolName',
      )
      .populate('courseId', 'name grade section institution weeklySchedule')
      .exec();
    if (!record) return null;
    const sid = record.studentId as unknown as { _id: Types.ObjectId };
    const studentIdStr = sid?._id ? String(sid._id) : String(record.studentId);
    await this.assertCanAccessAttendanceRecord(user, record, studentIdStr);
    return record;
  }

  async update(
    id: string,
    dto: UpdateAttendanceDto,
    user: AuthUser,
  ): Promise<AttendanceDocument | null> {
    const doc = await this.attendanceModel.findById(id).exec();
    if (!doc) return null;
    const prevStudentId = String(doc.studentId);
    await this.assertCanAccessAttendanceRecord(user, doc, prevStudentId);

    await this.assertCanMarkAttendanceForCourse(user, dto.courseId);
    const course = await this.coursesService.requireById(dto.courseId);
    const enrolled = await this.coursesService.studentEnrolledInCourse(
      dto.courseId,
      dto.studentId,
    );
    if (!enrolled) {
      throw new ForbiddenException(
        'El estudiante no está matriculado en este curso',
      );
    }

    const student = await this.studentModel.findById(dto.studentId).exec();
    if (!student) {
      throw new NotFoundException('No se encontró el estudiante indicado');
    }
    const day = parseDayUtc(dto.date);
    assertDateMatchesCourseSchedule(course, day, dto.slotStart);

    try {
      return await this.attendanceModel
        .findByIdAndUpdate(
          id,
          {
            courseId: new Types.ObjectId(dto.courseId),
            studentId: new Types.ObjectId(dto.studentId),
            date: day,
            status: dto.status as AttendanceStatus,
            slotStart: dto.slotStart?.trim() || undefined,
          },
          { returnDocument: 'after' },
        )
        .populate(
          'studentId',
          'firstName lastName documentId grade section schoolName',
        )
        .populate('courseId', 'name grade section institution weeklySchedule')
        .exec();
    } catch (err: unknown) {
      if (this.isDuplicateKeyError(err)) {
        throw new ConflictException(
          'Ya existe un registro de asistencia para ese estudiante, curso y fecha',
        );
      }
      throw new InternalServerErrorException(
        'No se pudo actualizar el registro de asistencia',
      );
    }
  }

  async remove(id: string, user: AuthUser): Promise<boolean> {
    const doc = await this.attendanceModel.findById(id).exec();
    if (!doc) return false;
    const sid = String(doc.studentId);
    await this.assertCanAccessAttendanceRecord(user, doc, sid);
    const result = await this.attendanceModel.findByIdAndDelete(id).exec();
    return !!result;
  }

  private async assertCanMarkAttendanceForCourse(
    user: AuthUser,
    courseId: string,
  ): Promise<void> {
    if (user.role === UserRole.ADMIN) return;
    if (user.role === UserRole.TEACHER && user.teacherId) {
      const ok = await this.coursesService.teacherTeachesCourse(
        user.teacherId,
        courseId,
      );
      if (!ok) {
        throw new ForbiddenException('No impartes este curso');
      }
      return;
    }
    throw new ForbiddenException();
  }

  private async assertCanAccessAttendanceRecord(
    user: AuthUser,
    record: AttendanceDocument,
    studentIdStr: string,
  ): Promise<void> {
    const raw = record.courseId as unknown;
    let cid: string | null = null;
    if (raw && typeof raw === 'object' && '_id' in (raw as object)) {
      cid = String((raw as { _id: Types.ObjectId })._id);
    } else if (raw) {
      cid = String(raw);
    }
    if (cid && Types.ObjectId.isValid(cid)) {
      await this.assertCanMarkAttendanceForCourse(user, cid);
      return;
    }
    await this.assertCanMarkAttendanceForStudent(user, studentIdStr);
  }

  private async assertCanMarkAttendanceForStudent(
    user: AuthUser,
    studentId: string,
  ): Promise<void> {
    if (user.role === UserRole.ADMIN) return;
    if (user.role === UserRole.TEACHER && user.teacherId) {
      const student = await this.studentModel.findById(studentId).exec();
      if (!student) throw new NotFoundException('Estudiante no encontrado');
      const ok = await this.coursesService.teacherTeachesStudent(
        user.teacherId,
        studentId,
      );
      if (!ok) {
        throw new ForbiddenException(
          'Solo puedes registrar asistencia de estudiantes de tus cursos',
        );
      }
      return;
    }
    throw new ForbiddenException();
  }

  private isDuplicateKeyError(err: unknown): boolean {
    return (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: number }).code === 11000
    );
  }
}
