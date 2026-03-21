import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { AuthUser } from '../../auth/domain/auth-user';
import { UserRole } from '../../users/domain/user-role';
import { Student, StudentDocument } from '../../students/infrastructure/student.schema';
import { AssignStudentsDto } from '../dto/assign-students.dto';
import { AssignTeachersDto } from '../dto/assign-teachers.dto';
import { CreateCourseDto } from '../dto/create-course.dto';
import type { WeeklyScheduleDto } from '../dto/time-slot.dto';
import { UpdateCourseDto } from '../dto/update-course.dto';
import { Course, CourseDocument } from '../infrastructure/course.schema';

@Injectable()
export class CoursesService {
  constructor(
    @InjectModel(Course.name)
    private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<StudentDocument>,
  ) {}

  private timeToMinutes(t: string): number {
    const [h, m] = t.split(':').map((x) => Number(x));
    if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
    return h * 60 + m;
  }

  private normalizeWeekly(
    raw?: WeeklyScheduleDto | null,
  ): Course['weeklySchedule'] {
    const keys = ['mon', 'tue', 'wed', 'thu', 'fri'] as const;
    const out: Course['weeklySchedule'] = {
      mon: [],
      tue: [],
      wed: [],
      thu: [],
      fri: [],
    };
    if (!raw) return out;
    for (const k of keys) {
      const slots = raw[k] ?? [];
      for (const s of slots) {
        if (!s?.start?.trim() || !s?.end?.trim()) continue;
        const start = s.start.trim();
        const end = s.end.trim();
        const a = this.timeToMinutes(start);
        const b = this.timeToMinutes(end);
        if (Number.isNaN(a) || Number.isNaN(b) || b <= a) {
          throw new BadRequestException(
            `Franja inválida en ${k}: la hora de fin debe ser mayor que la de inicio (${start}–${end})`,
          );
        }
        out[k].push({ start, end });
      }
    }
    return out;
  }

  async create(dto: CreateCourseDto): Promise<CourseDocument> {
    const doc = new this.courseModel({
      name: dto.name.trim(),
      grade: dto.grade.trim(),
      section: dto.section.trim(),
      institution: dto.institution,
      weeklySchedule: this.normalizeWeekly(dto.weeklySchedule),
      teacherIds: [],
      studentIds: [],
      coverImageUrl: dto.coverImageUrl?.trim() || undefined,
    });
    return doc.save();
  }

  async update(id: string, dto: UpdateCourseDto): Promise<CourseDocument> {
    const course = await this.requireById(id);
    if (dto.name !== undefined) course.name = dto.name.trim();
    if (dto.grade !== undefined) course.grade = dto.grade.trim();
    if (dto.section !== undefined) course.section = dto.section.trim();
    if (dto.institution !== undefined) course.institution = dto.institution;
    if (dto.weeklySchedule !== undefined) {
      course.weeklySchedule = this.normalizeWeekly(dto.weeklySchedule);
    }
    if (dto.coverImageUrl !== undefined) {
      course.coverImageUrl = dto.coverImageUrl.trim();
    }
    await course.save();
    return this.requireById(id);
  }

  async findAll(): Promise<CourseDocument[]> {
    return this.courseModel
      .find()
      .populate('teacherIds', 'firstName lastName photoUrl')
      .sort({ grade: 1, section: 1, name: 1 })
      .exec();
  }

  async findForTeacher(teacherId: string): Promise<CourseDocument[]> {
    const tid = new Types.ObjectId(teacherId);
    return this.courseModel
      .find({ teacherIds: tid })
      .populate('teacherIds', 'firstName lastName photoUrl')
      .sort({ grade: 1, section: 1, name: 1 })
      .exec();
  }

  async findById(id: string): Promise<CourseDocument | null> {
    return this.courseModel
      .findById(id)
      .populate('teacherIds', 'firstName lastName photoUrl')
      .exec();
  }

  async requireById(id: string): Promise<CourseDocument> {
    const c = await this.findById(id);
    if (!c) throw new NotFoundException('Curso no encontrado');
    return c;
  }

  async assignTeachers(
    courseId: string,
    dto: AssignTeachersDto,
  ): Promise<CourseDocument> {
    const course = await this.requireById(courseId);
    course.teacherIds = dto.teacherIds.map((id) => new Types.ObjectId(id));
    return course.save();
  }

