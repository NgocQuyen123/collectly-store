import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../common/auth/current-user.decorator';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import { DeleteMediaDto, ListMediaDto } from './dto/media-library.dto';
import { MediaLibraryService } from './media-library.service';
import 'multer';

/** Thư viện ảnh admin: mọi nhân viên xem/tải lên/chọn ảnh; chỉ admin được xoá. */
@Controller('admin/media')
export class AdminMediaController {
  constructor(private readonly library: MediaLibraryService) {}

  @Get()
  @StaffAccess('any')
  list(@Query() query: ListMediaDto) {
    return this.library.list(query);
  }

  @Post()
  @StaffAccess('any')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.library.upload(user.sub, file);
  }

  @Delete()
  @StaffAccess()
  remove(@Query() dto: DeleteMediaDto) {
    return this.library.remove(dto);
  }
}
