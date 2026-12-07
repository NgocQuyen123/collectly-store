import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  Province,
  ViettelPostApiResponse,
  ViettelPostProvinceItem,
  ViettelPostWardItem,
  Ward,
} from './locations.types';
import { ViettelPostClient } from './viettelpost.client';

const DEFAULT_CACHE_TTL_MS = 3_600_000;

@Injectable()
export class LocationsService {
  private readonly logger = new Logger(LocationsService.name);
  private cachedProvinces?: { items: Province[]; expiresAt: number };
  private inflightProvinces?: Promise<Province[]>;
  private readonly cachedWards = new Map<
    number,
    { items: Ward[]; expiresAt: number }
  >();
  private readonly inflightWards = new Map<number, Promise<Ward[]>>();

  constructor(
    private readonly config: ConfigService,
    private readonly viettelPost: ViettelPostClient,
  ) {}

  private get cacheTtlMs(): number {
    const raw =
      this.config.get<string>('LOCATIONS_CACHE_TTL_MS') ??
      this.config.get<string>('PROVINCES_CACHE_TTL_MS');
    if (raw === undefined || raw.trim() === '') return DEFAULT_CACHE_TTL_MS;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0
      ? parsed
      : DEFAULT_CACHE_TTL_MS;
  }

  async getProvinces(options?: {
    search?: string;
    refresh?: boolean;
  }): Promise<Province[]> {
    const now = Date.now();
    let provinces: Province[];

    if (
      !options?.refresh &&
      this.cachedProvinces &&
      this.cachedProvinces.expiresAt > now
    ) {
      provinces = this.cachedProvinces.items;
    } else {
      provinces = await this.loadProvinces();
    }

    const search = options?.search?.trim().toLowerCase();
    if (!search) {
      return [...provinces];
    }

    return provinces.filter(
      (item) =>
        item.provinceName.toLowerCase().includes(search) ||
        item.provinceCode.toLowerCase().includes(search),
    );
  }

  async getWards(
    provinceId: number,
    options?: { search?: string; refresh?: boolean },
  ): Promise<Ward[]> {
    if (!Number.isInteger(provinceId) || provinceId <= 0) {
      throw new BadRequestException('provinceId phải là số nguyên dương');
    }

    const now = Date.now();
    const cached = this.cachedWards.get(provinceId);
    let wards: Ward[];

    if (!options?.refresh && cached && cached.expiresAt > now) {
      wards = cached.items;
    } else {
      wards = await this.loadWards(provinceId);
    }

    const search = options?.search?.trim().toLowerCase();
    if (!search) {
      return [...wards];
    }

    return wards.filter((item) => item.wardName.toLowerCase().includes(search));
  }

  private async loadProvinces(): Promise<Province[]> {
    if (this.inflightProvinces) {
      return this.inflightProvinces;
    }

    this.inflightProvinces = this.fetchProvincesFromUpstream().finally(() => {
      this.inflightProvinces = undefined;
    });

    return this.inflightProvinces;
  }

  private async loadWards(provinceId: number): Promise<Ward[]> {
    const existing = this.inflightWards.get(provinceId);
    if (existing) {
      return existing;
    }

    const request = this.fetchWardsFromUpstream(provinceId).finally(() => {
      this.inflightWards.delete(provinceId);
    });
    this.inflightWards.set(provinceId, request);

    return request;
  }

  private async fetchProvincesFromUpstream(): Promise<Province[]> {
    const rawItems = await this.fetchViettelPostList<ViettelPostProvinceItem>(
      '/v3/categories/listProvinceNew',
      'lấy danh sách tỉnh/thành',
    );

    const provinces = rawItems
      .map((item) => this.normalizeProvince(item))
      .filter((item): item is Province => item !== null);

    const ttlMs = this.cacheTtlMs;
    if (ttlMs > 0) {
      this.cachedProvinces = {
        items: provinces,
        expiresAt: Date.now() + ttlMs,
      };
    } else {
      this.cachedProvinces = undefined;
    }

    return provinces;
  }

  private async fetchWardsFromUpstream(provinceId: number): Promise<Ward[]> {
    const rawItems = await this.fetchViettelPostList<ViettelPostWardItem>(
      `/v3/categories/listWardsNew?provinceId=${provinceId}`,
      'lấy danh sách phường/xã',
    );

    const wards = rawItems
      .map((item) => this.normalizeWard(item, provinceId))
      .filter((item): item is Ward => item !== null);

    const ttlMs = this.cacheTtlMs;
    if (ttlMs > 0) {
      this.cachedWards.set(provinceId, {
        items: wards,
        expiresAt: Date.now() + ttlMs,
      });
    } else {
      this.cachedWards.delete(provinceId);
    }

    return wards;
  }

  private async fetchViettelPostList<T>(
    path: string,
    label: string,
  ): Promise<T[]> {
    const payload = await this.viettelPost.requestJson<
      ViettelPostApiResponse<T>
    >(path, { method: 'GET', label });

    if (
      !payload ||
      typeof payload !== 'object' ||
      payload.error === true ||
      (payload.status !== undefined && payload.status !== 200) ||
      !Array.isArray(payload.data)
    ) {
      this.logger.warn(
        `API ${label} ViettelPost báo lỗi: ${payload?.message ?? 'Dữ liệu không hợp lệ'}`,
      );
      throw new BadGatewayException(
        `Hệ thống vận chuyển trả về dữ liệu ${label} không hợp lệ`,
      );
    }

    return payload.data;
  }

  private normalizeProvince(item: ViettelPostProvinceItem): Province | null {
    if (
      !item ||
      typeof item !== 'object' ||
      typeof item.PROVINCE_ID !== 'number' ||
      !Number.isFinite(item.PROVINCE_ID)
    ) {
      return null;
    }

    // ViettelPost's documentation sample includes both PROVINCE_NAME and WPROVINCE_NAME.
    const rawName = item.PROVINCE_NAME ?? item.WPROVINCE_NAME;
    const provinceName = typeof rawName === 'string' ? rawName.trim() : '';
    if (!provinceName) {
      return null;
    }

    const provinceCode =
      typeof item.PROVINCE_CODE === 'string' ? item.PROVINCE_CODE.trim() : '';

    return {
      provinceId: item.PROVINCE_ID,
      provinceCode,
      provinceName,
    };
  }

  private normalizeWard(
    item: ViettelPostWardItem,
    requestedProvinceId: number,
  ): Ward | null {
    if (
      !item ||
      typeof item !== 'object' ||
      typeof item.WARDS_ID !== 'number' ||
      !Number.isFinite(item.WARDS_ID)
    ) {
      return null;
    }

    const wardName =
      typeof item.WARDS_NAME === 'string' ? item.WARDS_NAME.trim() : '';
    if (!wardName) {
      return null;
    }

    const provinceId =
      typeof item.PROVINCE_ID === 'number' && Number.isFinite(item.PROVINCE_ID)
        ? item.PROVINCE_ID
        : requestedProvinceId;

    const ward: Ward = {
      wardId: item.WARDS_ID,
      wardName,
      provinceId,
    };

    if (
      typeof item.DISTRICT_ID === 'number' &&
      Number.isFinite(item.DISTRICT_ID)
    ) {
      ward.districtId = item.DISTRICT_ID;
    }

    return ward;
  }
}
