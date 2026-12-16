import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type ConversationDocument = HydratedDocument<Conversation>;

/** Cuộc trò chuyện hỗ trợ của một khách (UC21, UC40). */
@Schema({ timestamps: true, collection: 'conversations', versionKey: false })
export class Conversation {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, unique: true })
  userId: Types.ObjectId;
  @Prop({ required: true }) userName: string;
  @Prop() userAvatar?: string;
  @Prop() lastMessage?: string;
  @Prop({ index: true }) lastMessageAt?: Date;
  @Prop({ default: 0, min: 0 }) unreadForStaff: number;
  @Prop({ default: 0, min: 0 }) unreadForCustomer: number;
  @Prop({ enum: ['open', 'closed'], default: 'open', index: true }) status:
    'open' | 'closed';
  @Prop() lastAutoReplyAt?: Date;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ConversationSchema = SchemaFactory.createForClass(Conversation);
