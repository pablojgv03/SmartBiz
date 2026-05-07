import { Controller, Get, Post, Patch, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { InsightsService } from './insights.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

interface AuthUser {
  id: string;
  businessId: string;
}

@ApiTags('Insights')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('insights')
export class InsightsController {
  constructor(private readonly insightsService: InsightsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all insights' })
  findAll(@CurrentUser() user: AuthUser, @Query('unread') unread?: string) {
    return this.insightsService.findAll(user.businessId, unread === 'true');
  }

  @Post('generate')
  @ApiOperation({ summary: 'Generate new AI insights' })
  generate(@CurrentUser() user: AuthUser) {
    return this.insightsService.generate(user.businessId);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark insight as read' })
  markAsRead(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.insightsService.markAsRead(user.businessId, id);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all insights as read' })
  markAllAsRead(@CurrentUser() user: AuthUser) {
    return this.insightsService.markAllAsRead(user.businessId);
  }
}
