import { BadGatewayException, BadRequestException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { LocationsController } from './locations.controller';
import { LocationsService } from './locations.service';
import { ViettelPostClient } from './viettelpost.client';

// Avoid loading the ESM @nestjs/config package in Jest CommonJS unit tests.
jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));

function makeConfig(
  values: Record<string, string | undefined> = {},
): ConfigService {
  return {
    get: jest.fn((key: string) => values[key]),
  } as unknown as ConfigService;
}

function makeService(values: Record<string, string | undefined> = {}) {
  const config = makeConfig(values);
  return new LocationsService(config, new ViettelPostClient(config));
}

describe('LocationsService', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('fetches provinces from ViettelPost with default URL and cookie and normalizes PROVINCE_NAME/WPROVINCE_NAME', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          status: 200,
          error: false,
          message: 'OK',
          data: [
            {
              PROVINCE_ID: 5,
              PROVINCE_CODE: 'ADM1-92',
              PROVINCE_NAME: 'Thành phố Cần Thơ',
            },
            {
              PROVINCE_ID: 37,
              PROVINCE_CODE: 'ADM1-46',
              WPROVINCE_NAME: 'Thành phố Huế',
            },
            {
              PROVINCE_ID: null,
              PROVINCE_NAME: 'Invalid item',
            },
          ],
        }),
    });
    global.fetch = fetchMock;

    const service = makeService();
    const result = await service.getProvinces();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://partnerdev.viettelpost.vn/v3/categories/listProvinceNew',
      expect.objectContaining({
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Cookie: 'SERVERID=2; SERVERID=2',
        },
      }),
    );
    expect(result).toEqual([
      {
        provinceId: 5,
        provinceCode: 'ADM1-92',
        provinceName: 'Thành phố Cần Thơ',
      },
      {
        provinceId: 37,
        provinceCode: 'ADM1-46',
        provinceName: 'Thành phố Huế',
      },
    ]);
  });

  it('filters provinces by search query, caches within TTL, and deduplicates concurrent fetches', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          status: 200,
          error: false,
          message: 'OK',
          data: [
            {
              PROVINCE_ID: 5,
              PROVINCE_CODE: 'ADM1-92',
              PROVINCE_NAME: 'Thành phố Cần Thơ',
            },
            {
              PROVINCE_ID: 37,
              PROVINCE_CODE: 'ADM1-46',
              WPROVINCE_NAME: 'Thành phố Huế',
            },
          ],
        }),
    });
    global.fetch = fetchMock;

    const service = makeService();
    const [filtered, byCode] = await Promise.all([
      service.getProvinces({ search: 'huế' }),
      service.getProvinces({ search: 'adm1-92' }),
    ]);

    expect(filtered).toEqual([
      {
        provinceId: 37,
        provinceCode: 'ADM1-46',
        provinceName: 'Thành phố Huế',
      },
    ]);
    expect(byCode).toEqual([
      {
        provinceId: 5,
        provinceCode: 'ADM1-92',
        provinceName: 'Thành phố Cần Thơ',
      },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await service.getProvinces({ refresh: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('fetches wards by provinceId, caches per provinceId, and filters by search', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          status: 200,
          error: false,
          message: 'OK',
          data: [
            {
              WARDS_ID: 9762,
              WARDS_NAME: 'XÃ AN THẠNH',
              DISTRICT_ID: 563,
            },
            {
              WARDS_ID: 9763,
              WARDS_NAME: 'XÃ LONG THÀNH BẮC',
              DISTRICT_ID: 564,
            },
            {
              WARDS_ID: null,
              WARDS_NAME: 'Invalid ward',
            },
          ],
        }),
    });
    global.fetch = fetchMock;

    const service = makeService();
    const [allWards, filteredWards] = await Promise.all([
      service.getWards(1),
      service.getWards(1, { search: 'long thành' }),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://partnerdev.viettelpost.vn/v3/categories/listWardsNew?provinceId=1',
      expect.objectContaining({
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Cookie: 'SERVERID=2; SERVERID=2',
        },
      }),
    );
    expect(allWards).toEqual([
      {
        wardId: 9762,
        wardName: 'XÃ AN THẠNH',
        provinceId: 1,
        districtId: 563,
      },
      {
        wardId: 9763,
        wardName: 'XÃ LONG THÀNH BẮC',
        provinceId: 1,
        districtId: 564,
      },
    ]);
    expect(filteredWards).toEqual([
      {
        wardId: 9763,
        wardName: 'XÃ LONG THÀNH BẮC',
        provinceId: 1,
        districtId: 564,
      },
    ]);

    await service.getWards(1, { refresh: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('rejects invalid provinceId values when fetching wards', async () => {
    const service = makeService();
    await expect(service.getWards(0)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(service.getWards(-5)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(service.getWards(1.5)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('supports custom VIETTELPOST_BASE_URL and VIETTELPOST_COOKIE', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          status: 200,
          error: false,
          message: 'OK',
          data: [],
        }),
    });
    global.fetch = fetchMock;

    const service = makeService({
      VIETTELPOST_BASE_URL: 'https://partner.viettelpost.vn/',
      VIETTELPOST_COOKIE: 'SERVERID=9',
    });

    await service.getProvinces();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://partner.viettelpost.vn/v3/categories/listProvinceNew',
      expect.objectContaining({
        headers: {
          Accept: 'application/json',
          Cookie: 'SERVERID=9',
        },
      }),
    );
  });

  it('throws BadGatewayException when network fails, HTTP is not ok, JSON is invalid, or upstream reports error', async () => {
    const service = makeService({ PROVINCES_CACHE_TTL_MS: '0' });

    global.fetch = jest.fn().mockRejectedValue(new Error('ETIMEDOUT'));
    await expect(service.getProvinces()).rejects.toBeInstanceOf(
      BadGatewayException,
    );

    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503 });
    await expect(service.getWards(1)).rejects.toBeInstanceOf(
      BadGatewayException,
    );

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.reject(new SyntaxError('Unexpected token')),
    });
    await expect(service.getProvinces()).rejects.toBeInstanceOf(
      BadGatewayException,
    );

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({ status: 500, error: true, message: 'Server error' }),
    });
    await expect(service.getWards(1)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });
});

describe('LocationsController', () => {
  it('delegates provinces and wards query/param requests to LocationsService', async () => {
    const getProvinces = jest.fn().mockResolvedValue([]);
    const getWards = jest.fn().mockResolvedValue([]);
    const controller = new LocationsController({
      getProvinces,
      getWards,
    } as unknown as LocationsService);

    await controller.getProvinces('Hà Nội', 'true');
    expect(getProvinces).toHaveBeenCalledWith({
      search: 'Hà Nội',
      refresh: true,
    });

    await controller.getProvinces(undefined, '0');
    expect(getProvinces).toHaveBeenCalledWith({
      search: undefined,
      refresh: false,
    });

    await controller.getWardsByQuery('1', 'An Thạnh', '1');
    expect(getWards).toHaveBeenCalledWith(1, {
      search: 'An Thạnh',
      refresh: true,
    });

    await controller.getWardsByProvinceParam('5', undefined, undefined);
    expect(getWards).toHaveBeenCalledWith(5, {
      search: undefined,
      refresh: false,
    });

    expect(() => controller.getWardsByQuery(undefined)).toThrow(
      BadRequestException,
    );
    expect(() => controller.getWardsByQuery('abc')).toThrow(
      BadRequestException,
    );
  });
});
