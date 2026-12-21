import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { ProductsService } from '../products/products.service';
import { StoreSectionView } from './category-sections';
import { ReorderShelvesDto, StoreShelfDto } from './dto/store-shelf.dto';
import { StoreShelf, StoreShelfDocument } from './schemas/store-shelf.schema';
import { normalizeShelfCards } from './store-shelf-card';
import {
  orderShelfProducts,
  ShelfProductSource,
  StoreShelfProduct,
  toShelfProduct,
} from './store-shelf-product';

type ShelfRecord = StoreShelf & { _id: Types.ObjectId };

const SORT = { sortOrder: 1, createdAt: 1 } as const;
/**
 * Chỉ kệ của trang Cửa Hàng: bản trước từng lưu kệ cho trang danh mục (có `categoryId`),
 * các bản ghi đó bị bỏ qua.
 */
const STORE_PAGE = { categoryId: null };

/** Kệ sản phẩm trang Cửa Hàng: thêm/sửa/xoá, sắp thứ tự, ẩn hiện; sản phẩm lấy qua `ProductsService`. */
@Injectable()
export class StoreShelvesService {
  constructor(
    @InjectModel(StoreShelf.name)
    private readonly shelves: Model<StoreShelfDocument>,
    private readonly products: ProductsService,
  ) {}

  /** Kệ đang bật, chỉ gồm sản phẩm đang bán, bỏ kệ rỗng. */
  async listPublic() {
    const records = await this.shelves
      .find({ ...STORE_PAGE, isActive: true })
      .sort(SORT)
      .lean<ShelfRecord[]>();
    const lookup = await this.loadProducts(records, true);
    return records
      .map((record) => this.present(record, lookup))
      .filter((shelf) => shelf.products.length > 0 || shelf.cards.length > 0);
  }

  /** Mọi kệ cho admin, kể cả sản phẩm đang ẩn để admin gỡ ra. */
  async listForAdmin() {
    const records = await this.shelves
      .find(STORE_PAGE)
      .sort(SORT)
      .lean<ShelfRecord[]>();
    const lookup = await this.loadProducts(records, false);
    return records.map((record) => this.present(record, lookup));
  }

  async create(dto: StoreShelfDto) {
    await this.assertValidContent(dto);
    const last = await this.shelves
      .findOne(STORE_PAGE)
      .sort({ sortOrder: -1 })
      .lean();
    const shelf = await this.shelves.create({
      ...this.toRecord(dto),
      sortOrder: last ? last.sortOrder + 1 : 0,
    });
    return shelf.toObject();
  }

  async update(id: string, dto: StoreShelfDto) {
    await this.assertValidContent(dto);
    const shelf = isValidObjectId(id)
      ? await this.shelves
          .findByIdAndUpdate(id, { $set: this.toRecord(dto) }, { new: true })
          .lean()
      : null;
    if (!shelf) throw new NotFoundException('Không tìm thấy kệ sản phẩm');
    return shelf;
  }

  async setVisibility(id: string, isActive: boolean) {
    const shelf = isValidObjectId(id)
      ? await this.shelves
          .findByIdAndUpdate(id, { $set: { isActive } }, { new: true })
          .lean()
      : null;
    if (!shelf) throw new NotFoundException('Không tìm thấy kệ sản phẩm');
    return shelf;
  }

  /** Sắp lại thứ tự: `ids` là toàn bộ kệ theo thứ tự mới. */
  async reorder(dto: ReorderShelvesDto) {
    const count = await this.shelves.countDocuments({
      ...STORE_PAGE,
      _id: { $in: dto.ids.map((id) => new Types.ObjectId(id)) },
    });
    const total = await this.shelves.countDocuments(STORE_PAGE);
    if (count !== dto.ids.length || count !== total) {
      throw new BadRequestException(
        'Danh sách kệ đã thay đổi, vui lòng tải lại trang',
      );
    }
    await this.shelves.bulkWrite(
      dto.ids.map((id, index) => ({
        updateOne: {
          filter: { _id: new Types.ObjectId(id) },
          update: { $set: { sortOrder: index } },
        },
      })),
    );
    return this.listForAdmin();
  }

  async remove(id: string) {
    const shelf = isValidObjectId(id)
      ? await this.shelves.findByIdAndDelete(id).lean()
      : null;
    if (!shelf) throw new NotFoundException('Không tìm thấy kệ sản phẩm');
    return { deleted: true };
  }

  private toRecord(dto: StoreShelfDto) {
    return {
      title: dto.title.trim(),
      subtitle: dto.subtitle?.trim() || undefined,
      productIds: (dto.productIds ?? []).map((id) => new Types.ObjectId(id)),
      cards: normalizeShelfCards(dto.cards),
      isActive: dto.isActive ?? true,
    };
  }

  private async assertValidContent(dto: StoreShelfDto) {
    const productIds = dto.productIds ?? [];
    if (!productIds.length && !dto.cards?.length) {
      throw new BadRequestException(
        'Kệ cần ít nhất một sản phẩm hoặc một thẻ quảng bá',
      );
    }
    if (!productIds.length) return;
    const found = await this.products.findByIds(productIds);
    if (found.length !== new Set(productIds).size) {
      throw new BadRequestException(
        'Có sản phẩm không tồn tại hoặc đã bị xoá, vui lòng chọn lại',
      );
    }
  }

  private present(
    record: ShelfRecord,
    lookup: Map<string, StoreShelfProduct>,
  ): StoreSectionView {
    return {
      _id: record._id.toString(),
      key: record._id.toString(),
      title: record.title,
      subtitle: record.subtitle,
      cardStyle: 'feature',
      sortOrder: record.sortOrder,
      isActive: record.isActive,
      products: orderShelfProducts(record.productIds ?? [], lookup),
      cards: record.cards ?? [],
    };
  }

  /** Tải một lần mọi sản phẩm của các kệ, trả map ID → thẻ rút gọn. */
  private async loadProducts(records: ShelfRecord[], activeOnly: boolean) {
    const ids = [
      ...new Set(
        records.flatMap((record) =>
          (record.productIds ?? []).map((id) => id.toString()),
        ),
      ),
    ];
    if (!ids.length) return new Map<string, StoreShelfProduct>();
    const products = activeOnly
      ? await this.products.findActiveByIds(ids)
      : await this.products.findByIds(ids);
    return new Map(
      (products as unknown as ShelfProductSource[]).map((product) => {
        const card = toShelfProduct(product);
        return [card._id, card];
      }),
    );
  }
}
