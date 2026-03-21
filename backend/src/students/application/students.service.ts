import {
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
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
    const payload: Partial<Student> = {
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      documentId: dto.documentId.trim(),
      grade: '',
      section: '',
      schoolName: '',
      guardianPhone: this.emptyToUndefined(dto.guardianPhone),
      community: this.emptyToUndefined(dto.community),
      photoUrl: dto.photoUrl?.trim() || undefined,
    };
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
    const q = this.studentModel.find().sort({ createdAt: -1 });

    if (user.role === UserRole.TEACHER) {
      if (!user.teacherId) return [];
      const studentIds =
        await this.coursesService.getStudentObjectIdsForTeacher(user.teacherId);
      if (!studentIds.length) return [];
      return q.where({ _id: { $in: studentIds } }).exec();
    }

    return q.exec();
  }

  async findOne(id: string, user: AuthUser): Promise<StudentDocument | null> {
    const student = await this.studentModel.findById(id).exec();
    if (!student) return null;
    await this.assertCanAccessStudent(user, student);
    return student;
  }

  async listEnrolledCourses(id: string, user: AuthUser) {
    const student = await this.studentModel.findById(id).exec();
    if (!student) throw new NotFoundException('Estudiante no encontrado');
    await this.assertCanAccessStudent(user, student);
    if (user.role === UserRole.ADMIN) {
      return this.coursesService.findCoursesContainingStudentId(id);
    }
    if (user.role === UserRole.TEACHER && user.teacherId) {
      return this.coursesService.findCoursesContainingStudentIdForTeacher(
        id,
        user.teacherId,
      );
    }
    throw new ForbiddenException();
  }

  async update(
    id: string,
    dto: UpdateStudentDto,
  ): Promise<StudentDocument | null> {
    const student = await this.studentModel.findById(id).exec();
    if (!student) return null;
    const payload: Partial<Student> = {
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      documentId: dto.documentId.trim(),
      guardianPhone: this.emptyToUndefined(dto.guardianPhone),
      community: this.emptyToUndefined(dto.community),
    };
    if (dto.photoUrl !== undefined) {
      payload.photoUrl = dto.photoUrl.trim();
    }
    try {
      return await this.studentModel
        .findByIdAndUpdate(id, payload, { returnDocument: 'after' })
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
    if (!result) return false;
    await this.coursesService.removeStudentFromAllCourses(String(result._id));
    return true;
  }

  async assertTeacherOwnsStudent(
    teacherId: string,
    studentId: string,
  ): Promise<StudentDocument> {
    const student = await this.studentModel.findById(studentId).exec();
    if (!student) throw new NotFoundException('Estudiante no encontrado');
    const ok = await this.coursesService.teacherTeachesStudent(
      teacherId,
      studentId,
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
      const ok = await this.coursesService.teacherTeachesStudent(
        user.teacherId,
        String(student._id),
      );
      if (!ok) throw new ForbiddenException('No puedes ver este estudiante');
      return;
    }
    throw new ForbiddenException();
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
