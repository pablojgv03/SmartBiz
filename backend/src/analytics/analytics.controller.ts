import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

interface AuthUser {
  id: string;
  businessId: string;
}

@ApiTags('Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard KPIs' })
  getDashboardKpis(@CurrentUser() user: AuthUser) {
    return this.analyticsService.getDashboardKpis(user.businessId);
  }

  @Get('revenue')
  @ApiOperation({ summary: 'Get revenue chart data' })
  @ApiQuery({ name: 'period', required: false, enum: ['week', 'month', 'year'] })
  getRevenueChart(
    @CurrentUser() user: AuthUser,
    @Query('period') period?: 'week' | 'month' | 'year',
  ) {
    return this.analyticsService.getRevenueChart(user.businessId, period);
  }

  @Get('top-products')
  @ApiOperation({ summary: 'Get top selling products' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getTopProducts(@CurrentUser() user: AuthUser, @Query('limit') limit?: number) {
    return this.analyticsService.getTopProducts(user.businessId, limit);
  }

  @Get('by-day')
  @ApiOperation({ summary: 'Get sales grouped by day of week (last 30 days)' })
  getSalesByDay(@CurrentUser() user: AuthUser) {
    return this.analyticsService.getSalesByDayOfWeek(user.businessId);
  }

  @Get('by-hour')
  @ApiOperation({ summary: 'Get sales grouped by hour (last 30 days)' })
  getSalesByHour(@CurrentUser() user: AuthUser) {
    return this.analyticsService.getSalesByHour(user.businessId);
  }
}
