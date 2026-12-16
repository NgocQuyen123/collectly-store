import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type CampaignDocument = HydratedDocument<Campaign>;

export const CAMPAIGN_STATUSES = [
  'draft',
  'scheduled',
  'sending',
  'sent',
  'failed',
  'cancelled',
] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

@Schema({ _id: false })
export class CampaignAudience {
  @Prop({ enum: ['all', 'province', 'purchased'], default: 'all' }) type:
    'all' | 'province' | 'purchased';
  @Prop({ type: [Number], default: [] }) provinceIds: number[];
  @Prop({ type: [MongooseSchema.Types.ObjectId], default: [] })
  productIds: Types.ObjectId[];
}

const CampaignAudienceSchema = SchemaFactory.createForClass(CampaignAudience);

/** Chiến dịch thông báo khuyến mãi (UC37): gửi trong web và/hoặc email, ngay hoặc hẹn giờ. */
@Schema({ timestamps: true, collection: 'campaigns', versionKey: false })
export class Campaign {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true, trim: true }) title: string;
  @Prop({ required: true, trim: true }) body: string;
  @Prop() image?: string;
  @Prop({ trim: true }) link?: string;
  @Prop({ trim: true }) couponCode?: string;
  @Prop({ type: CampaignAudienceSchema, required: true })
  audience: CampaignAudience;
  @Prop({ default: true }) sendWeb: boolean;
  @Prop({ default: false }) sendEmail: boolean;
  @Prop({ index: true }) scheduledAt?: Date;
  @Prop({ enum: CAMPAIGN_STATUSES, default: 'draft', index: true })
  status: CampaignStatus;
  @Prop() sentAt?: Date;
  @Prop({ default: 0 }) recipientCount: number;
  @Prop({ default: 0 }) emailCount: number;
  @Prop() error?: string;
  @Prop() createdBy?: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CampaignSchema = SchemaFactory.createForClass(Campaign);
