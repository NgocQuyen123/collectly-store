import {
  BadRequestException,
  ConflictException,
  Injectable,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { isValidObjectId, Model, Types } from 'mongoose';
import {
  CreatePaymentDto,
  PaymentShippingAddressDto,
  PaymentShippingOptionDto,
} from './dto/create-payment.dto';
import {
  Order,
  OrderDocument,
  OrderShippingInfo,
} from './schemas/order.schema';
import { WebhookLog, WebhookLogDocument } from './schemas/webhook-log.schema';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { ShippingService } from '../shipping/shipping.service';

export type SepayPayload = {
  id: string | number;
  gateway?: string;
  transactionDate?: string;
  accountNumber?: string;
  code?: string | null;
  content?: string;
  transferType?: string;
  transferAmount?: number;
  referenceCode?: string;
  [key: string]: unknown;
};

type PaymentResponse = {
  paymentMethod: 'bank' | 'cod';
  code: string;
  subtotal: number;
  shippingFee: number;
  codAmount: number;
  amount: number;
  qrUrl?: string;
  bank?: string;
  accountNumber?: string;
  expiresAt?: Date;
  shipping?: OrderShippingInfo;
};

@Injectable()
export class PaymentsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly rateBuckets = new Map<
    string,
    { startedAt: number; count: number }
  >();
  private expirationTimer?: NodeJS.Timeout;

  constructor(
    @InjectModel(Product.name)
    private readonly products: Model<ProductDocument>,
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
    @InjectModel(WebhookLog.name)
    private readonly webhookLogs: Model<WebhookLogDocument>,
    private readonly config: ConfigService,
    private readonly shippingService: ShippingService,
  ) {}

  onModuleInit() {
    this.expirationTimer = setInterval(() => {
      void this.expirePendingOrders();
    }, 60_000);
    this.expirationTimer.unref();
  }

  onModuleDestroy() {
    if (this.expirationTimer) clearInterval(this.expirationTimer);
  }

  private get bankName() {
    return this.config.get<string>('BANK_NAME') || 'TPBank';
  }

  private get bankAccount() {
    return this.config.get<string>('BANK_ACCOUNT') || '00002346971';
  }

  private get orderPrefix() {
    return this.config.get<string>('ORDER_PREFIX') || 'DH';
  }

  private get expirationMinutes() {
    const value = Number(this.config.get<string>('ORDER_EXPIRE_MINUTES') || 15);
    return Number.isInteger(value) && value > 0 ? value : 15;
  }

  private applyRateLimit(key: string) {
    const now = Date.now();
    const bucket = this.rateBuckets.get(key);
    if (!bucket || now - bucket.startedAt >= 60_000) {
      this.rateBuckets.set(key, { startedAt: now, count: 1 });
      if (this.rateBuckets.size > 10_000) {
        for (const [entryKey, entry] of this.rateBuckets) {
          if (now - entry.startedAt >= 60_000)
            this.rateBuckets.delete(entryKey);
        }
      }
      return;
    }
    if (bucket.count >= 10) {
      throw new HttpException(
        'Vui lòng thử tạo thanh toán lại sau một phút.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    bucket.count += 1;
  }

  private makeOrderCode() {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let suffix = '';
    for (let index = 0; index < 8; index += 1)
      suffix += alphabet[randomInt(alphabet.length)];
    return `${this.orderPrefix}${suffix}`;
  }

  private makeQrUrl(amount: number, code: string) {
    const url = new URL('https://qr.sepay.vn/img');
    url.search = new URLSearchParams({
      acc: this.bankAccount,
      bank: this.bankName,
      amount: String(amount),
      des: code,
    }).toString();
    return url.toString();
  }

  private makePaymentResponse(params: {
    paymentMethod: 'bank' | 'cod';
    code: string;
    subtotal: number;
    shippingFee: number;
    codAmount: number;
    amount: number;
    expiresAt?: Date;
    shipping?: OrderShippingInfo;
  }): PaymentResponse {
    if (params.paymentMethod === 'cod') {
      return {
        paymentMethod: 'cod',
        code: params.code,
        subtotal: params.subtotal,
        shippingFee: params.shippingFee,
        codAmount: params.codAmount,
        amount: params.amount,
        shipping: params.shipping,
      };
    }

    return {
      paymentMethod: 'bank',
      code: params.code,
      subtotal: params.subtotal,
      shippingFee: params.shippingFee,
      codAmount: 0,
      amount: params.amount,
      qrUrl: this.makeQrUrl(params.amount, params.code),
      bank: this.bankName,
      accountNumber: this.bankAccount,
      expiresAt: params.expiresAt,
      shipping: params.shipping,
    };
  }

  private async resolveShippingQuote(
    shippingDto: PaymentShippingOptionDto | undefined,
    shippingAddress: PaymentShippingAddressDto,
    subtotal: number,
    totalQuantity: number,
    paymentMethod: 'bank' | 'cod',
  ): Promise<{
    shippingFee: number;
    shippingInfo?: OrderShippingInfo;
    resolvedIds?: { provinceId?: number; districtId?: number; wardId?: number };
  }> {
    if (!shippingDto) {
      return { shippingFee: 0 };
    }

    const productWeight =
      shippingDto.productWeight ?? Math.max(100, totalQuantity * 300);
    const moneyCollection = paymentMethod === 'cod' ? subtotal : 0;
    const receiverProvince =
      shippingDto.receiverProvince ?? shippingAddress.provinceId;
    const receiverDistrict =
      shippingDto.receiverDistrict ?? shippingAddress.districtId;
    const receiverWard = shippingDto.receiverWard ?? shippingAddress.wardId;
    const orderService = shippingDto.orderService?.trim();
    const orderServiceAdd = shippingDto.orderServiceAdd?.trim() || '';

    const canUseIds = Boolean(
      receiverProvince && receiverDistrict && receiverWard && orderService,
    );
    if (shippingDto.mode === 'ids' && !canUseIds) {
      throw new BadRequestException(
        'Thiếu thông tin tỉnh/huyện/xã hoặc mã dịch vụ để tính cước theo ID',
      );
    }

    if (
      shippingDto.mode === 'ids' ||
      (shippingDto.mode !== 'nlp' && canUseIds)
    ) {
      const quote = await this.shippingService.calculatePriceByIds({
        senderProvince: shippingDto.senderProvince,
        senderDistrict: shippingDto.senderDistrict,
        senderWard: shippingDto.senderWard,
        receiverProvince: receiverProvince!,
        receiverDistrict: receiverDistrict!,
        receiverWard: receiverWard!,
        productType: shippingDto.productType ?? 'HH',
        productWeight,
        productPrice: subtotal,
        moneyCollection,
        nationalType: shippingDto.nationalType ?? 1,
        productLength: shippingDto.productLength ?? 0,
        productWidth: shippingDto.productWidth ?? 0,
        productHeight: shippingDto.productHeight ?? 0,
        orderService: orderService!,
        orderServiceAdd,
      });

      return {
        shippingFee: quote.moneyTotal,
        shippingInfo: {
          provider: 'viettelpost',
          serviceCode: orderService!,
          serviceName: shippingDto.serviceName?.trim() || orderService!,
          orderServiceAdd: orderServiceAdd || undefined,
          productWeight,
          provinceId: receiverProvince,
          districtId: receiverDistrict,
          wardId: receiverWard,
          moneyCollectionFee: quote.moneyCollectionFee,
          moneyVat: quote.moneyVat,
          kpiHt: quote.kpiHt,
        },
        resolvedIds: {
          provinceId: receiverProvince,
          districtId: receiverDistrict,
          wardId: receiverWard,
        },
      };
    }

    const estimate = await this.shippingService.calculatePrices({
      senderAddress: shippingDto.senderAddress,
      receiverAddress: shippingAddress.detail,
      receiverProvince,
      productType: shippingDto.productType ?? 'HH',
      productWeight,
      productPrice: subtotal,
      moneyCollection,
      productLength: shippingDto.productLength ?? 0,
      productWidth: shippingDto.productWidth ?? 0,
      productHeight: shippingDto.productHeight ?? 0,
      type: shippingDto.nationalType ?? 1,
    });

    if (estimate.services.length === 0) {
      throw new BadRequestException(
        'Không tìm thấy dịch vụ vận chuyển ViettelPost phù hợp cho địa chỉ này',
      );
    }

    const selected = orderService
      ? estimate.services.find(
          (service) =>
            service.serviceCode.toUpperCase() === orderService.toUpperCase(),
        )
      : [...estimate.services].sort((a, b) => a.fee - b.fee)[0];

    if (!selected) {
      throw new BadRequestException(
        `Dịch vụ vận chuyển ${orderService} không khả dụng cho địa chỉ đã chọn`,
      );
    }

    const resolvedProvince =
      estimate.receiverAddress?.provinceId ?? receiverProvince;
    const resolvedDistrict =
      estimate.receiverAddress?.districtId ?? receiverDistrict;
    const resolvedWard = estimate.receiverAddress?.wardId ?? receiverWard;

    return {
      shippingFee: selected.fee,
      shippingInfo: {
        provider: 'viettelpost',
        serviceCode: selected.serviceCode,
        serviceName: selected.serviceName,
        orderServiceAdd: orderServiceAdd || undefined,
        estimatedTime: selected.estimatedTime,
        productWeight,
        provinceId: resolvedProvince,
        districtId: resolvedDistrict,
        wardId: resolvedWard,
      },
      resolvedIds: {
        provinceId: resolvedProvince,
        districtId: resolvedDistrict,
        wardId: resolvedWard,
      },
    };
  }

  async createPayment(
    dto: CreatePaymentDto,
    userId: string,
    rateLimitKey: string,
  ) {
    this.applyRateLimit(rateLimitKey || userId);
    if (Boolean(dto.orderId) === Boolean(dto.items)) {
      throw new ConflictException(
        'Chỉ gửi orderId hoặc items, không gửi đồng thời cả hai.',
      );
    }

    if (dto.orderId) return this.createPaymentForExistingOrder(dto, userId);
    if (!dto.shippingAddress) {
      throw new ConflictException('Cần gửi địa chỉ giao hàng khi tạo đơn mới.');
    }

    const requestedItems = dto.items!;
    const productIds = requestedItems.map(
      (item) => new Types.ObjectId(item.productId),
    );
    const foundProducts = await this.products
      .find({ _id: { $in: productIds }, isActive: true })
      .lean();
    const productsById = new Map(
      foundProducts.map((product) => [product._id.toString(), product]),
    );
    const orderItems: Array<Record<string, unknown>> = [];
    let subtotal = 0;
    let totalQuantity = 0;

    for (const requested of requestedItems) {
      const product = productsById.get(requested.productId);
      if (!product)
        throw new NotFoundException(
          `Không tìm thấy sản phẩm đang bán: ${requested.productId}`,
        );
      const variant = product.variants.find(
        (item) => item.sku === requested.sku,
      );
      if (!variant)
        throw new NotFoundException(
          `Không tìm thấy SKU ${requested.sku} của sản phẩm.`,
        );
      if (variant.stock < requested.quantity) {
        throw new ConflictException(`SKU ${requested.sku} không đủ tồn kho.`);
      }
      if (!Number.isSafeInteger(variant.price) || variant.price < 0) {
        throw new ConflictException(
          `Giá của SKU ${requested.sku} không hợp lệ.`,
        );
      }

      const lineTotal = variant.price * requested.quantity;
      subtotal += lineTotal;
      totalQuantity += requested.quantity;
      if (!Number.isSafeInteger(subtotal))
        throw new ConflictException('Tổng tiền đơn hàng vượt giới hạn.');
      orderItems.push({
        productId: new Types.ObjectId(requested.productId),
        sku: variant.sku,
        name: product.name,
        price: variant.price,
        quantity: requested.quantity,
        color: variant.color?.name,
        storage:
          typeof variant.options?.storage === 'string'
            ? variant.options.storage
            : undefined,
        image: variant.color?.images?.[0]?.url,
      });
    }

    const paymentMethod: 'bank' | 'cod' = dto.paymentMethod ?? 'bank';
    const { shippingFee, shippingInfo, resolvedIds } =
      await this.resolveShippingQuote(
        dto.shipping,
        dto.shippingAddress,
        subtotal,
        totalQuantity,
        paymentMethod,
      );

    const totalPrice = subtotal + shippingFee;
    const codAmount = paymentMethod === 'cod' ? subtotal : 0;
    if (!Number.isSafeInteger(totalPrice)) {
      throw new ConflictException('Tổng tiền đơn hàng vượt giới hạn.');
    }

    const now = new Date();
    const expiresAt =
      paymentMethod === 'bank'
        ? new Date(now.getTime() + this.expirationMinutes * 60_000)
        : undefined;
    const baseOrder = {
      userId: new Types.ObjectId(userId),
      items: orderItems,
      shippingAddress: {
        receiver: dto.shippingAddress.receiver.trim(),
        phone: dto.shippingAddress.phone.trim(),
        detail: dto.shippingAddress.detail.trim(),
        provinceId: resolvedIds?.provinceId ?? dto.shippingAddress.provinceId,
        provinceName: dto.shippingAddress.provinceName?.trim(),
        districtId: resolvedIds?.districtId ?? dto.shippingAddress.districtId,
        wardId: resolvedIds?.wardId ?? dto.shippingAddress.wardId,
        wardName: dto.shippingAddress.wardName?.trim(),
      },
      subtotal,
      shippingFee,
      codAmount,
      ...(shippingInfo ? { shipping: shippingInfo } : {}),
      totalPrice,
      status: 'pending',
      paymentMethod,
      paymentStatus: 'pending' as const,
      source: dto.source?.trim(),
      metadata: dto.metadata,
      ...(expiresAt ? { expiresAt } : {}),
    };

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = this.makeOrderCode();
      try {
        await this.orders.create({ ...baseOrder, code });
        return this.makePaymentResponse({
          paymentMethod,
          code,
          subtotal,
          shippingFee,
          codAmount,
          amount: totalPrice,
          expiresAt,
          shipping: shippingInfo,
        });
      } catch (error) {
        if (this.isDuplicateKey(error) && attempt < 4) continue;
        throw error;
      }
    }
    throw new ConflictException(
      'Không thể tạo mã đơn hàng duy nhất. Vui lòng thử lại.',
    );
  }

  private async createPaymentForExistingOrder(
    dto: CreatePaymentDto,
    userId: string,
  ) {
    if (!isValidObjectId(dto.orderId))
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    const order = await this.orders
      .findOne({
        _id: dto.orderId,
        userId: new Types.ObjectId(userId),
      })
      .exec();
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');
    if (order.status !== 'pending' || order.paymentStatus === 'paid') {
      throw new ConflictException('Đơn hàng không còn chờ thanh toán.');
    }
    if (order.manualReview) {
      throw new ConflictException('Đơn hàng đang chờ admin đối soát thủ công.');
    }

    const subtotal = order.subtotal ?? order.totalPrice;
    const shippingFee = order.shippingFee ?? 0;
    const paymentMethod: 'bank' | 'cod' = dto.paymentMethod ?? 'bank';

    const now = new Date();
    if (
      paymentMethod === 'bank' &&
      order.paymentMethod === 'bank' &&
      order.paymentStatus === 'pending' &&
      order.code &&
      order.expiresAt &&
      order.expiresAt > now
    ) {
      return this.makePaymentResponse({
        paymentMethod: 'bank',
        code: order.code,
        subtotal,
        shippingFee,
        codAmount: 0,
        amount: order.totalPrice,
        expiresAt: order.expiresAt,
        shipping: order.shipping,
      });
    }

    const expiresAt =
      paymentMethod === 'bank'
        ? new Date(now.getTime() + this.expirationMinutes * 60_000)
        : undefined;
    const codAmount = paymentMethod === 'cod' ? subtotal : 0;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = this.makeOrderCode();
      try {
        order.code = code;
        order.paymentMethod = paymentMethod;
        order.paymentStatus = 'pending';
        order.codAmount = codAmount;
        order.expiresAt = expiresAt;
        order.source = dto.source?.trim() || order.source;
        if (dto.metadata) order.metadata = dto.metadata;
        await order.save();
        return this.makePaymentResponse({
          paymentMethod,
          code,
          subtotal,
          shippingFee,
          codAmount,
          amount: order.totalPrice,
          expiresAt,
          shipping: order.shipping,
        });
      } catch (error) {
        if (this.isDuplicateKey(error) && attempt < 4) continue;
        throw error;
      }
    }
    throw new ConflictException(
      'Không thể tạo mã đơn hàng duy nhất. Vui lòng thử lại.',
    );
  }

  private isDuplicateKey(error: unknown) {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    );
  }

  async getPaymentStatus(code: string) {
    if (!new RegExp(`^${this.orderPrefix}[A-Z0-9]{8}$`).test(code))
      return { status: 'not_found' as const };
    const order = await this.orders
      .findOne({ code }, { paymentStatus: 1, expiresAt: 1 })
      .lean();
    if (!order) return { status: 'not_found' as const };

    if (
      order.paymentStatus === 'pending' &&
      order.expiresAt &&
      order.expiresAt <= new Date()
    ) {
      await this.orders.updateOne(
        {
          _id: order._id,
          paymentStatus: 'pending',
          expiresAt: { $lte: new Date() },
        },
        { $set: { paymentStatus: 'expired' } },
      );
      return { status: 'expired' as const };
    }
    return { status: order.paymentStatus || 'not_found' };
  }

  async listAdminOrders(params: {
    search?: string;
    paymentStatus?: string;
    status?: string;
    page?: string;
    limit?: string;
  }) {
    const page = Math.max(1, Number.parseInt(params.page || '1', 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(params.limit || '20', 10) || 20),
    );
    const filter: Record<string, unknown> = {};
    const validPaymentStatuses = ['pending', 'paid', 'expired'];
    const validOrderStatuses = [
      'pending',
      'confirmed',
      'shipping',
      'delivered',
      'cancelled',
    ];

    if (validPaymentStatuses.includes(params.paymentStatus || '')) {
      filter.paymentStatus = params.paymentStatus;
    }
    if (validOrderStatuses.includes(params.status || '')) {
      filter.status = params.status;
    }

    const search = params.search?.trim();
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const expression = new RegExp(escaped, 'i');
      filter.$or = [
        { code: expression },
        { 'shippingAddress.receiver': expression },
        { 'shippingAddress.phone': expression },
      ];
    }

    const [data, total] = await Promise.all([
      this.orders
        .find(filter)
        .select(
          'code userId items shippingAddress subtotal shippingFee codAmount shipping totalPrice status paymentMethod paymentStatus createdAt updatedAt expiresAt paidAt sepayTransactionId referenceCode receivedAmount manualReview manualReviewReason source',
        )
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.orders.countDocuments(filter).exec(),
    ]);

    return { data, total, page, limit };
  }

  async receiveSepayWebhook(
    signature: string | undefined,
    timestamp: string | undefined,
    rawBody: Buffer | undefined,
    payload: SepayPayload,
  ) {
    const hmacFailure = this.getHmacFailureReason(
      signature,
      timestamp,
      rawBody,
    );
    if (hmacFailure) {
      this.logger.warn(`Rejected SePay webhook: ${hmacFailure}`);
      throw new UnauthorizedException('Invalid SePay webhook signature.');
    }

    this.logger.log(
      `Received SePay webhook transaction ${String(payload?.id ?? 'unknown')}.`,
    );
    if (
      (typeof payload?.id !== 'number' && typeof payload?.id !== 'string') ||
      !Number.isFinite(Number(payload.id)) ||
      typeof payload.transferType !== 'string' ||
      typeof payload.transferAmount !== 'number' ||
      !Number.isFinite(payload.transferAmount)
    ) {
      throw new ConflictException('Invalid SePay webhook payload.');
    }

    const transactionId = String(payload.id);
    let log: WebhookLogDocument;
    try {
      log = await this.webhookLogs.create({
        transactionId,
        status: 'processing',
        code: payload.code ?? undefined,
        transferType: payload.transferType,
        payload,
      });
    } catch (error) {
      if (this.isDuplicateKey(error)) {
        const previous = await this.webhookLogs
          .findOne({ transactionId })
          .lean();
        if (!previous) return { success: true };
        if (
          ['processed', 'ignored', 'manual_review'].includes(previous.status)
        ) {
          return { success: true };
        }
        const staleProcessing =
          previous.status === 'processing' &&
          previous.updatedAt &&
          previous.updatedAt < new Date(Date.now() - 120_000);
        if (previous.status !== 'failed' && !staleProcessing)
          return { success: true };
        const claimed = await this.webhookLogs
          .findOneAndUpdate(
            { _id: previous._id, status: previous.status },
            {
              $set: {
                status: 'processing',
                payload,
                transferType: payload.transferType,
              },
              $unset: { error: 1 },
            },
            { new: true },
          )
          .exec();
        if (!claimed) return { success: true };
        log = claimed;
      } else {
        throw error;
      }
    }

    try {
      const finish = async (status: string, code?: string, error?: string) => {
        log.status = status;
        if (code !== undefined) log.code = code;
        if (error !== undefined) log.error = error;
        await log.save();
      };

      if (payload.transferType !== 'in') {
        await finish('ignored');
        return { success: true };
      }
      if (payload.accountNumber !== this.bankAccount) {
        await finish(
          'ignored',
          undefined,
          'Destination account did not match configuration.',
        );
        return { success: true };
      }

      const code = this.findOrderCode(payload);
      if (!code) {
        await finish('ignored');
        return { success: true };
      }
      log.code = code;

      const order = await this.orders.findOne({ code }).exec();
      if (!order) {
        await finish('ignored', code, 'No matching order.');
        return { success: true };
      }

      const now = new Date();
      const transactionAt = this.parseSepayTransactionTime(
        payload.transactionDate,
      );
      const paidBeforeDeadline = Boolean(
        order.expiresAt &&
        (transactionAt
          ? transactionAt <= order.expiresAt
          : order.expiresAt > now),
      );
      const expired = !paidBeforeDeadline;
      const retryWasAlreadyExpired =
        order.paymentStatus === 'expired' &&
        Boolean(transactionAt && paidBeforeDeadline);
      if (order.paymentStatus === 'paid') {
        await finish('ignored', code, 'Order was already paid.');
        return { success: true };
      }
      if (
        order.status !== 'pending' ||
        (order.paymentStatus !== 'pending' && !retryWasAlreadyExpired) ||
        expired ||
        payload.transferAmount < order.totalPrice
      ) {
        const reason =
          order.paymentStatus === 'expired' || expired
            ? 'Payment arrived after the order expired.'
            : order.status !== 'pending'
              ? `Order fulfillment status is ${order.status}.`
              : order.paymentStatus !== 'pending'
                ? `Order payment status is ${String(order.paymentStatus)}.`
                : 'Transfer amount is less than the order total.';
        if (
          order.paymentStatus === 'pending' ||
          order.paymentStatus === 'expired'
        ) {
          await this.orders.updateOne(
            { _id: order._id, paymentStatus: { $in: ['pending', 'expired'] } },
            {
              $set: {
                ...(expired ? { paymentStatus: 'expired' } : {}),
                manualReview: true,
                manualReviewReason: reason,
                sepayTransactionId: transactionId,
                referenceCode: payload.referenceCode,
                receivedAmount: payload.transferAmount,
              },
            },
          );
          await finish('manual_review', code, reason);
        } else {
          await finish('ignored', code, reason);
        }
        this.logger.warn(
          `SePay transaction ${transactionId} requires review: ${reason}`,
        );
        return { success: true };
      }

      const paid = await this.orders
        .findOneAndUpdate(
          {
            _id: order._id,
            status: 'pending',
            paymentStatus: retryWasAlreadyExpired ? 'expired' : 'pending',
            expiresAt: transactionAt ? { $gte: transactionAt } : { $gt: now },
            totalPrice: { $lte: payload.transferAmount },
          },
          {
            $set: {
              paymentStatus: 'paid',
              paidAt: transactionAt ?? now,
              sepayTransactionId: transactionId,
              referenceCode: payload.referenceCode,
              receivedAmount: payload.transferAmount,
              manualReview: false,
            },
            $unset: { manualReviewReason: 1 },
          },
          { new: true },
        )
        .exec();

      if (!paid) {
        const current = await this.orders.findById(order._id).lean();
        const reason =
          current?.paymentStatus === 'paid'
            ? 'Order was paid by another transaction.'
            : 'Order changed while this transaction was being processed.';
        await finish('ignored', code, reason);
        return { success: true };
      }

      await finish('processed', code);
      return { success: true };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown processing error.';
      this.logger.error(
        `Failed to process SePay transaction ${transactionId}: ${message}`,
      );
      try {
        log.status = 'failed';
        log.error = message;
        await log.save();
      } catch {
        this.logger.error(
          `Could not update webhook log for transaction ${transactionId}.`,
        );
      }
      throw error;
    }
  }

  private getHmacFailureReason(
    signature?: string,
    timestamp?: string,
    rawBody?: Buffer,
  ) {
    const secret =
      this.config.get<string>('SEPAY_WEBHOOK_SECRET') ||
      this.config.get<string>('SEPAY_WEBHOOK_KEY');
    const timestampSeconds = Number(timestamp);
    const signatureHex = signature?.match(/^sha256=([0-9a-f]{64})$/i)?.[1];
    if (!secret) return 'SEPAY_WEBHOOK_SECRET is not configured.';
    if (!signature || !timestamp || !rawBody)
      return 'Signature headers or raw request body are missing.';
    if (!Number.isInteger(timestampSeconds))
      return 'X-SePay-Timestamp is not a Unix timestamp in seconds.';
    const timestampAgeSeconds = Math.abs(Date.now() / 1000 - timestampSeconds);
    if (timestampAgeSeconds > 300) {
      return `X-SePay-Timestamp is outside the allowed 5-minute window (${Math.round(timestampAgeSeconds)} seconds).`;
    }
    if (!signatureHex)
      return 'X-SePay-Signature does not use the expected sha256=<hex> format.';

    const expected = createHmac('sha256', secret)
      .update(timestamp)
      .update('.')
      .update(rawBody)
      .digest();
    const actual = Buffer.from(signatureHex, 'hex');
    if (
      actual.length !== expected.length ||
      !timingSafeEqual(expected, actual)
    ) {
      return 'HMAC does not match the configured secret and raw request body.';
    }
    return undefined;
  }

  private findOrderCode(payload: SepayPayload) {
    let candidate: string | undefined;
    const escapedPrefix = this.orderPrefix.replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&',
    );
    if (payload.code === null) {
      candidate = payload.content?.match(
        new RegExp(`${escapedPrefix}[A-Z0-9]{8}`, 'i'),
      )?.[0];
    } else if (typeof payload.code === 'string') {
      candidate = payload.code;
    }
    if (!candidate) return undefined;
    return new RegExp(`^${escapedPrefix}[A-Z0-9]{8}$`, 'i').test(candidate)
      ? candidate.toUpperCase()
      : undefined;
  }

  private parseSepayTransactionTime(value?: string) {
    const match = value?.match(
      /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/,
    );
    if (!match) return undefined;

    const [, yearText, monthText, dayText, hourText, minuteText, secondText] =
      match;
    const parts = [
      yearText,
      monthText,
      dayText,
      hourText,
      minuteText,
      secondText,
    ].map(Number);
    const [year, month, day, hour, minute, second] = parts;
    const localTimeAsUtc = new Date(
      Date.UTC(year, month - 1, day, hour, minute, second),
    );
    if (
      localTimeAsUtc.getUTCFullYear() !== year ||
      localTimeAsUtc.getUTCMonth() !== month - 1 ||
      localTimeAsUtc.getUTCDate() !== day ||
      localTimeAsUtc.getUTCHours() !== hour ||
      localTimeAsUtc.getUTCMinutes() !== minute ||
      localTimeAsUtc.getUTCSeconds() !== second
    ) {
      return undefined;
    }

    // SePay transactionDate is Vietnam local time (UTC+7), without an offset.
    return new Date(localTimeAsUtc.getTime() - 7 * 60 * 60 * 1000);
  }

  private async expirePendingOrders() {
    try {
      const result = await this.orders
        .updateMany(
          {
            paymentMethod: 'bank',
            paymentStatus: 'pending',
            expiresAt: { $lte: new Date() },
          },
          { $set: { paymentStatus: 'expired' } },
        )
        .exec();
      if (result.modifiedCount > 0) {
        this.logger.log(`Expired ${result.modifiedCount} pending payment(s).`);
      }
    } catch (error) {
      this.logger.error(
        `Could not expire pending payments: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
}
