import { Injectable, NotFoundException } from '@nestjs/common';
import { CategoriesService } from '../categories/categories.service';
import { ProductsService } from '../products/products.service';
import {
  CATEGORY_SECTIONS,
  descendantIds,
  StoreSectionView,
} from './category-sections';
import { ShelfProductSource, toShelfProduct } from './store-shelf-product';

/** Section của trang danh mục: tất cả / mới nhất / nổi bật — tính từ sản phẩm của danh mục (gồm danh mục con). */
@Injectable()
export class CategoryStoreService {
  constructor(
    private readonly products: ProductsService,
    private readonly categories: CategoriesService,
  ) {}

  async listSections(categoryId: string): Promise<StoreSectionView[]> {
    const page = await this.categories.findByIdOrNull(categoryId);
    if (!page) throw new NotFoundException('Không tìm thấy danh mục');
    const ids = [...descendantIds(categoryId, await this.categories.findAll())];

    const sections = await Promise.all(
      CATEGORY_SECTIONS.map(async (section, index) => {
        const items = await this.products.findActiveInCategories(
          ids,
          section.limit,
          { featuredOnly: section.key === 'featured' },
        );
        return {
          key: section.key,
          title: section.title,
          subtitle: section.subtitle,
          navLabel: section.navLabel,
          cardStyle: section.cardStyle,
          sortOrder: index,
          isActive: true,
          products: (items as unknown as ShelfProductSource[]).map((item) =>
            toShelfProduct(item),
          ),
          cards: [],
        } satisfies StoreSectionView;
      }),
    );
    return sections.filter((section) => section.products.length > 0);
  }
}
