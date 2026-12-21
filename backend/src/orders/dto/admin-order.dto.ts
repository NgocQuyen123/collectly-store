import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MANUAL_SHIPPING_TARGETS, ORDER_STATUSES } from '../order-status';
import { ORDER_CHANNELS } from '../schemas/order.schema';

export class AdminOrdersQueryDto {
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @IsIn(['pending', 'paid', 'expired']) paymentStatus?: string;
  @IsOptional() @IsIn(ORDER_STATUSES) status?: string;
  @IsOptional() @IsIn(['bank', 'cod']) paymentMethod?: string;
  @IsOptional() @IsString() from?: string;
  @IsOptional() @IsString() to?: string;
  @IsOptional() @IsMongoId() userId?: string;
  @IsOptional() @IsIn(['true']) manualReview?: string;
  @IsOptional() @IsIn(ORDER_CHANNELS) channel?: string;
  @IsOptional() @IsString() page?: string;
  @IsOptional() @IsString() limit?: string;
}

export class AdminCancelOrderDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập lý do huỷ đơn' })
  @MaxLength(300)
  reason: string;
}

export class CreateWaybillDto {
  @IsOptional() @IsString() @MaxLength(20) serviceCode?: string;
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100_000)
  weight?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(500) length?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(500) width?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(500) height?: number;
  @IsOptional() @Type(() => Number) @IsIn([1, 2, 3, 4]) payer?: number;
  @IsOptional() @IsString() @MaxLength(200) note?: string;
}

export class OrderIdsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @IsMongoId({ each: true })
  ids: string[];
}

export class BulkCancelOrdersDto extends OrderIdsDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập lý do huỷ đơn' })
  @MaxLength(300)
  reason: string;
}

export class ShippingStatusDto {
  @IsIn(MANUAL_SHIPPING_TARGETS)
  status: 'shipping' | 'delivered' | 'returning';

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class ChangeStatusDto {
  @IsIn(
    ORDER_STATUSES.filter((s) => !['awaiting_payment', 'pending'].includes(s)),
  )
  status: Exclude<
    (typeof ORDER_STATUSES)[number],
    'awaiting_payment' | 'pending'
  >;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class OrderNoteDto {
  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}

/** Danh sách đơn cần xuất file Excel vận đơn; bỏ trống = mọi đơn đang chờ xuất. */
export class ExportWaybillsDto {
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1000)
  @IsMongoId({ each: true })
  ids?: string[];
}

export class MarkWaybillsExportedDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(1000)
  @IsMongoId({ each: true })
  ids: string[];
}

export class TrackingCodeDto {
  @IsString()
  @Matches(/^[A-Za-z0-9._-]{4,40}$/, {
    message: 'Mã vận đơn chỉ gồm chữ, số, dấu . _ - (4–40 ký tự)',
  })
  trackingCode: string;
}
