import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CourseDocument = HydratedDocument<Course>;

@Schema({ timestamps: true, collection: 'courses' })
export class Course {
  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true, trim: true })
  grade!: string;

  @Prop({ required: true, trim: true })
  section!: string;

  @Prop({ required: true, trim: true })
  schoolName!: string;

  @Prop({
    type: [{ type: Types.ObjectId, ref: 'Teacher' }],
    default: [],
  })
  teacherIds!: Types.ObjectId[];
}

export const CourseSchema = SchemaFactory.createForClass(Course);
