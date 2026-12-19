import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { escapeRegex } from '../common/query/pagination';
import { SupplierDto, SuppliersQueryDto } from './dto/purchasing.dto';
import { Supplier, SupplierDocument } from './schemas/supplier.schema';

const OPTIONAL_FIELDS = [
  'phone',
  'email',
  'address',
  'taxCode',
  'note',
] as const;

const clean = (dto: SupplierDto) => ({
  name: dto.name.trim(),
  phone: dto.phone?.trim() || undefined,
  email: dto.email?.trim() || undefined,
  address: dto.address?.trim() || undefined,
  taxCode: dto.taxCode?.trim() || undefined,
  note: dto.note?.trim() || undefined,
});

/** Mongoose bỏ qua khoá `undefined` trong update → trường bị xoá trống phải `$unset` mới mất. */
const toUpdate = (dto: SupplierDto) => {
  const values = clean(dto);
  const empty = OPTIONAL_FIELDS.filter((field) => !values[field]);
  const $set = Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined),
  );
  if (!empty.length) return { $set };
  return {
    $set,
    $unset: Object.fromEntries(empty.map((field) => [field, 1])),
  };
};

/** Nhà cung cấp: thêm, sửa, ngừng giao dịch (không xoá vì phiếu nhập cũ còn tham chiếu). */
@Injectable()
export class SuppliersService {
  constructor(
    @InjectModel(Supplier.name)
    private readonly suppliers: Model<SupplierDocument>,
  ) {}

  list(query: SuppliersQueryDto) {
    const filter: Record<string, unknown> = {};
    if (query.all !== 'true') filter.isActive = true;
    const search = query.search?.trim();
    if (search) {
      const expression = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { name: expression },
        { phone: expression },
        { taxCode: expression },
      ];
    }
    return this.suppliers.find(filter).sort({ name: 1 }).limit(200).lean();
  }

  create(dto: SupplierDto) {
    return this.suppliers.create(clean(dto));
  }

  async update(id: string, dto: SupplierDto) {
    const updated = await this.suppliers
      .findOneAndUpdate({ _id: this.validId(id) }, toUpdate(dto), {
        new: true,
      })
      .lean();
    if (!updated) throw new NotFoundException('Không tìm thấy nhà cung cấp');
    return updated;
  }

  async setActive(id: string, isActive: boolean) {
    const updated = await this.suppliers
      .findOneAndUpdate(
        { _id: this.validId(id) },
        { $set: { isActive } },
        { new: true },
      )
      .lean();
    if (!updated) throw new NotFoundException('Không tìm thấy nhà cung cấp');
    return updated;
  }

  async findById(id: string) {
    const supplier = await this.suppliers.findById(this.validId(id)).lean();
    if (!supplier) throw new NotFoundException('Không tìm thấy nhà cung cấp');
    return supplier;
  }

  private validId(id: string) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy nhà cung cấp');
    return id;
  }
}
