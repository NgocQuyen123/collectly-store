import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import {
  InventoryService,
  type InventoryLine,
} from '../inventory/inventory.service';
import type { AdminEditOrderDto } from './dto/order-edit.dto';
import type { OrderShippingAddressDto } from './dto/order-input.dto';
import {
  addressChanged,
  diffOrderItems,
  locationChanged,
  settleEditedTotal,
  sumItems,
} from './order-edit';
import { OrderPricingService } from './order-pricing.service';
import { EDITABLE_STATUSES } from './order-status';
import type {
  Order,
  OrderItem,
  OrderShippingAddress,
} from './schemas/order.schema';

export type EditMode = 'admin' | 'customer';

export type EditPlan = {
  set: Record<string, unknown>;
  unset: Record<string, ''>;
  items: OrderItem[];
  reserve: InventoryLine[];
  release: InventoryLine[];
  changes: string[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  oldTotal: number;
  total: number;
  refund: number;
  /** Đơn đang chờ lấy hàng có vận đơn mà thông tin giao thay đổi → phải huỷ vận đơn. */
  cancelWaybill: boolean;
};

type PlainOrder = Order & { _id: unknown };

/**
 * Tính trước kết quả sửa đơn (không ghi gì): dòng hàng, phần kho cần trừ/hoàn, phí ship, tổng mới, tiền hoàn.
 * Khách chỉ sửa người nhận/địa chỉ/ghi chú; nhân viên sửa thêm sản phẩm, giảm giá, phí ship, hình thức nhận.
 */
@Injectable()
export class OrderEditPlannerService {
  constructor(
    private readonly pricing: OrderPricingService,
    private readonly inventory: InventoryService,
  ) {}

  async plan(
    order: PlainOrder,
    input: AdminEditOrderDto,
    mode: EditMode,
  ): Promise<EditPlan> {
    if (!EDITABLE_STATUSES.includes(order.status))
      throw new ConflictException(
        'Đơn đã bàn giao vận chuyển hoặc đã kết thúc, không thể sửa thông tin.',
      );
    const set: Record<string, unknown> = {};
    const unset: Record<string, ''> = {};
    const changes: string[] = [];
    const paid = order.paymentStatus === 'paid';
    const admin = mode === 'admin';

    const oldDelivery = order.deliveryMethod ?? 'shipping';
    const delivery = (admin && input.deliveryMethod) || oldDelivery;
    const deliveryChanged = delivery !== oldDelivery;
    if (deliveryChanged) {
      set.deliveryMethod = delivery;
      changes.push(
        delivery === 'pickup'
          ? 'chuyển sang nhận tại cửa hàng'
          : 'chuyển sang giao tận nơi',
      );
    }

    // Dòng hàng (chỉ nhân viên).
    let items = order.items;
    let reserve: InventoryLine[] = [];
    let release: InventoryLine[] = [];
    let itemsChanged = false;
    if (admin && input.items) {
      const diff = diffOrderItems(order.items, input.items);
      if (diff.changed) {
        itemsChanged = true;
        let added: OrderItem[] = [];
        if (diff.added.length) {
          const built = await this.pricing.buildItems(diff.added);
          const costs = await this.inventory.costsFor(
            built.orderItems.map((item) => item.sku),
          );
          added = built.orderItems.map((item) => ({
            ...item,
            costPrice: costs.get(item.sku),
          }));
          diff.reserve.push(...built.stockLines);
        }
        items = [...diff.kept, ...added];
        reserve = diff.reserve;
        release = diff.release;
        changes.push('sản phẩm');
      }
    }
    const sums = sumItems(items, await this.pricing.defaultWeight());
    const subtotal = itemsChanged
      ? sums.subtotal
      : (order.subtotal ?? sums.subtotal);
    if (itemsChanged)
      Object.assign(set, { items, subtotal, totalWeight: sums.totalWeight });

    // Người nhận / địa chỉ.
    const oldAddress = order.shippingAddress;
    let address: Partial<OrderShippingAddress> = oldAddress;
    if (delivery === 'pickup') {
      address = {
        receiver: input.shippingAddress?.receiver.trim() || oldAddress.receiver,
        phone: input.shippingAddress?.phone.trim() || oldAddress.phone,
        detail: 'Nhận tại cửa hàng',
      };
    } else if (input.shippingAddress) {
      address = normalizeAddress(input.shippingAddress, oldAddress);
    } else if (deliveryChanged) {
      throw new BadRequestException('Vui lòng nhập địa chỉ giao hàng.');
    }
    const addrChanged = addressChanged(oldAddress, address);
    if (addrChanged && !deliveryChanged)
      changes.push(delivery === 'pickup' ? 'người nhận' : 'địa chỉ nhận hàng');

    // Giảm giá (chỉ nhân viên), không vượt tiền hàng.
    let discount = order.discount ?? 0;
    if (admin && input.discount !== undefined && input.discount !== discount) {
      discount = input.discount;
      changes.push('giảm giá');
    }
    discount = Math.min(discount, subtotal);

    // Phí vận chuyển.
    const oldFee = order.shippingFee ?? 0;
    let shippingFee = oldFee;
    if (delivery === 'pickup') {
      shippingFee = 0;
      if (deliveryChanged) {
        Object.assign(set, {
          shippingFeeOriginal: 0,
          shippingDiscount: 0,
          shippingFeeSource: 'none',
        });
        Object.assign(unset, {
          shippingRuleId: '',
          shippingRuleName: '',
          shipping: '',
        });
      }
    } else {
      if (
        deliveryChanged ||
        itemsChanged ||
        locationChanged(oldAddress, address)
      ) {
        const quoted = await this.pricing.shippingFor(
          address as OrderShippingAddressDto,
          {
            serviceCode: order.shipping?.serviceCode,
            subtotal,
            goodsTotal: subtotal - discount,
            paymentMethod: order.paymentMethod,
            weight: sums.totalWeight,
          },
        );
        const ids = quoted.shipping.resolvedIds;
        if (ids) address = { ...address, ...withoutEmpty(ids) };
        if (quoted.shipping.shippingInfo)
          set.shipping = quoted.shipping.shippingInfo;
        if (!admin && paid) {
          // Khách đã trả tiền: phí mới cao hơn thì phải liên hệ cửa hàng, thấp hơn thì giữ phí cũ.
          if (quoted.shippingFee > oldFee)
            throw new ConflictException(
              'Địa chỉ mới có phí vận chuyển cao hơn số đã thanh toán, vui lòng liên hệ cửa hàng để đổi địa chỉ.',
            );
        } else {
          shippingFee = quoted.shippingFee;
          Object.assign(set, {
            shippingFeeOriginal: quoted.shippingFeeOriginal,
            shippingDiscount: quoted.shippingDiscount,
            shippingFeeSource: quoted.shipping.source,
          });
          if (quoted.shippingRule)
            Object.assign(set, {
              shippingRuleId: quoted.shippingRule.id,
              shippingRuleName: quoted.shippingRule.name,
            });
          else
            Object.assign(unset, { shippingRuleId: '', shippingRuleName: '' });
        }
      }
      if (admin && input.shippingFee !== undefined) {
        shippingFee = input.shippingFee;
        set.shippingDiscount = Math.max(
          0,
          ((set.shippingFeeOriginal as number | undefined) ??
            order.shippingFeeOriginal ??
            shippingFee) - shippingFee,
        );
      }
    }
    if (shippingFee !== oldFee && !deliveryChanged)
      changes.push('phí vận chuyển');
    if (addrChanged) set.shippingAddress = address;

    // Ghi chú của khách.
    if (input.note !== undefined) {
      const note = input.note.trim();
      if (note !== (order.note ?? '')) {
        if (note) set.note = note;
        else unset.note = '';
        changes.push('ghi chú');
      }
    }

    const total = subtotal - discount + shippingFee;
    const { refund } = settleEditedTotal({
      oldTotal: order.totalPrice,
      newTotal: total,
      paid,
      receivedAmount: order.receivedAmount ?? 0,
    });
    if (total !== order.totalPrice || itemsChanged) {
      Object.assign(set, { discount, shippingFee, totalPrice: total });
      if (order.paymentMethod === 'cod' && !paid) set.codAmount = total;
    }
    const cancelWaybill =
      order.status === 'awaiting_pickup' &&
      Boolean(order.shipment?.trackingCode || order.shipment?.exportStatus) &&
      (addrChanged ||
        itemsChanged ||
        deliveryChanged ||
        total !== order.totalPrice);

    return {
      set,
      unset,
      items,
      reserve,
      release,
      changes,
      subtotal,
      discount,
      shippingFee,
      oldTotal: order.totalPrice,
      total,
      refund,
      cancelWaybill,
    };
  }
}

/** Chuẩn hoá địa chỉ mới; cùng phường thì giữ mã quận cũ (form khách chỉ có tỉnh + phường). */
function normalizeAddress(
  input: OrderShippingAddressDto,
  previous: OrderShippingAddress,
): Partial<OrderShippingAddress> {
  const samePlace =
    input.wardId !== undefined &&
    input.wardId === previous.wardId &&
    input.provinceId === previous.provinceId;
  return withoutEmpty({
    receiver: input.receiver.trim(),
    phone: input.phone.trim(),
    detail: input.detail.trim(),
    provinceId: input.provinceId,
    provinceName: input.provinceName?.trim(),
    districtId:
      input.districtId ?? (samePlace ? previous.districtId : undefined),
    wardId: input.wardId,
    wardName: input.wardName?.trim(),
  });
}

function withoutEmpty<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(
      ([, field]) => field !== undefined && field !== null && field !== '',
    ),
  ) as T;
}
