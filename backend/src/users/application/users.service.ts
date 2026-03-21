import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
      photoUrl: user.photoUrl?.trim() || undefined,
    };
  }

  async updateUser(
    id: string,
    patch: {
      email: string;
      firstName: string;
      lastName: string;
      password?: string;
    },
  ): Promise<UserDocument> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }
    const email = patch.email.toLowerCase().trim();
    const taken = await this.userModel
      .findOne({ email, _id: { $ne: user._id } })
      .exec();
    if (taken) {
      throw new ConflictException('Ya existe un usuario con ese correo');
    }
    user.email = email;
    user.firstName = patch.firstName.trim();
    user.lastName = patch.lastName.trim();
    if (patch.password !== undefined && patch.password.length > 0) {
      user.passwordHash = await bcrypt.hash(patch.password, SALT_ROUNDS);
    }
    return user.save();
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await this.userModel.findByIdAndDelete(id).exec();
    return !!result;
  }
}
