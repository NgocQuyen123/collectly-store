import { Module } from '@nestjs/common';
import { CloudinaryModule } from '../common/cloudinary/cloudinary.module';
import { UsersModule } from '../users/users.module';
import { AdminMediaController } from './admin-media.controller';
import { MediaLibraryService } from './media-library.service';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';

@Module({
  imports: [CloudinaryModule, UsersModule],
  controllers: [MediaController, AdminMediaController],
  providers: [MediaService, MediaLibraryService],
})
export class MediaModule {}
