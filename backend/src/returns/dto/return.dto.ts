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
  IsDefined,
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

  @IsIn(RETURN_REASONS, { message: 'Vui lòng chọn lý do đổi/trả.' })
  reason: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Cần đính kèm một ảnh.' })
  @ArrayMaxSize(1, { message: 'Chỉ đính kèm một ảnh.' })
  @IsUrl(
    { protocols: ['https'], require_protocol: true },
    { each: true, message: 'Ảnh đính kèm không hợp lệ.' },
  )
  images: string[];

  @IsUrl(
    { protocols: ['https'], require_protocol: true },
    { message: 'Cần đính kèm một video hợp lệ.' },
  )
  video: string;

  @IsDefined({ message: 'Vui lòng nhập tài khoản ngân hàng.' })
  @ValidateNested()
  @Type(() => RefundBankAccountDto)
  refundAccount: RefundBankAccountDto;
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
