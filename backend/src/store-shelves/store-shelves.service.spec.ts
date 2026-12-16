import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import type { CategoriesService } from '../categories/categories.service';
import type { ProductsService } from '../products/products.service';
import { normalizeShelfCards } from './store-shelf-card';
import { toShelfProduct } from './store-shelf-product';
import { CategoryStoreService } from './category-store.service';
import { descendantIds } from './category-sections';
import { StoreShelvesService } from './store-shelves.service';
import { StoreShelfDocument } from './schemas/store-shelf.schema';

jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('./schemas/store-shelf.schema', () => ({
  StoreShelf: class StoreShelf {},
}));
jest.mock('../products/products.service', () => ({
  ProductsService: class ProductsService {},
}));
jest.mock('../categories/categories.service', () => ({
  CategoriesService: class CategoriesService {},
}));

const id = () => new Types.ObjectId();

function product(
  _id: Types.ObjectId,
  name: string,
  variants: {
    price: number;
    compareAtPrice?: number;
    hex: string;
    image?: string;
  }[],
) {
  return {
    _id,
    name,
    slug: name.toLowerCase(),
    isActive: true,
    variants: variants.map((variant) => ({
      price: variant.price,
      compareAtPrice: variant.compareAtPrice,
      color: {
        name: variant.hex,
        hex: variant.hex,
        images: variant.image ? [{ url: variant.image }] : [],
      },
    })),
  };
}

/** Giả lập chuỗi `find().sort().lean()` của Mongoose. */
const query = <T>(value: T) => ({
  sort: () => ({ lean: () => Promise.resolve(value) }),
  lean: () => Promise.resolve(value),
});

describe('toShelfProduct', () => {
  it('lấy khoảng giá, ảnh đầu tiên và màu không trùng', () => {
    const card = toShelfProduct(
      product(id(), 'iPhone', [
        { price: 20_000_000, hex: '#FFFFFF' },
        {
          price: 25_000_000,
          compareAtPrice: 27_000_000,
          hex: '#ffffff',
          image: 'a.png',
        },
        { price: 22_000_000, hex: '#000000', image: 'b.png' },
      ]),
    );
    expect(card.minPrice).toBe(20_000_000);
    expect(card.maxPrice).toBe(25_000_000);
    // Không có ảnh bìa → không lấy ảnh biến thể thay thế.
    expect(card.image).toBeUndefined();
    expect(card.onSale).toBe(true);
    expect(card.colors.map((color) => color.hex)).toEqual([
      '#ffffff',
      '#000000',
    ]);
  });

  it('dùng ảnh bìa của sản phẩm làm ảnh thẻ', () => {
    const base = product(id(), 'A', [
      { price: 1, hex: '#111111', image: 'variant.png' },
    ]);
    expect(toShelfProduct({ ...base, coverImage: 'cover.png' }).image).toBe(
      'cover.png',
    );
  });

  it('đánh dấu "Mới" khi sản phẩm tạo trong 30 ngày', () => {
    const now = new Date('2026-12-10T00:00:00Z');
    const base = product(id(), 'A', [{ price: 1, hex: '#111111' }]);
    const recent = { ...base, createdAt: new Date('2026-12-01') };
    const old = { ...base, createdAt: new Date('2026-10-01') };
    expect(toShelfProduct(recent, now).isNew).toBe(true);
    expect(toShelfProduct(old, now).isNew).toBe(false);
  });
});

describe('descendantIds', () => {
  it('gồm danh mục gốc và mọi danh mục con cháu, bỏ nhánh khác', () => {
    const [root, child, grandChild, other] = [id(), id(), id(), id()];
    const result = descendantIds(root.toString(), [
      { _id: grandChild, parentId: child },
      { _id: child, parentId: root },
      { _id: other, parentId: null },
    ]);
    expect([...result].sort()).toEqual(
      [root, child, grandChild].map(String).sort(),
    );
  });
});

