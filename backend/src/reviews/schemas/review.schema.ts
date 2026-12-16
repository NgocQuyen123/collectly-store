import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type ReviewDocument = HydratedDocument<Review>;

@Schema({ _id: false })
export class ReviewReply {
  @Prop({ required: true, trim: true }) content: string;
  @Prop({ required: true }) at: Date;
  @Prop() by?: string;
}

const ReviewReplySchema = SchemaFactory.createForClass(ReviewReply);

/** Đánh giá sản phẩm (UC18) — mỗi khách một đánh giá / sản phẩm, sửa được. */
@Schema({ timestamps: true, collection: 'reviews', versionKey: false })
export class Review {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  productId: Types.ObjectId;
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  userId: Types.ObjectId;
  @Prop({ required: true }) userName: string;
  @Prop() userAvatar?: string;
  @Prop({ required: true, min: 1, max: 5 }) rating: number;
  @Prop({ trim: true, maxlength: 2000 }) content?: string;
  @Prop({ type: [String], default: [] }) images: string[];
  @Prop({ enum: ['visible', 'hidden'], default: 'visible', index: true })
  status: 'visible' | 'hidden';
  @Prop({ type: ReviewReplySchema }) reply?: ReviewReply;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);
ReviewSchema.index({ productId: 1, userId: 1 }, { unique: true });
ReviewSchema.index({ productId: 1, status: 1, createdAt: -1 });
