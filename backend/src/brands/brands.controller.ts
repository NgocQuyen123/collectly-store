import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { StaffAccess } from '../common/auth/permissions';
import { BrandsService } from './brands.service';
import { CreateBrandDto, UpdateBrandDto } from './dto/brand.dto';
import 'multer';

@Controller('brands')
export class BrandsController {
  constructor(private readonly brands: BrandsService) {}

  @Get()
  findAll() {
    return this.brands.findAll();
  }

  @Post('upload')
  @HttpCode(200)
  @StaffAccess('products')
  @UseInterceptors(FileInterceptor('file'))
  uploadLogo(@UploadedFile() file?: Express.Multer.File) {
    return this.brands.uploadLogo(file);
  }

  @Post()
  @StaffAccess('products')
  create(@Body() dto: CreateBrandDto) {
    return this.brands.create(dto);
  }

  @Patch(':id')
  @StaffAccess('products')
  update(@Param('id') id: string, @Body() dto: UpdateBrandDto) {
    return this.brands.update(id, dto);
  }
}
