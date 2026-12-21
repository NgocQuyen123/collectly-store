import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotificationsModule } from '../notifications/notifications.module';
import { OrdersModule } from '../orders/orders.module';
import { UsersModule } from '../users/users.module';
import { CampaignSchedulerJob } from './campaign-scheduler.job';
import { CampaignsController } from './campaigns.controller';
import { CampaignsService } from './campaigns.service';
import { Campaign, CampaignSchema } from './schemas/campaign.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Campaign.name, schema: CampaignSchema },
    ]),
    UsersModule,
    OrdersModule,
    NotificationsModule,
  ],
  controllers: [CampaignsController],
  providers: [CampaignsService, CampaignSchedulerJob],
})
export class CampaignsModule {}
