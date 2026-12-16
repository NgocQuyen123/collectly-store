import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import { CampaignsService } from './campaigns.service';
import { AudiencePreviewDto, CampaignDto } from './dto/campaign.dto';

@Controller('admin/campaigns')
@StaffAccess('marketing')
export class CampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}

  @Get()
  list() {
    return this.campaigns.list();
  }

  @Post('audience-preview')
  previewAudience(@Body() dto: AudiencePreviewDto) {
    return this.campaigns.previewAudience(dto.audience);
  }

  @Post()
  create(@Body() dto: CampaignDto, @CurrentUser() user: TokenPayload) {
    return this.campaigns.create(dto, user.sub);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: CampaignDto) {
    return this.campaigns.update(id, dto);
  }

  @Post(':id/send')
  send(@Param('id') id: string) {
    return this.campaigns.send(id);
  }

  @Patch(':id/cancel')
  cancel(@Param('id') id: string) {
    return this.campaigns.cancel(id);
  }
}
