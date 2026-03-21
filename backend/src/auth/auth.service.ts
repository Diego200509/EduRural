import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { TeachersService } from '../teachers/application/teachers.service';
import { UserRole } from '../users/domain/user-role';
import { UsersService } from '../users/application/users.service';
import { LoginDto } from './dto/login.dto';
import type { JwtPayload } from './strategies/jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly teachersService: TeachersService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }
    const ok = await this.usersService.validatePassword(user, dto.password);
    if (!ok) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }

    const payload: JwtPayload = {
      sub: String(user._id),
      email: user.email,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    const publicUser = this.usersService.toPublic(user);
    let teacherId: string | undefined;
    let photoUrl = publicUser.photoUrl;
    if (user.role === UserRole.TEACHER) {
      const teacher = await this.teachersService.findByUserId(String(user._id));
      if (teacher) {
        teacherId = String(teacher._id);
        if (teacher.photoUrl?.trim()) photoUrl = teacher.photoUrl.trim();
      }
    }

    return {
      accessToken,
      user: {
        ...publicUser,
        teacherId,
        photoUrl,
      },
    };
  }

  async me(userId: string) {
    const user = await this.usersService.findById(userId);
    if (!user) throw new UnauthorizedException();
    const publicUser = this.usersService.toPublic(user);
    let teacherId: string | undefined;
    let photoUrl = publicUser.photoUrl;
    if (user.role === UserRole.TEACHER) {
      const teacher = await this.teachersService.findByUserId(String(user._id));
      if (teacher) {
        teacherId = String(teacher._id);
        if (teacher.photoUrl?.trim()) photoUrl = teacher.photoUrl.trim();
      }
    }
    return {
      ...publicUser,
      teacherId,
      photoUrl,
    };
  }

  async patchMyPhoto(userId: string, photoUrlRaw: string) {
    const user = await this.usersService.findById(userId);
    if (!user) throw new UnauthorizedException();
    const value = photoUrlRaw.trim();

    if (user.role === UserRole.TEACHER) {
      const teacher = await this.teachersService.findByUserId(String(user._id));
      if (!teacher) throw new NotFoundException('Perfil de docente no encontrado');
      teacher.photoUrl = value;
      await teacher.save();
    } else {
      user.photoUrl = value;
      await user.save();
    }

    return this.me(userId);
  }
}