describe('CategoryStoreService', () => {
  const products = { findActiveInCategories: jest.fn() };
  const categories = { findByIdOrNull: jest.fn(), findAll: jest.fn() };
  let service: CategoryStoreService;
  const iphone = { _id: id(), name: 'iPhone', parentId: null };
  const iphone18 = { _id: id(), name: 'iPhone 18', parentId: iphone._id };

  beforeEach(() => {
    jest.resetAllMocks();
    categories.findAll.mockResolvedValue([iphone, iphone18]);
    service = new CategoryStoreService(
      products as unknown as ProductsService,
      categories as unknown as CategoriesService,
    );
  });

  it('trả 3 section tất cả / mới nhất / nổi bật, lấy sản phẩm cả danh mục con', async () => {
    categories.findByIdOrNull.mockResolvedValue(iphone);
    const phone = product(id(), 'iPhone 18 Pro', [
      { price: 1, hex: '#111111' },
    ]);
    products.findActiveInCategories.mockResolvedValue([phone]);

    const sections = await service.listSections(iphone._id.toString());

    expect(
      sections.map((section) => [section.navLabel, section.cardStyle]),
    ).toEqual([
      ['Tất cả các phiên bản', 'buy'],
      ['Sản phẩm mới nhất', 'product'],
      ['Sản phẩm nổi bật', 'product'],
    ]);
    const calls = products.findActiveInCategories.mock.calls as [
      string[],
      number,
      { featuredOnly?: boolean },
    ][];
    expect([...calls[0][0]].sort()).toEqual(
      [iphone._id, iphone18._id].map(String).sort(),
    );
    expect(calls.map((call) => call[2].featuredOnly)).toEqual([
      false,
      false,
      true,
    ]);
  });

  it('bỏ section không có sản phẩm (vd chưa có sản phẩm nổi bật)', async () => {
    categories.findByIdOrNull.mockResolvedValue(iphone);
    const phone = product(id(), 'iPhone 17', [{ price: 1, hex: '#000000' }]);
    products.findActiveInCategories.mockImplementation(
      (_ids: string[], _limit: number, options: { featuredOnly?: boolean }) =>
        Promise.resolve(options.featuredOnly ? [] : [phone]),
    );

    const sections = await service.listSections(iphone._id.toString());

    expect(sections.map((section) => section.key)).toEqual(['all', 'newest']);
  });

  it('trả 404 khi danh mục không tồn tại', async () => {
    categories.findByIdOrNull.mockResolvedValue(null);
    await expect(service.listSections('abc')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe('StoreShelvesService', () => {
  const model = {
    find: jest.fn(),
    create: jest.fn(),
    findOne: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn(),
    countDocuments: jest.fn(),
    bulkWrite: jest.fn(),
  };
  const products = { findActiveByIds: jest.fn(), findByIds: jest.fn() };
  let service: StoreShelvesService;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new StoreShelvesService(
      model as unknown as Model<StoreShelfDocument>,
      products as unknown as ProductsService,
    );
  });

  it('giữ thứ tự chọn tay, bỏ sản phẩm ẩn và kệ rỗng, giữ kệ chỉ có thẻ', async () => {
    const [a, b, hidden] = [id(), id(), id()];
    const card = {
      title: 'Phụ kiện',
      image: 'https://img/x.jpg',
      theme: 'dark',
      showArrow: true,
      wide: false,
      position: 0,
    };
    model.find.mockReturnValue(
      query([
        {
          _id: id(),
          title: 'Mới',
          productIds: [b, hidden, a],
          cards: [],
          sortOrder: 0,
          isActive: true,
        },
        {
          _id: id(),
          title: 'Rỗng',
          productIds: [hidden],
          cards: [],
          sortOrder: 1,
          isActive: true,
        },
        {
          _id: id(),
          title: 'Thẻ',
          productIds: [],
          cards: [card],
          sortOrder: 2,
          isActive: true,
        },
      ]),
    );
    products.findActiveByIds.mockResolvedValue([
      product(a, 'A', [{ price: 1000, hex: '#111111' }]),
      product(b, 'B', [{ price: 2000, hex: '#222222' }]),
    ]);

    const shelves = await service.listPublic();

    expect(model.find).toHaveBeenCalledWith({
      categoryId: null,
      isActive: true,
    });
    expect(shelves.map((shelf) => shelf.title)).toEqual(['Mới', 'Thẻ']);
    expect(shelves[0].products.map((item) => item.name)).toEqual(['B', 'A']);
    expect(shelves[0].cardStyle).toBe('feature');
    expect(shelves[1].cards).toEqual([card]);
  });

  it('từ chối kệ có sản phẩm không tồn tại', async () => {
    const ids = [id().toString(), id().toString()];
    products.findByIds.mockResolvedValue([
      product(new Types.ObjectId(ids[0]), 'A', []),
    ]);

    await expect(
      service.create({ title: 'Kệ', productIds: ids }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(model.create).not.toHaveBeenCalled();
  });

  it('từ chối kệ không có sản phẩm lẫn thẻ', async () => {
    await expect(
      service.create({ title: 'Kệ', productIds: [], cards: [] }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('thêm kệ vào cuối, lưu thẻ quảng bá đã chuẩn hoá và xếp theo vị trí', async () => {
    model.findOne.mockReturnValue({
      sort: () => ({ lean: () => Promise.resolve({ sortOrder: 2 }) }),
    });
    model.create.mockResolvedValue({ toObject: () => ({}) });

    await service.create({
      title: 'Kệ',
      productIds: [],
      cards: [
        { title: ' B ', image: 'https://img/b.jpg', position: 3, href: '' },
        { title: 'A', image: 'https://img/a.jpg', position: 0 },
      ],
    });

    expect(products.findByIds).not.toHaveBeenCalled();
    const [[saved]] = model.create.mock.calls as [
      [{ sortOrder: number; cards: ReturnType<typeof normalizeShelfCards> }],
    ];
    expect(saved.sortOrder).toBe(3);
    expect(saved.cards.map((card) => [card.title, card.position])).toEqual([
      ['A', 0],
      ['B', 3],
    ]);
    expect(saved.cards[1]).toMatchObject({
      href: undefined,
      theme: 'light',
      showArrow: false,
    });
  });

  it('từ chối sắp thứ tự khi danh sách không khớp toàn bộ kệ', async () => {
    model.countDocuments.mockResolvedValueOnce(1).mockResolvedValueOnce(3);

    await expect(
      service.reorder({ ids: [id().toString()] }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(model.bulkWrite).not.toHaveBeenCalled();
  });

  it('trả 404 khi sửa kệ không tồn tại', async () => {
    model.findByIdAndUpdate.mockReturnValue(query(null));
    products.findByIds.mockResolvedValue([]);

    await expect(
      service.update(id().toString(), {
        title: 'Kệ',
        cards: [{ title: 'A', image: 'https://img/a.jpg', position: 0 }],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
