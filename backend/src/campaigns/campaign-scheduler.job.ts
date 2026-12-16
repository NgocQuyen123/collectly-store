import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { CampaignsService } from './campaigns.service';

const INTERVAL_MS = 60_000;

/** Job nền: mỗi phút gửi các chiến dịch hẹn giờ đã tới hạn (UC37). */
@Injectable()
export class CampaignSchedulerJob implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CampaignSchedulerJob.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly campaigns: CampaignsService) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.run(), INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async run() {
    const due = await this.campaigns.findDue().catch(() => []);
    for (const campaign of due) {
      try {
        await this.campaigns.send(campaign._id.toString());
      } catch (error) {
        this.logger.warn(
          `Campaign ${campaign._id.toString()} not sent: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }
}
