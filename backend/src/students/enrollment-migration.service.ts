import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Course, CourseDocument } from '../courses/infrastructure/course.schema';
import { Student, StudentDocument } from './infrastructure/student.schema';

/**
 * Migra datos antiguos: Student.courseId -> Course.studentIds y elimina courseId.
 * Idempotente: $addToSet evita duplicados en cursos.
 */
@Injectable()
export class EnrollmentMigrationService implements OnModuleInit {
  private readonly logger = new Logger(EnrollmentMigrationService.name);

  constructor(
    @InjectModel(Student.name)
    private readonly studentModel: Model<StudentDocument>,
    @InjectModel(Course.name)
    private readonly courseModel: Model<CourseDocument>,
  ) {}

  async onModuleInit(): Promise<void> {
    const coll = this.studentModel.collection;
    const withLegacy = await coll.countDocuments({
      courseId: { $exists: true, $ne: null },
    });
    if (withLegacy === 0) return;

    this.logger.log(
      `Migrando matrículas desde courseId (${withLegacy} estudiantes)…`,
    );

    const cursor = coll.find({ courseId: { $exists: true, $ne: null } });
    for await (const doc of cursor) {
      const sid = doc._id;
      const cid = doc.courseId;
      await this.courseModel.updateOne(
        { _id: cid },
        { $addToSet: { studentIds: sid } },
      );
    }

    await coll.updateMany(
      { courseId: { $exists: true } },
      { $unset: { courseId: '' } },
    );

    this.logger.log('Migración de matrículas completada.');
  }
}
