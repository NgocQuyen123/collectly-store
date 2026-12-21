import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { StaffAccess } from '../common/auth/permissions';
import {
  AdminProductPageQueryDto,
  BulkProductsDto,
} from './dto/admin-product.dto';
import { CreateProductDto } from './dto/create-product.dto';
import {
  AdminProductsQueryDto,
  ListProductsQueryDto,
} from './dto/list-products-query.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductAdminService } from './product-admin.service';
import { ProductCatalogService } from './product-catalog.service';
import { ProductsService } from './products.service';
import 'multer';

/** Sản phẩm phía khách: danh sách, tìm kiếm, lọc, chi tiết. */
@Controller('products')
export class ProductsController {
  constructor(
    private readonly products: ProductsService,
    private readonly catalog: ProductCatalogService,
  ) {}

  @Get()
  list(@Query() query: ListProductsQueryDto) {
    return this.catalog.list(query);
  }

  @Get('suggest')
  suggest(@Query('q') q?: string) {
    return this.catalog.suggest(typeof q === 'string' ? q : undefined);
  }

  @Get('facets')
  facets() {
    return this.catalog.facets();
  }

  @Post('upload')
  @HttpCode(200)
  @StaffAccess('products')
  @UseInterceptors(FileInterceptor('file'))
  uploadImage(@UploadedFile() file?: Express.Multer.File) {
    return this.products.uploadImage(file);
  }

  @Post('upload-multiple')
  @HttpCode(200)
  @StaffAccess('products')
  @UseInterceptors(FilesInterceptor('files', 10))
  uploadMultipleImages(@UploadedFiles() files?: Express.Multer.File[]) {
    return this.products.uploadImages(files);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.catalog.findVisible(id);
  }

  @Get(':id/related')
  related(@Param('id') id: string) {
    return this.catalog.related(id);
  }

  @Post(':id/view')
  @HttpCode(200)
  recordView(@Param('id') id: string) {
    return this.catalog.recordView(id);
  }

  @Post()
  @StaffAccess('products')
  create(@Body() dto: CreateProductDto) {
    return this.products.create(dto);
  }

  @Patch(':id')
  @StaffAccess('products')
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.products.update(id, dto);
  }
}

/** Danh sách/chi tiết sản phẩm cho trang quản trị (gồm sản phẩm đang ẩn). */
@Controller('admin/products')
@StaffAccess('products')
export class AdminProductsController {
  constructor(
    private readonly products: ProductsService,
    private readonly admin: ProductAdminService,
  ) {}

  /** Danh sách gọn (chọn sản phẩm ở kệ, chiến dịch…), không phân trang. */
  @Get()
  list(@Query() query: AdminProductsQueryDto) {
    return this.products.findForAdmin(query);
  }

  /** Bảng quản lý sản phẩm: phân trang + lọc tồn kho/trạng thái/danh mục. */
  @Get('page')
  page(@Query() query: AdminProductPageQueryDto) {
    return this.admin.page(query);
  }

  @Post('bulk')
  @HttpCode(200)
  bulk(@Body() dto: BulkProductsDto) {
    return this.admin.bulk(dto);
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    return this.products.findOne(id);
  }

  @Post(':id/duplicate')
  duplicate(@Param('id') id: string) {
    return this.admin.duplicate(id);
  }
}
