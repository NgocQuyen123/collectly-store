import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { CATEGORY_IMAGE_PATTERN } from '../category-image';

export type CategoryDocument = HydratedDocument<Category>;

@Schema({ timestamps: true, collection: 'categories' })
export class Category {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  slug: string;
  // Phải dùng `MongooseSchema.Types.ObjectId`: `Types.ObjectId` bị NestJS hiểu thành Mixed nên
  // parentId được lưu dạng chuỗi và validator `bsonType: objectId` của MongoDB từ chối (lỗi 500).
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Category', default: null })
  parentId: Types.ObjectId | null;
  @Prop({ default: '', match: CATEGORY_IMAGE_PATTERN }) image: string;
  @Prop({ default: 0 }) order: number;
}

export const CategorySchema = SchemaFactory.createForClass(Category);
