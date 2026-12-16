import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { StaffAccess } from '../common/auth/permissions';
import { CategoryStoreService } from './category-store.service';
import {
  ReorderShelvesDto,
  ShelfVisibilityDto,
  StoreShelfDto,
} from './dto/store-shelf.dto';
import { StoreShelvesService } from './store-shelves.service';

@Controller('store-shelves')
export class StoreShelvesController {
  constructor(
    private readonly shelves: StoreShelvesService,
    private readonly categoryStore: CategoryStoreService,
  ) {}

  /** Kệ trang Cửa Hàng `/cua-hang`. */
  @Get()
  list() {
    return this.shelves.listPublic();
  }

  /** Section trang danh mục `/cua-hang/<slug>`: tất cả / mới nhất / nổi bật. */
  @Get('categories/:categoryId')
  listForCategory(@Param('categoryId') categoryId: string) {
    return this.categoryStore.listSections(categoryId);
  }
}

@Controller('admin/store-shelves')
@StaffAccess('marketing')
export class AdminStoreShelvesController {
  constructor(private readonly shelves: StoreShelvesService) {}

  @Get()
  list() {
    return this.shelves.listForAdmin();
  }

  @Post()
  create(@Body() dto: StoreShelfDto) {
    return this.shelves.create(dto);
  }

  @Patch('order')
  reorder(@Body() dto: ReorderShelvesDto) {
    return this.shelves.reorder(dto);
  }

  @Patch(':id/visibility')
  setVisibility(@Param('id') id: string, @Body() dto: ShelfVisibilityDto) {
    return this.shelves.setVisibility(id, dto.isActive);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: StoreShelfDto) {
    return this.shelves.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.shelves.remove(id);
  }
}
