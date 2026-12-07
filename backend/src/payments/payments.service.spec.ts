import { BadRequestException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Model } from 'mongoose';
import { OrderCodeService } from '../orders/order-code.service';
import { OrderItemsService } from '../orders/order-items.service';
import type { OrderReconciliationService } from '../orders/order-reconciliation.service';
import { OrderShippingQuoteService } from '../orders/order-shipping-quote.service';
import { OrdersService } from '../orders/orders.service';
import type { OrderDocument } from '../orders/schemas/order.schema';
import type { ProductsService } from '../products/products.service';
import type { ShippingService } from '../shipping/shipping.service';
import { PaymentsService } from './payments.service';

jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));
jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('../orders/schemas/order.schema', () => ({ Order: class Order {} }));
jest.mock('../products/products.service', () => ({
  ProductsService: class ProductsService {},
}));
jest.mock('../shipping/shipping.service', () => ({
  ShippingService: class ShippingService {},
}));

describe('PaymentsService shipping integration', () => {
  const productId = '507f1f77bcf86cd799439011';
  const userId = '507f1f77bcf86cd799439022';

  function createService() {
    const productsService = {
      findActiveByIds: jest.fn().mockResolvedValue([
        {
          _id: { toString: () => productId },
          name: 'iPhone 16 Pro',
          isActive: true,
          variants: [
            {
              sku: 'IP16P-256',
              price: 25_000_000,
              stock: 5,
              color: {
                name: 'Titan Đen',
                hex: '#111111',
                images: [
                  {
                    url: 'https://res.cloudinary.com/demo/image/upload/a.jpg',
                  },
                ],
              },
              options: { storage: '256GB' },
            },
          ],
        },
      ]),
    };

    const orderModel = {
      create: jest.fn((doc: Record<string, unknown>) => Promise.resolve(doc)),
    };

    const config = {
      get: jest.fn((key: string) => {
        const defaults: Record<string, string> = {
          BANK_NAME: 'TPBank',
          BANK_ACCOUNT: '00002346971',
          ORDER_PREFIX: 'DH',
          ORDER_EXPIRE_MINUTES: '15',
        };
        return defaults[key];
      }),
    } as unknown as ConfigService;

    const shippingService = {
      calculatePrices: jest.fn(),
      calculatePriceByIds: jest.fn(),
    };

    const ordersService = new OrdersService(
      orderModel as unknown as Model<OrderDocument>,
      new OrderItemsService(productsService as unknown as ProductsService),
      new OrderShippingQuoteService(
        shippingService as unknown as ShippingService,
      ),
      new OrderCodeService(config),
      {} as OrderReconciliationService,
      config,
    );
    const service = new PaymentsService(ordersService, config);

    return { service, orderModel, shippingService };
  }

  it('adds shipping fee to QR amount and passes moneyCollection=0 for online bank payment', async () => {
    const { service, orderModel, shippingService } = createService();
    shippingService.calculatePriceByIds.mockResolvedValue({
      moneyTotalOld: 30_000,
      moneyTotal: 30_000,
      moneyTotalFee: 27_273,
      moneyFee: 0,
      moneyCollectionFee: 0,
      moneyOtherFee: 0,
      moneyVas: 0,
      moneyVat: 2_727,
      kpiHt: 24,
    });

    const result = await service.createPayment(
      {
        items: [{ productId, sku: 'IP16P-256', quantity: 1 }],
        shippingAddress: {
          receiver: 'Nguyễn Văn A',
          phone: '0901234567',
          detail: '12 Nguyễn Trãi, Hà Nội',
          provinceId: 1,
          districtId: 12,
          wardId: 49876,
        },
        paymentMethod: 'bank',
        shipping: {
          orderService: 'VHT',
          serviceName: 'Hỏa tốc',
          productWeight: 400,
        },
      },
      userId,
      userId,
    );

    expect(shippingService.calculatePriceByIds).toHaveBeenCalledWith(
      expect.objectContaining({
        receiverProvince: 1,
        receiverDistrict: 12,
        receiverWard: 49876,
        productPrice: 25_000_000,
        moneyCollection: 0,
        productWeight: 400,
        orderService: 'VHT',
      }),
    );

    expect(result.paymentMethod).toBe('bank');
    expect(result.subtotal).toBe(25_000_000);
    expect(result.shippingFee).toBe(30_000);
    expect(result.codAmount).toBe(0);
    expect(result.amount).toBe(25_030_000);
    expect(result.qrUrl).toContain('amount=25030000');
    expect(result.expiresAt).toBeInstanceOf(Date);
    expect(orderModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentMethod: 'bank',
        subtotal: 25_000_000,
        shippingFee: 30_000,
        codAmount: 0,
        totalPrice: 25_030_000,
      }),
    );
  });

  it('passes moneyCollection=subtotal and skips QR creation for COD payment', async () => {
    const { service, orderModel, shippingService } = createService();
    shippingService.calculatePrices.mockResolvedValue({
      senderAddress: {
        provinceId: 1,
        districtId: 25,
        wardId: 498,
        address: 'Kho Hà Nội',
      },
      receiverAddress: {
        provinceId: 5,
        districtId: 563,
        wardId: 9762,
        address: 'Xã An Thạnh, Cần Thơ',
      },
      services: [
        {
          serviceCode: 'PHS',
          serviceName: 'Nội tỉnh tiết kiệm',
          fee: 22_000,
          estimatedTime: '24 giờ',
          exchangeWeight: 0,
          extraServices: [],
        },
      ],
    });

    const result = await service.createPayment(
      {
        items: [{ productId, sku: 'IP16P-256', quantity: 1 }],
        shippingAddress: {
          receiver: 'Trần Thị B',
          phone: '0987654321',
          detail: 'Xã An Thạnh, Thành phố Cần Thơ',
          provinceId: 5,
        },
        paymentMethod: 'cod',
        shipping: {
          orderService: 'PHS',
        },
      },
      userId,
      userId,
    );

    expect(shippingService.calculatePrices).toHaveBeenCalledWith(
      expect.objectContaining({
        receiverAddress: 'Xã An Thạnh, Thành phố Cần Thơ',
        receiverProvince: 5,
        productPrice: 25_000_000,
        moneyCollection: 25_000_000,
      }),
    );

    expect(result.paymentMethod).toBe('cod');
    expect(result.subtotal).toBe(25_000_000);
    expect(result.shippingFee).toBe(22_000);
    expect(result.codAmount).toBe(25_000_000);
    expect(result.amount).toBe(25_022_000);
    expect(result.qrUrl).toBeUndefined();
    expect(result.expiresAt).toBeUndefined();
    expect(orderModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentMethod: 'cod',
        subtotal: 25_000_000,
        shippingFee: 22_000,
        codAmount: 25_000_000,
        totalPrice: 25_022_000,
      }),
    );
  });

  it('rejects unavailable orderService when calculating NLP shipping quote', async () => {
    const { service, shippingService } = createService();
    shippingService.calculatePrices.mockResolvedValue({
      senderAddress: null,
      receiverAddress: null,
      services: [
        {
          serviceCode: 'PHS',
          serviceName: 'Nội tỉnh tiết kiệm',
          fee: 16_500,
          estimatedTime: '24 giờ',
          exchangeWeight: 0,
          extraServices: [],
        },
      ],
    });

    await expect(
      service.createPayment(
        {
          items: [{ productId, sku: 'IP16P-256', quantity: 1 }],
          shippingAddress: {
            receiver: 'Test',
            phone: '0900000000',
            detail: 'Hà Nội',
          },
          paymentMethod: 'bank',
          shipping: {
            orderService: 'NON_EXISTENT',
          },
        },
        userId,
        userId,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
