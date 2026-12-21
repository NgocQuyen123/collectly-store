import { Global, Module } from '@nestjs/common';
import { MailService } from './mail.service';

/** Hạ tầng email dùng chung (global để mọi module nghiệp vụ inject được). */
@Global()
@Module({
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
