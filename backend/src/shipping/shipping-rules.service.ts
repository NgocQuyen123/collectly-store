import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { ShippingRuleDto } from './dto/shipping-admin.dto';
import { pickFreeShippingRule } from './free-shipping';
import {
  ShippingRule,
  ShippingRuleDocument,
} from './schemas/shipping-rule.schema';

/** Quy tắc miễn phí vận chuyển theo khu vực (UC30). */
@Injectable()
export class ShippingRulesService {
  constructor(
    @InjectModel(ShippingRule.name)
    private readonly rules: Model<ShippingRuleDocument>,
  ) {}

  list() {
    return this.rules.find().sort({ createdAt: -1 }).lean();
  }

  async create(dto: ShippingRuleDto) {
    this.validate(dto);
    return this.rules.create(this.toDocument(dto));
  }

  /** Sửa chỉ ảnh hưởng đơn đặt sau đó; đơn cũ giữ phí đã lưu (UC30 6a). */
  async update(id: string, dto: ShippingRuleDto) {
    this.validate(dto);
    await this.findOrFail(id);
    const document = this.toDocument(dto);
    const unset: Record<string, 1> = {};
    for (const key of ['maxDiscount', 'startsAt', 'endsAt'] as const) {
      if (document[key] === undefined) unset[key] = 1;
    }
    return this.rules
      .findByIdAndUpdate(
        id,
        {
          $set: document,
          ...(Object.keys(unset).length ? { $unset: unset } : {}),
        },
        { new: true },
      )
      .lean();
  }

  async setActive(id: string, isActive: boolean) {
    await this.findOrFail(id);
    return this.rules
      .findByIdAndUpdate(id, { $set: { isActive } }, { new: true })
      .lean();
  }

  async remove(id: string) {
    await this.findOrFail(id);
    await this.rules.deleteOne({ _id: id });
    return { deleted: true };
  }

  /** Quy tắc tốt nhất cho địa chỉ + giá trị đơn (dùng khi tính tiền đơn, UC14 bước 4). */
  async findBest(context: {
    provinceId?: number;
    wardId?: number;
    subtotal: number;
    shippingFee: number;
  }) {
    if (!context.provinceId) return null;
    const now = new Date();
    const candidates = await this.rules
      .find({
        isActive: true,
        'areas.provinceId': context.provinceId,
        $and: [
          {
            $or: [
              { startsAt: null },
              { startsAt: { $exists: false } },
              { startsAt: { $lte: now } },
            ],
          },
          {
            $or: [
              { endsAt: null },
              { endsAt: { $exists: false } },
              { endsAt: { $gte: now } },
            ],
          },
        ],
      })
      .lean();
    return pickFreeShippingRule(candidates, { ...context, now });
  }

  /** Nhãn "Miễn phí vận chuyển" ở trang sản phẩm (UC11 bước 4). */
  async check(
    provinceId: number,
    wardId: number | undefined,
    subtotal: number,
  ) {
    // Phí giả định 1đ chỉ để biết có quy tắc khớp, không dùng số tiền.
    const match = await this.findBest({
      provinceId,
      wardId,
      subtotal,
      shippingFee: 1,
    });
    return { eligible: Boolean(match), ruleName: match?.ruleName };
  }

  private toDocument(dto: ShippingRuleDto) {
    return {
      name: dto.name.trim(),
      areas: dto.areas.map((area) => ({
        provinceId: area.provinceId,
        provinceName: area.provinceName,
        wardIds: area.wardIds ?? [],
        wardNames: area.wardNames ?? [],
      })),
      minOrderValue: dto.minOrderValue ?? 0,
      maxDiscount: dto.maxDiscount ?? undefined,
      startsAt: dto.startsAt ?? undefined,
      endsAt: dto.endsAt ?? undefined,
      isActive: dto.isActive ?? false,
    };
  }

  private validate(dto: ShippingRuleDto) {
    if (!dto.areas?.length)
      throw new BadRequestException('Vui lòng chọn ít nhất một khu vực.');
    if (dto.startsAt && dto.endsAt && dto.endsAt < dto.startsAt)
      throw new BadRequestException('Ngày kết thúc phải sau ngày bắt đầu.');
  }

  private async findOrFail(id: string) {
    const rule = isValidObjectId(id)
      ? await this.rules.findById(id).lean()
      : null;
    if (!rule) throw new NotFoundException('Không tìm thấy quy tắc');
    return rule;
  }
}
