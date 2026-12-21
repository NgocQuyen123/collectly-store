import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../common/auth/current-user.decorator';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import {
  AdminProductPageQueryDto,
  ProductIdsDto,
} from '../products/dto/admin-product.dto';
import { CatalogDeletionService } from './catalog-deletion.service';
import { CatalogTransferService } from './catalog-transfer.service';
import 'multer';

@Controller()
@StaffAccess('products')
export class CatalogController {
  constructor(
    private readonly deletion: CatalogDeletionService,
    private readonly transfer: CatalogTransferService,
  ) {}

  @Delete('categories/:id')
  deleteCategory(@Param('id') id: string) {
    return this.deletion.deleteCategory(id);
  }

  @Delete('brands/:id')
  deleteBrand(@Param('id') id: string) {
    return this.deletion.deleteBrand(id);
  }

  @Delete('products/:id')
  deleteProduct(@Param('id') id: string) {
    return this.deletion.deleteProduct(id);
  }

  @Post('admin/catalog/products/bulk-delete')
  @HttpCode(200)
  deleteProducts(@Body() dto: ProductIdsDto) {
    return this.deletion.deleteProducts(dto.ids);
  }

  @Get('admin/catalog/products/export')
  exportProducts(
    @Query() query: AdminProductPageQueryDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.transfer.exportProducts(query, user.sub);
  }

  @Post('admin/catalog/products/import')
  @HttpCode(200)
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  importProducts(
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.transfer.importProducts(file, user.sub);
  }
}
