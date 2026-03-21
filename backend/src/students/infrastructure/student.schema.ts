import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type StudentDocument = HydratedDocument<Student>;

@Schema({ timestamps: true, collection: 'students' })
export class Student {
  @Prop({ required: true, trim: true })
  firstName!: string;

  @Prop({ required: true, trim: true })
  lastName!: string;

  @Prop({ trim: true, sparse: true, unique: true })
  documentId?: string;

  @Prop({ required: true, trim: true })
  grade!: string;

  @Prop({ trim: true })
  section?: string;

  @Prop({ required: true, trim: true })
  schoolName!: string;

  @Prop({ trim: true })
  guardianPhone?: string;

  @Prop({ trim: true })
  community?: string;
}

export const StudentSchema = SchemaFactory.createForClass(Student);
