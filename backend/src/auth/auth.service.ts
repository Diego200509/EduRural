import { Injectable, UnauthorizedException } from '@nestjs/common';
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

    let teacherId: string | undefined;
    if (user.role === UserRole.TEACHER) {
      const teacher = await this.teachersService.findByUserId(String(user._id));
      teacherId = teacher ? String(teacher._id) : undefined;
    }

    return {
      accessToken,
      user: {
        ...this.usersService.toPublic(user),
        teacherId,
      },
    };
  }

  async me(userId: string) {
    const user = await this.usersService.findById(userId);
    if (!user) throw new UnauthorizedException();
    let teacherId: string | undefined;
    if (user.role === UserRole.TEACHER) {
      const teacher = await this.teachersService.findByUserId(String(user._id));
      teacherId = teacher ? String(teacher._id) : undefined;
    }
    return {
      ...this.usersService.toPublic(user),
      teacherId,
    };
  }
}
