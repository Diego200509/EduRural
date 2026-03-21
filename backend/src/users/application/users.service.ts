import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model } from 'mongoose';
import { UserRole } from '../domain/user-role';
import { User, UserDocument } from '../infrastructure/user.schema';

const SALT_ROUNDS = 10;

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.toLowerCase().trim() })
      .exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }

  async count(): Promise<number> {
    return this.userModel.countDocuments().exec();
  }

  async createUser(params: {
    email: string;
    password: string;
    role: UserRole;
    firstName: string;
    lastName: string;
  }): Promise<UserDocument> {
    const passwordHash = await bcrypt.hash(params.password, SALT_ROUNDS);
    const created = new this.userModel({
      email: params.email.toLowerCase().trim(),
      passwordHash,
      role: params.role,
      firstName: params.firstName.trim(),
      lastName: params.lastName.trim(),
    });
    return created.save();
  }

  async validatePassword(
    user: UserDocument,
    plain: string,
  ): Promise<boolean> {
    return bcrypt.compare(plain, user.passwordHash);
  }

  toPublic(user: UserDocument) {
    return {
      _id: String(user._id),
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
    };
  }
}
