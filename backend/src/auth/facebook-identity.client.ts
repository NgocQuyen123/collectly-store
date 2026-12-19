import { Injectable, UnauthorizedException } from '@nestjs/common';

export type FacebookProfile = { id: string; name?: string; email?: string };

const GRAPH = 'https://graph.facebook.com/v21.0';

/** Gọi Graph API: kiểm tra access token thuộc đúng ứng dụng rồi lấy hồ sơ (id, tên, email). */
@Injectable()
export class FacebookIdentityClient {
  async verify(
    accessToken: string,
    appId: string,
    appSecret: string,
  ): Promise<FacebookProfile> {
    const debug = await this.get<{
      data?: { is_valid?: boolean; app_id?: string; user_id?: string };
    }>(
      `${GRAPH}/debug_token?input_token=${encodeURIComponent(accessToken)}&access_token=${encodeURIComponent(`${appId}|${appSecret}`)}`,
    );
    if (!debug.data?.is_valid || debug.data.app_id !== appId)
      throw new UnauthorizedException('Thông tin Facebook không hợp lệ');
    const profile = await this.get<FacebookProfile>(
      `${GRAPH}/me?fields=id,name,email&access_token=${encodeURIComponent(accessToken)}`,
    );
    if (!profile.id || profile.id !== debug.data.user_id)
      throw new UnauthorizedException('Thông tin Facebook không hợp lệ');
    return profile;
  }

  private async get<T>(url: string): Promise<T> {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);
    if (!response?.ok)
      throw new UnauthorizedException('Thông tin Facebook không hợp lệ');
    return (await response.json()) as T;
  }
}
