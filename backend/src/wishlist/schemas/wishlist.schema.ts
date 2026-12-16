import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type WishlistDocument = HydratedDocument<Wishlist>;

/** Danh sách yêu thích của khách — một document / khách. */
@Schema({ timestamps: true, collection: 'wishlists', versionKey: false })
export class Wishlist {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, unique: true })
  userId: Types.ObjectId;
  @Prop({ type: [MongooseSchema.Types.ObjectId], default: [] })
  productIds: Types.ObjectId[];
}

export const WishlistSchema = SchemaFactory.createForClass(Wishlist);
