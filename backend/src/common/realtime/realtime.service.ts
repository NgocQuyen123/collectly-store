import { Injectable, MessageEvent } from '@nestjs/common';
import {
  filter,
  finalize,
  interval,
  map,
  merge,
  Observable,
  Subject,
} from 'rxjs';

type ChannelEvent = { channel: string; type: string; data: unknown };

const HEARTBEAT_MS = 25_000;

/**
 * Bus sự kiện thời gian thực trong bộ nhớ, đẩy tới trình duyệt qua Server-Sent Events.
 * Kênh: `user:<id>` cho từng khách, `staff` cho admin/nhân viên.
 * Chỉ đúng khi backend chạy một instance (giống rate limiter).
 */
@Injectable()
export class RealtimeService {
  private readonly events = new Subject<ChannelEvent>();
  private readonly listeners = new Map<string, number>();

  publish(channel: string, type: string, data: unknown) {
    this.events.next({ channel, type, data });
  }

  publishToUser(userId: string, type: string, data: unknown) {
    this.publish(`user:${userId}`, type, data);
  }

  publishToStaff(type: string, data: unknown) {
    this.publish('staff', type, data);
  }

  /** Số kết nối đang mở trên một kênh (dùng để biết có nhân viên trực chat hay không). */
  listenerCount(channel: string) {
    return this.listeners.get(channel) ?? 0;
  }

  stream(channels: string[]): Observable<MessageEvent> {
    channels.forEach((channel) => this.changeCount(channel, 1));
    const events = this.events.pipe(
      filter((event) => channels.includes(event.channel)),
      map((event) => ({ type: event.type, data: event.data }) as MessageEvent),
    );
    const heartbeat = interval(HEARTBEAT_MS).pipe(
      map(() => ({ type: 'ping', data: { at: Date.now() } })),
    );
    return merge(events, heartbeat).pipe(
      finalize(() =>
        channels.forEach((channel) => this.changeCount(channel, -1)),
      ),
    );
  }

  private changeCount(channel: string, delta: number) {
    const next = (this.listeners.get(channel) ?? 0) + delta;
    if (next <= 0) this.listeners.delete(channel);
    else this.listeners.set(channel, next);
  }
}
