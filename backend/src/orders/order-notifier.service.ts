import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationsService } from '../notifications/notifications.service';
import { orderStatusEmail } from './order-emails';
import type { OrderDocument } from './schemas/order.schema';

type OrderRef = Pick<OrderDocument, '_id' | 'userId' | 'code' | 'items'>;

/** Báo khách khi đơn đổi trạng thái (UC17): thông báo trong web + email cho mốc quan trọng. */
@Injectable()
export class OrderNotifierService {
  constructor(
    private readonly notifications: NotificationsService,
    private readonly config: ConfigService,
  ) {}

  link(orderId: string) {
    const base = (
      this.config.get<string>('FRONTEND_URL') || 'http://localhost:3000'
    )
      .split(',')[0]
      .trim()
      .replace(/\/$/, '');
    return `${base}/tai-khoan/don-hang/${orderId}`;
  }

  async notify(
    order: OrderRef,
    title: string,
    body: string,
    options: { email?: boolean; type?: 'order' | 'payment' | 'shipping' } = {},
  ) {
    const id = order._id.toString();
    const link = this.link(id);
    await this.notifications.notifyUser(
      order.userId,
      {
        type: options.type ?? 'order',
        title,
        body,
        link: `/tai-khoan/don-hang/${id}`,
        image: order.items?.[0]?.image,
      },
      options.email
        ? (to) => orderStatusEmail(to, order.code ?? '', title, body, link)
        : undefined,
    );
  }

  notifyStaff(title: string, body: string, orderId: string) {
    return this.notifications.notifyStaff({
      type: 'order',
      title,
      body,
      link: `/admin/orders/detail?id=${orderId}`,
    });
  }
}