  async removeStudentFromAllCourses(studentId: string): Promise<void> {
    const sid = new Types.ObjectId(studentId);
    await this.courseModel
      .updateMany({ studentIds: sid }, { $pull: { studentIds: sid } })
      .exec();
  }

  async assignStudents(
    courseId: string,
    dto: AssignStudentsDto,
  ): Promise<CourseDocument> {
    const course = await this.requireById(courseId);
    const unique = [...new Set(dto.studentIds)];
    for (const sid of unique) {
      const exists = await this.studentModel.exists({ _id: sid });
      if (!exists) {
        throw new NotFoundException(`Estudiante no encontrado: ${sid}`);
      }
    }
    course.studentIds = unique.map((id) => new Types.ObjectId(id));
    return course.save();
  }

  async getCourseObjectIdsForTeacher(
    teacherId: string,
  ): Promise<Types.ObjectId[]> {
    const courses = await this.findForTeacher(teacherId);
    return courses.map((c) => c._id as Types.ObjectId);
  }

  /** Estudiantes matriculados en al menos un curso del docente (sin duplicados). */
  async getStudentObjectIdsForTeacher(
    teacherId: string,
  ): Promise<Types.ObjectId[]> {
    const courses = await this.findForTeacher(teacherId);
    const set = new Set<string>();
    for (const c of courses) {
      for (const sid of c.studentIds ?? []) {
        set.add(String(sid));
      }
    }
    return [...set].map((id) => new Types.ObjectId(id));
  }

  async teacherTeachesCourse(
    teacherId: string,
    courseId: string,
  ): Promise<boolean> {
    const c = await this.courseModel
      .findOne({
        _id: new Types.ObjectId(courseId),
        teacherIds: new Types.ObjectId(teacherId),
      })
      .exec();
    return !!c;
  }

  /** El docente imparte algún curso donde está matriculado el estudiante. */
  async studentEnrolledInCourse(
    courseId: string,
    studentId: string,
  ): Promise<boolean> {
    const c = await this.courseModel
      .findOne({
        _id: new Types.ObjectId(courseId),
        studentIds: new Types.ObjectId(studentId),
      })
      .exec();
    return !!c;
  }

  async teacherTeachesStudent(
    teacherId: string,
    studentId: string,
  ): Promise<boolean> {
    const sid = new Types.ObjectId(studentId);
    const tid = new Types.ObjectId(teacherId);
    const c = await this.courseModel
      .findOne({
        teacherIds: tid,
        studentIds: sid,
      })
      .exec();
    return !!c;
  }

  async findCoursesContainingStudentId(
    studentId: string,
  ): Promise<CourseDocument[]> {
    const sid = new Types.ObjectId(studentId);
    return this.courseModel
      .find({ studentIds: sid })
      .sort({ grade: 1, section: 1, name: 1 })
      .exec();
  }

  async findCoursesContainingStudentIdForTeacher(
    studentId: string,
    teacherId: string,
  ): Promise<CourseDocument[]> {
    const sid = new Types.ObjectId(studentId);
    const tid = new Types.ObjectId(teacherId);
    return this.courseModel
      .find({ studentIds: sid, teacherIds: tid })
      .sort({ grade: 1, section: 1, name: 1 })
      .exec();
  }

  /** Para alertas: mapa estudiante -> ids de curso (según alcance admin o docente). */
  async buildStudentCourseIdsMap(user: AuthUser): Promise<Map<string, string[]>> {
    const map = new Map<string, string[]>();
    type Q = Record<string, unknown>;
    let query: Q = {};
    if (user.role === UserRole.TEACHER && user.teacherId) {
      query = { teacherIds: new Types.ObjectId(user.teacherId) };
    } else if (user.role !== UserRole.ADMIN) {
      return map;
    }
    const courses = await this.courseModel.find(query).select('studentIds').lean().exec();
    for (const c of courses) {
      const cid = String(c._id);
      for (const sid of c.studentIds ?? []) {
        const k = String(sid);
        const arr = map.get(k) ?? [];
        arr.push(cid);
        map.set(k, arr);
      }
    }
    return map;
  }

  /** Quita al docente de todos los cursos (p. ej. al eliminar su cuenta). */
  async removeTeacherFromAllCourses(teacherId: string): Promise<void> {
    const tid = new Types.ObjectId(teacherId);
    await this.courseModel
      .updateMany({ teacherIds: tid }, { $pull: { teacherIds: tid } })
      .exec();
  }
}
