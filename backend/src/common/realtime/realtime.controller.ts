import {
  Controller,
  MessageEvent,
  Query,
  Sse,
  UnauthorizedException,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { verifyToken } from '../auth/jwt';
import { RealtimeService } from './realtime.service';

/**
 * Luồng SSE cho thông báo và chat. EventSource không gửi được header,
 * nên token đi qua query `?token=`.
 */
@Controller('realtime')
export class RealtimeController {
  constructor(private readonly realtime: RealtimeService) {}

  @Sse('stream')
  stream(@Query('token') token?: string): Observable<MessageEvent> {
    const user = typeof token === 'string' ? verifyToken(token) : null;
    if (!user) throw new UnauthorizedException('Vui lòng đăng nhập');
    const channels = [`user:${user.sub}`];
    if (user.role === 'admin' || user.role === 'staff') channels.push('staff');
    return this.realtime.stream(channels);
  }
}
