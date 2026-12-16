import {
  BadGatewayException,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { ViettelPostClient } from '../locations/viettelpost.client';
import { ShippingController } from './shipping.controller';
import { ShippingSettingsService } from './shipping-settings.service';
import { ShippingService } from './shipping.service';

jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));
jest.mock('@nestjs/mongoose', () => ({
  InjectModel: () => () => undefined,
  Prop: () => () => undefined,
  Schema: () => () => undefined,
  SchemaFactory: { createForClass: () => ({ index: () => undefined }) },
}));
jest.mock('./shipping-rules.service', () => ({
  ShippingRulesService: class ShippingRulesService {},
}));

function makeConfig(
  values: Record<string, string | undefined> = {},
): ConfigService {
  return {
    get: jest.fn((key: string) => values[key]),
  } as unknown as ConfigService;
}

function makeService(values: Record<string, string | undefined> = {}) {
  const config = makeConfig(values);
  const client = new ViettelPostClient(config);
  // Chưa có cấu hình trong DB → dùng biến môi trường.
  const settingsModel = {
    findOne: () => ({ lean: () => Promise.resolve(null) }),
  };
  const settings = new ShippingSettingsService(
    settingsModel as never,
    client,
    config,
  );
  return new ShippingService(config, client, settings);
}

