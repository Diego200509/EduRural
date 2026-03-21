import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../auth/decorators/roles.decorator';
import type { AuthUser } from '../../auth/domain/auth-user';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { UserRole } from '../../users/domain/user-role';
import { SummaryQueryDto } from '../dto/summary-query.dto';
import { ReportsService } from '../application/reports.service';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('summary')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  summary(@CurrentUser() user: AuthUser, @Query() query: SummaryQueryDto) {
    return this.reportsService.getSummary(user, query.dateFrom, query.dateTo);
  }
}
