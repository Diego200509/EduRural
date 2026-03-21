import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SchoolInstitution } from '../domain/school-institution.enum';
import { Course, CourseDocument } from '../infrastructure/course.schema';

const emptyWeek = {
  mon: [],
  tue: [],
  wed: [],
  thu: [],
  fri: [],
};

const VALID_INSTITUTIONS = Object.values(SchoolInstitution);

@Injectable()
export class CourseDataMigrationService implements OnModuleInit {
  private readonly logger = new Logger(CourseDataMigrationService.name);

  constructor(
    @InjectModel(Course.name)
    private readonly courseModel: Model<CourseDocument>,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      const fallback = SchoolInstitution.UE_QUISAPINCHA;
      await this.courseModel.updateMany(
        {
          $or: [
            { institution: { $exists: false } },
            { institution: null },
            { institution: { $nin: VALID_INSTITUTIONS } },
          ],
        },
        { $set: { institution: fallback } },
      );
      await this.courseModel.updateMany(
        { weeklySchedule: { $exists: false } },
        { $set: { weeklySchedule: emptyWeek } },
      );
      await this.courseModel.updateMany({}, { $unset: { schoolName: 1 } });
    } catch (e) {
      this.logger.warn(`Migración de cursos (no crítica): ${String(e)}`);
    }
  }
}
