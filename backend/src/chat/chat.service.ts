import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { isDuplicateKey } from '../common/mongo/mongo-errors';
import { escapeRegex, parseDate } from '../common/query/pagination';
import { RealtimeService } from '../common/realtime/realtime.service';
import { OrderLookupService } from '../orders/order-lookup.service';
import { UsersService } from '../users/users.service';
import { isWithinSupportHours, shouldAutoReply } from './chat-hours';
import { assertMessageContent, messagePreview } from './chat-message-input';
import {
  ConversationsQueryDto,
  MessagesQueryDto,
  SendMessageDto,
} from './dto/chat.dto';
import {
  ChatMessage,
  ChatMessageDocument,
} from './schemas/chat-message.schema';
import {
  Conversation,
  ConversationDocument,
} from './schemas/conversation.schema';

const PAGE_SIZE = 40;

/** Chat hỗ trợ khách hàng (UC21) và màn hình trả lời của nhân viên (UC40), đẩy realtime qua SSE. */
@Injectable()
export class ChatService {
  constructor(
    @InjectModel(Conversation.name)
    private readonly conversations: Model<ConversationDocument>,
    @InjectModel(ChatMessage.name)
    private readonly messages: Model<ChatMessageDocument>,
    private readonly realtime: RealtimeService,
    private readonly users: UsersService,
    private readonly orders: OrderLookupService,
    private readonly config: ConfigService,
  ) {}

  // ---------- Khách hàng ----------
  async getMine(userId: string, query: MessagesQueryDto) {
    const conversation = await this.conversations
      .findOne({ userId: new Types.ObjectId(userId) })
      .lean();
    if (!conversation)
      return {
        conversation: null,
        messages: [],
        supportOnline: this.supportOnline(),
      };
    return {
      conversation,
      messages: await this.page(conversation._id, query.before),
      supportOnline: this.supportOnline(),
    };
  }

  async sendAsCustomer(userId: string, dto: SendMessageDto) {
    assertMessageContent(dto);
    const conversation = await this.ensureConversation(userId);
    const message = await this.saveMessage(conversation._id, {
      sender: 'customer',
      senderId: new Types.ObjectId(userId),
      senderName: conversation.userName,
      ...dto,
    });
    if (!message.isNew) return message.doc;
    const updated = await this.conversations
      .findByIdAndUpdate(
        conversation._id,
        {
          $set: {
            lastMessage: messagePreview(dto),
            lastMessageAt: message.doc.createdAt,
            status: 'open',
          },
          $inc: { unreadForStaff: 1 },
        },
        { new: true },
      )
      .lean();
    this.realtime.publishToStaff('chat', {
      conversation: updated,
      message: message.doc,
    });
    this.realtime.publishToUser(userId, 'chat', { message: message.doc });
    await this.autoReplyIfNeeded(updated ?? conversation, userId);
    return message.doc;
  }

  async markReadByCustomer(userId: string) {
    await this.conversations.updateOne(
      { userId: new Types.ObjectId(userId) },
      { $set: { unreadForCustomer: 0 } },
    );
    return { ok: true };
  }

  // ---------- Nhân viên ----------
  async listConversations(query: ConversationsQueryDto) {
    const filter: Record<string, unknown> = {};
    if (query.status) filter.status = query.status;
    if (query.unread) filter.unreadForStaff = { $gt: 0 };
    if (query.search?.trim())
      filter.userName = new RegExp(escapeRegex(query.search.trim()), 'i');
    const [data, unread] = await Promise.all([
      this.conversations
        .find(filter)
        .sort({ lastMessageAt: -1 })
        .limit(100)
        .lean(),
      this.conversations.countDocuments({ unreadForStaff: { $gt: 0 } }).exec(),
    ]);
    return { data, unread };
  }

  /** Số cuộc trò chuyện còn tin chưa đọc của nhân viên (huy hiệu ở menu). */
  async countUnreadForStaff() {
    const count = await this.conversations
      .countDocuments({ unreadForStaff: { $gt: 0 } })
      .exec();
    return { count };
  }

  async conversationDetail(id: string, query: MessagesQueryDto) {
    const conversation = await this.findConversation(id);
    const userId = conversation.userId.toString();
    const [messages, customer, orders] = await Promise.all([
      this.page(conversation._id, query.before),
      this.users.findContacts([userId]).then((rows) => rows[0] ?? null),
      this.orders.recentForUser(userId, 5),
    ]);
    return { conversation, messages, customer, orders };
  }

