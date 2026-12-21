import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { isDuplicateKey } from '../common/mongo/mongo-errors';
import { NotificationsService } from '../notifications/notifications.service';
import { OrderLookupService } from '../orders/order-lookup.service';
import { CreateReturnDto } from './dto/return.dto';
import { prorateReturnAmount } from './return-refund.service';
import {
  ReturnRequest,
  ReturnRequestDocument,
  type ReturnStatus,
} from './schemas/return-request.schema';

const RETURN_WINDOW_DAYS = 7;
const RESERVED_STATUSES: ReturnStatus[] = [
  'pending',
  'approved',
  'received',
  'completed',
];

@Injectable()
export class ReturnSubmissionService {
  constructor(
    @InjectModel(ReturnRequest.name)
    private readonly returns: Model<ReturnRequestDocument>,
    private readonly orders: OrderLookupService,
    private readonly notifications: NotificationsService,
    private readonly cloudinary: CloudinaryService,
  ) {}

  async create(userId: string, dto: CreateReturnDto) {
    const order = await this.orders.findDeliveredForUser(userId, dto.orderId);
    if (!order)
      throw new NotFoundException(
        'Chỉ gửi yêu cầu trả hàng cho đơn đã giao thành công.',
      );
    const deliveredAt = order.deliveredAt;
    if (
      !deliveredAt ||
      Date.now() >= deliveredAt.getTime() + RETURN_WINDOW_DAYS * 86_400_000
    ) {
      throw new BadRequestException(
        `Đã quá ${RETURN_WINDOW_DAYS} ngày kể từ khi nhận hàng, không thể trả hàng.`,
      );
    }
    if (
      !dto.refundAccount?.bankName?.trim() ||
      !dto.refundAccount.accountNumber?.trim() ||
      !dto.refundAccount.accountName?.trim()
    ) {
      throw new BadRequestException(
        'Vui lòng nhập tài khoản ngân hàng để nhận tiền hoàn.',
      );
    }
    if (dto.reason === 'Lý do khác' && !dto.description?.trim())
      throw new BadRequestException('Vui lòng mô tả lý do trả hàng.');
    if (
      dto.images?.length !== 1 ||
      !this.cloudinary.isReturnEvidence(dto.images[0], 'image') ||
      !this.cloudinary.isReturnEvidence(dto.video, 'video')
    )
      throw new BadRequestException(
        'Vui lòng tải ảnh và video trực tiếp từ biểu mẫu.',
      );
    if (
      await this.returns.exists({
        orderId: order._id,
        status: { $in: RESERVED_STATUSES },
      })
    ) {
      throw new ConflictException(
        'Đơn hàng đã có yêu cầu trả hàng đang xử lý hoặc đã hoàn tất.',
      );
    }

    const selected = new Set<string>();
    const items = dto.items.map((requested) => {
      const key = `${requested.productId}:${requested.sku}`;
      if (selected.has(key))
        throw new BadRequestException('Sản phẩm trả hàng bị chọn trùng.');
      selected.add(key);
      const line = order.items.find(
        (item) =>
          item.productId.toString() === requested.productId &&
          item.sku === requested.sku,
      );
      if (!line)
        throw new BadRequestException('Sản phẩm không thuộc đơn hàng.');
      if (requested.quantity > line.quantity)
        throw new BadRequestException(
          `Số lượng trả hàng của "${line.name}" vượt số đã mua.`,
        );
      return {
        productId: line.productId,
        sku: line.sku,
        name: line.name,
        price: line.price,
        quantity: requested.quantity,
        image: line.image,
      };
    });
    const refundAmount =
      dto.type === 'refund'
        ? prorateReturnAmount(
            items.reduce((sum, item) => sum + item.price * item.quantity, 0),
            order.subtotal ??
              order.items.reduce(
                (sum, line) => sum + line.price * line.quantity,
                0,
              ),
            order.discount ?? 0,
          )
        : 0;
    const created = await this.returns
      .create({
        orderId: order._id,
        activeOrderId: order._id,
        orderCode: order.code,
        userId: new Types.ObjectId(userId),
        type: dto.type,
        items,
        reason: dto.reason.trim(),
        description: dto.description?.trim(),
        images: dto.images,
        video: dto.video,
        refundAccount: dto.refundAccount,
        refundAmount,
        status: 'pending',
        history: [
          {
            status: 'pending',
            at: new Date(),
            by: 'customer',
            note: 'Gửi yêu cầu',
          },
        ],
      })
      .catch((error: unknown) => {
        if (isDuplicateKey(error))
          throw new ConflictException('Đơn hàng đã có yêu cầu trả hàng.');
        throw error;
      });
    await this.notifications
      .notifyStaff({
        type: 'return',
        title: 'Yêu cầu trả hàng mới',
        body: `${order.code}: ${dto.reason}`,
        link: '/admin/returns',
      })
      .catch(() => undefined);
    return created.toObject();
  }
}
