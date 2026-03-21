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
import { UserRole } from '../../users/domain/user-role';
import { CreateStudentDto } from '../dto/create-student.dto';
import { UpdateStudentDto } from '../dto/update-student.dto';
import { Student, StudentDocument } from '../infrastructure/student.schema';

@Injectable()
export class StudentsService {
  constructor(
    @InjectModel(Student.name)
    private readonly studentModel: Model<StudentDocument>,
    private readonly coursesService: CoursesService,
  ) {}

  async create(dto: CreateStudentDto): Promise<StudentDocument> {
    await this.coursesService.requireById(dto.courseId);
    const payload = this.normalizeDto(dto);
    try {
      const created = new this.studentModel(payload);
      return await created.save();
    } catch (err: unknown) {
      if (this.isDuplicateKeyError(err)) {
        throw new ConflictException(
          'Ya existe un estudiante con esa cédula o código',
        );
      }
      throw new InternalServerErrorException('No se pudo registrar el estudiante');
    }
  }

  async findAll(user: AuthUser): Promise<StudentDocument[]> {
    const q = this.studentModel
      .find()
      .populate('courseId', 'name grade section schoolName')
      .sort({ createdAt: -1 });

    if (user.role === UserRole.TEACHER) {
      if (!user.teacherId) return [];
      const courseIds =
        await this.coursesService.getCourseObjectIdsForTeacher(user.teacherId);
      if (!courseIds.length) return [];
      return q
        .where({ courseId: { $in: courseIds } })
        .exec();
    }

    return q.exec();
  }

  async findOne(id: string, user: AuthUser): Promise<StudentDocument | null> {
    const student = await this.studentModel
      .findById(id)
      .populate('courseId', 'name grade section schoolName teacherIds')
      .exec();
    if (!student) return null;
    await this.assertCanAccessStudent(user, student);
    return student;
  }

  async update(
    id: string,
    dto: UpdateStudentDto,
  ): Promise<StudentDocument | null> {
    const student = await this.studentModel.findById(id).exec();
    if (!student) return null;
    if (dto.courseId) {
      await this.coursesService.requireById(dto.courseId);
    }
    const payload = this.normalizeUpdateDto(dto);
    try {
      return await this.studentModel
        .findByIdAndUpdate(id, payload, { returnDocument: 'after' })
        .populate('courseId', 'name grade section schoolName')
        .exec();
    } catch (err: unknown) {
      if (this.isDuplicateKeyError(err)) {
        throw new ConflictException(
          'Ya existe un estudiante con esa cédula o código',
        );
      }
      throw new InternalServerErrorException(
        'No se pudo actualizar el estudiante',
      );
    }
  }

  async remove(id: string): Promise<boolean> {
    const result = await this.studentModel.findByIdAndDelete(id).exec();
    return !!result;
  }

  async assertTeacherOwnsStudent(
    teacherId: string,
    studentId: string,
  ): Promise<StudentDocument> {
    const student = await this.studentModel.findById(studentId).exec();
    if (!student) throw new NotFoundException('Estudiante no encontrado');
    const ok = await this.coursesService.teacherTeachesStudentCourse(
      teacherId,
      student.courseId,
    );
    if (!ok) throw new ForbiddenException('Este estudiante no pertenece a tus cursos');
    return student;
  }

  private async assertCanAccessStudent(
    user: AuthUser,
    student: StudentDocument,
  ): Promise<void> {
    if (user.role === UserRole.ADMIN) return;
    if (user.role === UserRole.TEACHER && user.teacherId) {
      const ok = await this.coursesService.teacherTeachesStudentCourse(
        user.teacherId,
        student.courseId,
      );
      if (!ok) throw new ForbiddenException('No puedes ver este estudiante');
      return;
    }
    throw new ForbiddenException();
  }

  private normalizeDto(dto: CreateStudentDto): Partial<Student> {
    return {
      courseId: new Types.ObjectId(dto.courseId),
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      documentId: dto.documentId.trim(),
      grade: dto.grade.trim(),
      section: dto.section.trim(),
      schoolName: dto.schoolName.trim(),
      guardianPhone: this.emptyToUndefined(dto.guardianPhone),
      community: this.emptyToUndefined(dto.community),
    };
  }

  private normalizeUpdateDto(dto: UpdateStudentDto): Partial<Student> {
    const emptyToUndefined = this.emptyToUndefined;
    const out: Partial<Student> = {
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      documentId: dto.documentId.trim(),
      grade: dto.grade.trim(),
      section: dto.section.trim(),
      schoolName: dto.schoolName.trim(),
      guardianPhone: emptyToUndefined(dto.guardianPhone),
      community: emptyToUndefined(dto.community),
    };
    if (dto.courseId) {
      out.courseId = new Types.ObjectId(dto.courseId);
    }
    return out;
  }

  private emptyToUndefined(v: string | undefined) {
    const t = v?.trim();
    return t === '' ? undefined : t;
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
