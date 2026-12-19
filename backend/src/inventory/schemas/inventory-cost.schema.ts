import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type InventoryCostDocument = HydratedDocument<InventoryCost>;

/**
 * Giá vốn bình quân của từng SKU. Tách khỏi `products` để giá vốn không bao giờ lọt ra API công khai.
 */
@Schema({ timestamps: true, collection: 'inventory_costs', versionKey: false })
export class InventoryCost {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  productId: Types.ObjectId;
  @Prop({ required: true, unique: true }) sku: string;
  @Prop({ required: true, min: 0 }) costPrice: number;
  @Prop() updatedBy?: string;
}

export const InventoryCostSchema = SchemaFactory.createForClass(InventoryCost);
