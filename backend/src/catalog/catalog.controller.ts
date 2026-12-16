import { Controller, Delete, Param } from '@nestjs/common';
import { StaffAccess } from '../common/auth/permissions';
import { CatalogDeletionService } from './catalog-deletion.service';

@Controller()
@StaffAccess('products')
export class CatalogController {
  constructor(private readonly deletion: CatalogDeletionService) {}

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
}
