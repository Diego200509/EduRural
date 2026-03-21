import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AssignTeachersDto } from '../dto/assign-teachers.dto';
import { CreateCourseDto } from '../dto/create-course.dto';
import { Course, CourseDocument } from '../infrastructure/course.schema';

@Injectable()
export class CoursesService {
  constructor(
    @InjectModel(Course.name)
    private readonly courseModel: Model<CourseDocument>,
  ) {}

  async create(dto: CreateCourseDto): Promise<CourseDocument> {
    const doc = new this.courseModel({
      name: dto.name.trim(),
      grade: dto.grade.trim(),
      section: dto.section.trim(),
      schoolName: dto.schoolName.trim(),
      teacherIds: [],
    });
    return doc.save();
  }

  async findAll(): Promise<CourseDocument[]> {
    return this.courseModel
      .find()
      .populate('teacherIds', 'firstName lastName')
      .sort({ grade: 1, section: 1, name: 1 })
      .exec();
  }

  async findForTeacher(teacherId: string): Promise<CourseDocument[]> {
    const tid = new Types.ObjectId(teacherId);
    return this.courseModel
      .find({ teacherIds: tid })
      .sort({ grade: 1, section: 1, name: 1 })
      .exec();
  }

  async findById(id: string): Promise<CourseDocument | null> {
    return this.courseModel.findById(id).populate('teacherIds').exec();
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

  async getCourseObjectIdsForTeacher(
    teacherId: string,
  ): Promise<Types.ObjectId[]> {
    const courses = await this.findForTeacher(teacherId);
    return courses.map((c) => c._id as Types.ObjectId);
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

  async teacherTeachesStudentCourse(
    teacherId: string,
    studentCourseId: Types.ObjectId,
  ): Promise<boolean> {
    const c = await this.courseModel
      .findOne({
        _id: studentCourseId,
        teacherIds: new Types.ObjectId(teacherId),
      })
      .exec();
    return !!c;
  }
}