describe('ShippingService', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('calls ViettelPost getPriceAllNlp with Token and Cookie and normalizes the response', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          SENDER_ADDRESS: {
            PROVINCE_ID: 1,
            DISTRICT_ID: 25,
            WARD_ID: 498,
            ADDRESS: 'P.Đại Mỗ - Q.Nam Từ Liêm - TP.Hà Nội',
          },
          RECEIVER_ADDRESS: {
            PROVINCE_ID: 1,
            DISTRICT_ID: 4,
            WARD_ID: 74,
            ADDRESS: 'P.Định Công - Q.Hoàng Mai - TP.Hà Nội',
          },
          RESULT: [
            {
              MA_DV_CHINH: 'PHS',
              TEN_DICHVU: 'Nội tỉnh tiết kiệm',
              GIA_CUOC: 16500,
              THOI_GIAN: '24 giờ',
              EXCHANGE_WEIGHT: 0,
              EXTRA_SERVICE: [
                {
                  SERVICE_CODE: 'GGD',
                  SERVICE_NAME: 'Giao Bưu phẩm tại điểm giao dịch',
                  DESCRIPTION: null,
                },
              ],
            },
          ],
        }),
    });
    global.fetch = fetchMock;

    const service = makeService({
      VIETTELPOST_TOKEN: 'jwt-token-demo',
      VIETTELPOST_ORDER_COOKIE: 'SERVERID=A',
    });

    const result = await service.calculatePrices({
      senderAddress: 'Đại Mỗ, Nam Từ Liêm, Hà Nội',
      receiverAddress: 'Định Công, Hoàng Mai, Hà Nội',
      receiverProvince: 1,
      productType: 'HH',
      productWeight: 100,
      productPrice: 5000000,
      moneyCollection: 5000000,
      productLength: 0,
      productWidth: 0,
      productHeight: 0,
      type: 1,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://partnerdev.viettelpost.vn/v2/order/getPriceAllNlp',
      expect.objectContaining({
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json;charset=UTF-8',
          Cookie: 'SERVERID=A',
          Token: 'jwt-token-demo',
        },
        body: JSON.stringify({
          SENDER_ADDRESS: 'Đại Mỗ, Nam Từ Liêm, Hà Nội',
          RECEIVER_ADDRESS: 'Định Công, Hoàng Mai, Hà Nội',
          PRODUCT_TYPE: 'HH',
          PRODUCT_WEIGHT: 100,
          PRODUCT_PRICE: 5000000,
          MONEY_COLLECTION: 5000000,
          PRODUCT_LENGTH: 0,
          PRODUCT_WIDTH: 0,
          PRODUCT_HEIGHT: 0,
          TYPE: 1,
          RECEIVER_PROVINCE: 1,
        }),
      }),
    );

    expect(result).toEqual({
      senderAddress: {
        provinceId: 1,
        districtId: 25,
        wardId: 498,
        address: 'P.Đại Mỗ - Q.Nam Từ Liêm - TP.Hà Nội',
      },
      receiverAddress: {
        provinceId: 1,
        districtId: 4,
        wardId: 74,
        address: 'P.Định Công - Q.Hoàng Mai - TP.Hà Nội',
      },
      services: [
        {
          serviceCode: 'PHS',
          serviceName: 'Nội tỉnh tiết kiệm',
          fee: 16500,
          estimatedTime: '24 giờ',
          exchangeWeight: 0,
          extraServices: [
            {
              serviceCode: 'GGD',
              serviceName: 'Giao Bưu phẩm tại điểm giao dịch',
              description: null,
            },
          ],
        },
      ],
    });
  });

  it('uses VIETTELPOST_SENDER_ADDRESS fallback when senderAddress is omitted', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ RESULT: [] }),
    });
    global.fetch = fetchMock;

    const service = makeService({
      VIETTELPOST_TOKEN: 'jwt-token-demo',
      VIETTELPOST_SENDER_ADDRESS: 'Kho Hà Nội',
    });

    await service.calculatePrices({
      receiverAddress: 'Quận 1, TP.HCM',
      productWeight: 500,
    });

    const calls = fetchMock.mock.calls as Array<[string, { body: string }]>;
    const callOptions = calls[0][1];
    expect(JSON.parse(callOptions.body)).toMatchObject({
      SENDER_ADDRESS: 'Kho Hà Nội',
      RECEIVER_ADDRESS: 'Quận 1, TP.HCM',
      PRODUCT_TYPE: 'HH',
      PRODUCT_WEIGHT: 500,
      TYPE: 1,
    });
  });

  it('throws ServiceUnavailableException if VIETTELPOST_TOKEN is missing', async () => {
    const service = makeService();
    await expect(
      service.calculatePrices({
        senderAddress: 'Hà Nội',
        receiverAddress: 'TP.HCM',
        productWeight: 100,
      }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('throws BadRequestException if neither senderAddress nor VIETTELPOST_SENDER_ADDRESS is provided', async () => {
    const service = makeService({ VIETTELPOST_TOKEN: 'jwt-token-demo' });
    await expect(
      service.calculatePrices({
        receiverAddress: 'TP.HCM',
        productWeight: 100,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('throws BadGatewayException when ViettelPost returns an error payload or invalid data', async () => {
    const service = makeService({ VIETTELPOST_TOKEN: 'jwt-token-demo' });

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          status: 400,
          error: true,
          message: 'Không xác định được địa chỉ',
        }),
    });

    await expect(
      service.calculatePrices({
        senderAddress: 'Hà Nội',
        receiverAddress: 'Không rõ',
        productWeight: 100,
      }),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('calls ViettelPost getPrice with IDs and normalizes fee breakdown', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          status: 200,
          error: false,
          message: 'OK',
          data: {
            MONEY_TOTAL_OLD: 14700,
            MONEY_TOTAL: 14700,
            MONEY_TOTAL_FEE: 13363,
            MONEY_FEE: 0,
            MONEY_COLLECTION_FEE: 0,
            MONEY_OTHER_FEE: 0,
            MONEY_VAS: 0,
            MONEY_VAT: 1337,
            KPI_HT: 48,
          },
        }),
    });
    global.fetch = fetchMock;

    const service = makeService({
      VIETTELPOST_TOKEN: 'jwt-token-demo',
      VIETTELPOST_ORDER_COOKIE: 'SERVERID=A',
    });

    const result = await service.calculatePriceByIds({
      senderProvince: 1,
      senderDistrict: 12,
      senderWard: 49876,
      receiverProvince: 1,
      receiverDistrict: 12,
      receiverWard: 49876,
      productType: 'HH',
      productWeight: 100,
      productPrice: 96000,
      moneyCollection: 0,
      nationalType: 1,
      productLength: 0,
      productWidth: 0,
      productHeight: 0,
      orderService: 'VHT',
      orderServiceAdd: '',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://partnerdev.viettelpost.vn/v2/order/getPrice',
      expect.objectContaining({
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json;charset=UTF-8',
          Cookie: 'SERVERID=A',
          Token: 'jwt-token-demo',
        },
        body: JSON.stringify({
          PRODUCT_WEIGHT: 100,
          PRODUCT_PRICE: 96000,
          MONEY_COLLECTION: 0,
          ORDER_SERVICE: 'VHT',
          ORDER_SERVICE_ADD: '',
          SENDER_PROVINCE: 1,
          SENDER_DISTRICT: 12,
          SENDER_WARD: 49876,
          RECEIVER_PROVINCE: 1,
          RECEIVER_DISTRICT: 12,
          RECEIVER_WARD: 49876,
          PRODUCT_LENGTH: 0,
          PRODUCT_WIDTH: 0,
          PRODUCT_HEIGHT: 0,
          PRODUCT_TYPE: 'HH',
          NATIONAL_TYPE: 1,
        }),
      }),
    );

    expect(result).toEqual({
      moneyTotalOld: 14700,
      moneyTotal: 14700,
      moneyTotalFee: 13363,
      moneyFee: 0,
      moneyCollectionFee: 0,
      moneyOtherFee: 0,
      moneyVas: 0,
      moneyVat: 1337,
      kpiHt: 48,
    });
  });

  it('uses sender ID env fallbacks and validates missing sender IDs in getPrice', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          status: 200,
          error: false,
          message: 'OK',
          data: { MONEY_TOTAL: 20000 },
        }),
    });
    global.fetch = fetchMock;

    const withEnv = makeService({
      VIETTELPOST_TOKEN: 'jwt-token-demo',
      VIETTELPOST_SENDER_PROVINCE: '1',
      VIETTELPOST_SENDER_DISTRICT: '12',
      VIETTELPOST_SENDER_WARD: '49876',
    });

    await withEnv.calculatePriceByIds({
      receiverProvince: 2,
      receiverDistrict: 20,
      receiverWard: 500,
      productWeight: 300,
      orderService: 'VCN',
    });

    const calls = fetchMock.mock.calls as Array<[string, { body: string }]>;
    expect(JSON.parse(calls[0][1].body)).toMatchObject({
      SENDER_PROVINCE: 1,
      SENDER_DISTRICT: 12,
      SENDER_WARD: 49876,
      PRODUCT_TYPE: 'HH',
      NATIONAL_TYPE: 1,
    });

    const missingEnv = makeService({ VIETTELPOST_TOKEN: 'jwt-token-demo' });
    await expect(
      missingEnv.calculatePriceByIds({
        receiverProvince: 2,
        receiverDistrict: 20,
        receiverWard: 500,
        productWeight: 300,
        orderService: 'VCN',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('ShippingController', () => {
  it('delegates calculatePrices and calculatePriceByIds bodies to ShippingService', async () => {
    const calculatePrices = jest.fn().mockResolvedValue({
      senderAddress: null,
      receiverAddress: null,
      services: [],
    });
    const calculatePriceByIds = jest.fn().mockResolvedValue({
      moneyTotalOld: 0,
      moneyTotal: 0,
      moneyTotalFee: 0,
      moneyFee: 0,
      moneyCollectionFee: 0,
      moneyOtherFee: 0,
      moneyVas: 0,
      moneyVat: 0,
      kpiHt: 0,
    });
    const controller = new ShippingController(
      {
        calculatePrices,
        calculatePriceByIds,
      } as unknown as ShippingService,
      {} as never,
    );

    const nlpDto = {
      senderAddress: 'Hà Nội',
      receiverAddress: 'TP.HCM',
      productWeight: 200,
    };
    await controller.calculatePrices(nlpDto);
    expect(calculatePrices).toHaveBeenCalledWith(nlpDto);

    const idDto = {
      senderProvince: 1,
      senderDistrict: 12,
      senderWard: 49876,
      receiverProvince: 1,
      receiverDistrict: 12,
      receiverWard: 49876,
      productWeight: 100,
      orderService: 'VHT',
    };
    await controller.calculatePriceByIds(idDto);
    expect(calculatePriceByIds).toHaveBeenCalledWith(idDto);
  });
});
