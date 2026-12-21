import { Injectable, UnauthorizedException } from '@nestjs/common';

export type GoogleClaims = {
  aud?: string;
  sub?: string;
  email?: string;
  email_verified?: string;
  name?: string;
};

/** Gọi Google tokeninfo để kiểm tra ID token của Google Identity Services. */
@Injectable()
export class GoogleIdentityClient {
  async verify(credential: string): Promise<GoogleClaims> {
    const response = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
      { signal: AbortSignal.timeout(10_000) },
    ).catch(() => null);
    if (!response?.ok)
      throw new UnauthorizedException('Thông tin Google không hợp lệ');
    return (await response.json()) as GoogleClaims;
  }
}
