import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { RefundBankAccountDto } from '../../refunds/dto/refund.dto';
import { RETURN_STATUSES } from '../schemas/return-request.schema';

export const RETURN_REASONS = [
  'Sản phẩm lỗi / không hoạt động',
  'Giao sai sản phẩm / sai phiên bản',
  'Sản phẩm bị hư hỏng khi vận chuyển',
  'Thiếu phụ kiện / quà tặng',
  'Không đúng mô tả',
  'Lý do khác',
];

export class ReturnItemDto {
  @IsMongoId() productId: string;
  @IsString() @IsNotEmpty() @MaxLength(100) sku: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(100) quantity: number;
}

export class CreateReturnDto {
  @IsMongoId({ message: 'Đơn hàng không hợp lệ' }) orderId: string;

  @IsIn(['refund', 'exchange'], {
    message: 'Vui lòng chọn đổi hàng hoặc trả hàng hoàn tiền',
  })
  type: 'refund' | 'exchange';

  @IsArray()
  @ArrayMinSize(1, { message: 'Vui lòng chọn sản phẩm cần đổi/trả' })
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ReturnItemDto)
  items: ReturnItemDto[];

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng chọn lý do' })
  @MaxLength(200)
  reason: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6, { message: 'Tối đa 6 ảnh' })
  @IsUrl({ protocols: ['https', 'http'], require_tld: false }, { each: true })
  images?: string[];

  @IsOptional()
  @ValidateNested()
  @Type(() => RefundBankAccountDto)
  refundAccount?: RefundBankAccountDto;
}

export class ReturnsQueryDto {
  @IsOptional() @IsIn(RETURN_STATUSES) status?: string;
  @IsOptional() @IsString() @MaxLength(60) search?: string;
  @IsOptional() @IsString() page?: string;
}

export class ReviewReturnDto {
  @IsBoolean() approve: boolean;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}

export class ReceiveReturnDto {
  /** Hàng còn bán được → cộng lại tồn kho. */
  @IsBoolean() restock: boolean;
  @IsOptional() @IsString() @MaxLength(100) returnTrackingCode?: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}
