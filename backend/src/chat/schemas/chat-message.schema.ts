import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type ChatMessageDocument = HydratedDocument<ChatMessage>;

@Schema({
  timestamps: { createdAt: true, updatedAt: false },
  collection: 'chat_messages',
  versionKey: false,
})
export class ChatMessage {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  conversationId: Types.ObjectId;
  @Prop({ enum: ['customer', 'staff', 'system'], required: true }) sender:
    'customer' | 'staff' | 'system';
  @Prop({ type: MongooseSchema.Types.ObjectId }) senderId?: Types.ObjectId;
  @Prop() senderName?: string;
  @Prop({ trim: true, maxlength: 2000 }) content?: string;
  @Prop({ type: [String], default: [] }) images: string[];
  /** Id do client sinh để gửi lại khi mất mạng mà không bị trùng (UC21 ngoại lệ). */
  @Prop() clientId?: string;

  createdAt?: Date;
}

export const ChatMessageSchema = SchemaFactory.createForClass(ChatMessage);
ChatMessageSchema.index({ conversationId: 1, createdAt: -1 });
ChatMessageSchema.index(
  { conversationId: 1, clientId: 1 },
  { unique: true, partialFilterExpression: { clientId: { $type: 'string' } } },
);
