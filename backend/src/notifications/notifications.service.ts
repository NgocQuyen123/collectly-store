import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { MailService, type MailMessage } from '../common/mail/mail.service';
import { parsePagination } from '../common/query/pagination';
import { RealtimeService } from '../common/realtime/realtime.service';
import { UsersService } from '../users/users.service';
import {
  Notification,
  NotificationDocument,
  type NotificationType,
} from './schemas/notification.schema';

export type NotificationInput = {
  type: NotificationType;
  title: string;
  body?: string;
  link?: string;
  image?: string;
  campaignId?: Types.ObjectId;
};

/** Thông báo trong web (UC20), đẩy realtime qua SSE; tuỳ chọn gửi kèm email. */
@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private readonly notifications: Model<NotificationDocument>,
    private readonly realtime: RealtimeService,
    private readonly users: UsersService,
    private readonly mail: MailService,
  ) {}

  /** Gửi cho một khách. `email(to)` dựng nội dung email nếu cần gửi kèm. */
  async notifyUser(
    userId: string | Types.ObjectId,
    input: NotificationInput,
    email?: (to: string) => MailMessage,
  ) {
    const id = userId.toString();
    const created = await this.notifications.create({
      ...input,
      audience: 'user',
      userId: new Types.ObjectId(id),
    });
    this.realtime.publishToUser(id, 'notification', created.toObject());
    if (email) {
      const [contact] = await this.users.findContacts([id]);
      if (contact?.email) void this.mail.trySend(email(contact.email));
    }
    return created;
  }

  /** Gửi hàng loạt (chiến dịch khuyến mãi UC37). */
  async notifyMany(userIds: string[], input: NotificationInput) {
    if (!userIds.length) return 0;
    const docs = await this.notifications.insertMany(
      userIds.map((id) => ({
        ...input,
        audience: 'user',
        userId: new Types.ObjectId(id),
      })),
    );
    docs.forEach((doc) =>
      this.realtime.publishToUser(
        doc.userId.toString(),
        'notification',
        doc.toObject(),
      ),
    );
    return docs.length;
  }

  /** Báo cho admin/nhân viên (yêu cầu đổi trả mới, tin nhắn chat…). */
  async notifyStaff(input: NotificationInput) {
    const created = await this.notifications.create({
      ...input,
      audience: 'staff',
    });
    this.realtime.publishToStaff('notification', created.toObject());
    return created;
  }

  async emailInventoryStaff(email: (to: string) => MailMessage) {
    const contacts = await this.users.findInventoryAlertContacts();
    const addresses = new Set(
      contacts.flatMap(({ email }) => (email ? [email] : [])),
    );
    await Promise.all([...addresses].map((to) => this.mail.trySend(email(to))));
  }

  async listMine(userId: string, page?: string) {
    return this.list(
      { audience: 'user', userId: new Types.ObjectId(userId) },
      page,
    );
  }

  async listStaff(page?: string) {
    return this.list({ audience: 'staff' }, page);
  }

  async markRead(userId: string | null, id: string) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy thông báo');
    const filter: Record<string, unknown> = userId
      ? { _id: id, userId: new Types.ObjectId(userId) }
      : { _id: id, audience: 'staff' };
    const updated = await this.notifications
      .findOneAndUpdate(filter, { $set: { readAt: new Date() } }, { new: true })
      .lean();
    if (!updated) throw new NotFoundException('Không tìm thấy thông báo');
    return updated;
  }

  async markAllRead(userId: string | null) {
    const filter: Record<string, unknown> = userId
      ? { userId: new Types.ObjectId(userId) }
      : { audience: 'staff' };
    await this.notifications.updateMany(
      { ...filter, readAt: null },
      { $set: { readAt: new Date() } },
    );
    return { ok: true };
  }

  private async list(filter: Record<string, unknown>, pageInput?: string) {
    const { page, limit, skip } = parsePagination(pageInput, 20, 50, 20);
    const [data, total, unread] = await Promise.all([
      this.notifications
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.notifications.countDocuments(filter).exec(),
      this.notifications.countDocuments({ ...filter, readAt: null }).exec(),
    ]);
    return { data, total, unread, page, limit };
  }
}
