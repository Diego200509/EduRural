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
    await this.assertCanMarkAttendanceForStudent(user, dto.studentId);
    const student = await this.studentModel.findById(dto.studentId).exec();
    if (!student) {
      throw new NotFoundException('No se encontró el estudiante indicado');
    }

    const day = parseDayUtc(dto.date);
    try {
      const doc = new this.attendanceModel({
        studentId: new Types.ObjectId(dto.studentId),
        date: day,
        status: dto.status as AttendanceStatus,
      });
      return await doc.save();
    } catch (err: unknown) {
      if (this.isDuplicateKeyError(err)) {
        throw new ConflictException(
          'Ya existe un registro de asistencia para ese estudiante en la fecha indicada',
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
    if (query.studentId) {
      await this.assertCanMarkAttendanceForStudent(user, query.studentId);
      filter.studentId = new Types.ObjectId(query.studentId);
    }
    if (query.date) {
      filter.date = parseDayUtc(query.date);
    }

    if (user.role === UserRole.TEACHER && user.teacherId) {
      const courseIds =
        await this.coursesService.getCourseObjectIdsForTeacher(user.teacherId);
      if (!courseIds.length) return [];
      const inScope = await this.studentModel
        .find({ courseId: { $in: courseIds } })
        .distinct('_id')
        .exec();
      if (!inScope.length) return [];
      if (query.studentId) {
        // Ya validado; el filtro por studentId puntual basta
      } else {
        filter.studentId = { $in: inScope };
      }
    }

    return this.attendanceModel
      .find(filter)
      .populate('studentId', 'firstName lastName grade section schoolName courseId')
      .sort({ date: -1, createdAt: -1 })
      .exec();
  }

  async findOne(id: string, user: AuthUser): Promise<AttendanceDocument | null> {
    const record = await this.attendanceModel
      .findById(id)
      .populate('studentId', 'firstName lastName grade section schoolName courseId')
      .exec();
    if (!record) return null;
    const sid = record.studentId as unknown as { _id: Types.ObjectId };
    const studentIdStr = sid?._id ? String(sid._id) : String(record.studentId);
    await this.assertCanMarkAttendanceForStudent(user, studentIdStr);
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
    await this.assertCanMarkAttendanceForStudent(user, prevStudentId);
    await this.assertCanMarkAttendanceForStudent(user, dto.studentId);

    const student = await this.studentModel.findById(dto.studentId).exec();
    if (!student) {
      throw new NotFoundException('No se encontró el estudiante indicado');
    }
    const day = parseDayUtc(dto.date);
    try {
      return await this.attendanceModel
        .findByIdAndUpdate(
          id,
          {
            studentId: new Types.ObjectId(dto.studentId),
            date: day,
            status: dto.status as AttendanceStatus,
          },
          { returnDocument: 'after' },
        )
        .populate('studentId', 'firstName lastName grade section schoolName courseId')
        .exec();
    } catch (err: unknown) {
      if (this.isDuplicateKeyError(err)) {
        throw new ConflictException(
          'Ya existe un registro de asistencia para ese estudiante en la fecha indicada',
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
    await this.assertCanMarkAttendanceForStudent(user, String(doc.studentId));
    const result = await this.attendanceModel.findByIdAndDelete(id).exec();
    return !!result;
  }

  private async assertCanMarkAttendanceForStudent(
    user: AuthUser,
    studentId: string,
  ): Promise<void> {
    if (user.role === UserRole.ADMIN) return;
    if (user.role === UserRole.TEACHER && user.teacherId) {
      const student = await this.studentModel.findById(studentId).exec();
      if (!student) throw new NotFoundException('Estudiante no encontrado');
      const ok = await this.coursesService.teacherTeachesStudentCourse(
        user.teacherId,
        student.courseId,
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
