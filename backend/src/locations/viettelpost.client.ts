import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const DEFAULT_VIETTELPOST_BASE_URL = 'https://partnerdev.viettelpost.vn';
const DEFAULT_VIETTELPOST_COOKIE = 'SERVERID=2; SERVERID=2';
const DEFAULT_TIMEOUT_MS = 10_000;

export interface ViettelPostRequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  token?: string;
  cookie?: string;
  label: string;
}

@Injectable()
export class ViettelPostClient {
  private readonly logger = new Logger(ViettelPostClient.name);

  constructor(private readonly config: ConfigService) {}

  get baseUrl(): string {
    return (
      this.config.get<string>('VIETTELPOST_BASE_URL')?.trim() ||
      DEFAULT_VIETTELPOST_BASE_URL
    ).replace(/\/+$/, '');
  }

  get defaultCookie(): string {
    const configured = this.config.get<string>('VIETTELPOST_COOKIE');
    return configured !== undefined
      ? configured.trim()
      : DEFAULT_VIETTELPOST_COOKIE;
  }

  get timeoutMs(): number {
    const raw = this.config.get<string>('VIETTELPOST_TIMEOUT_MS');
    if (raw === undefined || raw.trim() === '') return DEFAULT_TIMEOUT_MS;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TIMEOUT_MS;
  }

  async requestJson<T>(
    path: string,
    options: ViettelPostRequestOptions,
  ): Promise<T> {
    const method = options.method ?? 'GET';
    const url = `${this.baseUrl}${path}`;
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    const cookie =
      options.cookie !== undefined ? options.cookie.trim() : this.defaultCookie;
    if (cookie) {
      headers.Cookie = cookie;
    }

    if (options.token) {
      headers.Token = options.token;
    }

    let bodyString: string | undefined;
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json;charset=UTF-8';
      bodyString = JSON.stringify(options.body);
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers,
        body: bodyString,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      this.logger.warn(
        `Không thể kết nối API ${options.label} ViettelPost: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new BadGatewayException(
        `Không thể kết nối tới API ${options.label}`,
      );
    }

    if (!response.ok) {
      this.logger.warn(
        `API ${options.label} ViettelPost trả về HTTP ${response.status}`,
      );
      throw new BadGatewayException(
        `Lỗi khi gọi API ${options.label} từ hệ thống vận chuyển`,
      );
    }

    try {
      return (await response.json()) as T;
    } catch {
      this.logger.warn(
        `Phản hồi API ${options.label} ViettelPost không phải JSON hợp lệ`,
      );
      throw new BadGatewayException(
        `Dữ liệu ${options.label} trả về không hợp lệ`,
      );
    }
  }
}