  async sendAsStaff(id: string, actorId: string, dto: SendMessageDto) {
    assertMessageContent(dto);
    const conversation = await this.findConversation(id);
    const [actor] = await this.users.findContacts([actorId]);
    const message = await this.saveMessage(conversation._id, {
      sender: 'staff',
      senderId: new Types.ObjectId(actorId),
      senderName: actor?.name ?? 'Apple',
      ...dto,
    });
    if (!message.isNew) return message.doc;
    const updated = await this.conversations
      .findByIdAndUpdate(
        conversation._id,
        {
          $set: {
            lastMessage: messagePreview(dto),
            lastMessageAt: message.doc.createdAt,
            unreadForStaff: 0,
            status: 'open',
          },
          $inc: { unreadForCustomer: 1 },
        },
        { new: true },
      )
      .lean();
    this.realtime.publishToUser(conversation.userId.toString(), 'chat', {
      message: message.doc,
    });
    this.realtime.publishToStaff('chat', {
      conversation: updated,
      message: message.doc,
    });
    return message.doc;
  }

  async markReadByStaff(id: string) {
    const conversation = await this.findConversation(id);
    await this.conversations.updateOne(
      { _id: conversation._id },
      { $set: { unreadForStaff: 0 } },
    );
    return { ok: true };
  }

  async setStatus(id: string, status: 'open' | 'closed') {
    const conversation = await this.findConversation(id);
    return this.conversations
      .findByIdAndUpdate(conversation._id, { $set: { status } }, { new: true })
      .lean();
  }

  // ---------- Nội bộ ----------
  private supportOnline(now = new Date()) {
    const open = Number(this.config.get<string>('CHAT_OPEN_HOUR') || 8);
    const close = Number(this.config.get<string>('CHAT_CLOSE_HOUR') || 21);
    return (
      isWithinSupportHours(now, open, close) &&
      this.realtime.listenerCount('staff') > 0
    );
  }

  /** Ngoài giờ hoặc không nhân viên trực → trả lời tự động (UC21 ngoại lệ). */
  private async autoReplyIfNeeded(
    conversation: Pick<Conversation, 'lastAutoReplyAt'> & {
      _id: Types.ObjectId;
    },
    userId: string,
  ) {
    const now = new Date();
    if (
      this.supportOnline(now) ||
      !shouldAutoReply(conversation.lastAutoReplyAt, now)
    )
      return;
    const claimed = await this.conversations.updateOne(
      {
        _id: conversation._id,
        lastAutoReplyAt: conversation.lastAutoReplyAt ?? null,
      },
      { $set: { lastAutoReplyAt: now } },
    );
    if (!claimed.modifiedCount) return;
    const open = this.config.get<string>('CHAT_OPEN_HOUR') || '8';
    const close = this.config.get<string>('CHAT_CLOSE_HOUR') || '21';
    const content = `Cảm ơn bạn đã liên hệ Apple! Hiện chưa có nhân viên trực (giờ hỗ trợ ${open}:00–${close}:00). Chúng tôi đã ghi nhận tin nhắn và sẽ phản hồi sớm nhất.`;
    const message = await this.messages.create({
      conversationId: conversation._id,
      sender: 'system',
      senderName: 'Apple',
      content,
    });
    this.realtime.publishToUser(userId, 'chat', {
      message: message.toObject(),
    });
  }

  private async ensureConversation(userId: string) {
    const user = await this.users.findById(userId);
    return this.conversations
      .findOneAndUpdate(
        { userId: new Types.ObjectId(userId) },
        {
          $set: { userName: user.name, userAvatar: user.avatar },
          $setOnInsert: { status: 'open' },
        },
        { new: true, upsert: true },
      )
      .lean()
      .then((conversation) => conversation);
  }

  /** Lưu tin; gửi lại cùng `clientId` thì trả tin đã có (không tạo trùng). */
  private async saveMessage(
    conversationId: Types.ObjectId,
    input: Partial<ChatMessage> & SendMessageDto,
  ) {
    try {
      const created = await this.messages.create({
        conversationId,
        sender: input.sender,
        senderId: input.senderId,
        senderName: input.senderName,
        content: input.content?.trim(),
        images: input.images ?? [],
        clientId: input.clientId,
      });
      return { doc: created.toObject(), isNew: true };
    } catch (error) {
      if (isDuplicateKey(error) && input.clientId) {
        const existing = await this.messages
          .findOne({ conversationId, clientId: input.clientId })
          .lean();
        if (existing) return { doc: existing, isNew: false };
      }
      throw error;
    }
  }

  private async page(conversationId: Types.ObjectId, before?: string) {
    const beforeDate = parseDate(before);
    const rows = await this.messages
      .find({
        conversationId,
        ...(beforeDate ? { createdAt: { $lt: beforeDate } } : {}),
      })
      .sort({ createdAt: -1 })
      .limit(PAGE_SIZE)
      .lean();
    return rows.reverse();
  }

  private async findConversation(id: string) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy cuộc trò chuyện');
    const conversation = await this.conversations.findById(id).lean();
    if (!conversation)
      throw new NotFoundException('Không tìm thấy cuộc trò chuyện');
    return conversation;
  }
}
